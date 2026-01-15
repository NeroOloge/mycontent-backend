/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { BadRequestException, Injectable } from '@nestjs/common';
import crypto from 'crypto';
import { NewViewDto } from './analytics.dto';
import { InjectModel } from '@nestjs/mongoose';
import { PostViewDaily } from './models/daily.schema';
import { Model } from 'mongoose';
import { PostViewRollups } from './models/rollups.schema';
import { PostViewUniques } from './models/uniques.schema';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectModel(PostViewDaily.name)
    private readonly postViewDailyModel: Model<PostViewDaily>,
    @InjectModel(PostViewRollups.name)
    private readonly postViewRollupsModel: Model<PostViewRollups>,
    @InjectModel(PostViewUniques.name)
    private readonly postViewUniquesModel: Model<PostViewUniques>,
  ) {}

  async trackView({ postId, viewerKey, durationMs, scrollPct }: NewViewDto) {
    if (scrollPct && scrollPct < 0.3)
      throw new BadRequestException("View doesn't count");
    if (durationMs && durationMs < 8000)
      throw new BadRequestException("View doesn't count");
    const viewerKeyHash = this.hashData(viewerKey);
    const windowStart = this.getUtcDateString(new Date());
    let postViewRollup = await this.postViewRollupsModel.findOne({ postId });
    if (!postViewRollup) {
      postViewRollup = await new this.postViewRollupsModel({
        postId,
        totalViews: 0,
        uniqueViews: 0,
        lastViewedAt: new Date(),
      }).save();
    }
    let postViewDaily = await this.postViewDailyModel.findOne({
      postId,
      date: windowStart,
    });
    if (!postViewDaily) {
      postViewDaily = await new this.postViewDailyModel({
        postId,
        date: windowStart,
        views: 0,
        uniqueViews: 0,
      }).save();
    }
    try {
      await new this.postViewUniquesModel({
        postId,
        windowStart: new Date(windowStart),
        viewerHash: viewerKeyHash,
      }).save();
      postViewRollup.uniqueViews += 1;

      postViewDaily.uniqueViews += 1;
    } catch (error) {
      console.error(error);
    }
    postViewRollup.totalViews += 1;
    postViewRollup.lastViewedAt = new Date();

    postViewDaily.views += 1;

    await postViewRollup.save();
    await postViewDaily.save();

    return {
      counted: true,
      totalViews: postViewRollup.totalViews,
      uniqueViews: postViewRollup.uniqueViews,
    };
  }

  hashData(data: string) {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  getUtcDateString(date: Date) {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  async getViewsForPost(postId: string) {
    return await this.postViewRollupsModel.findOne({ postId });
  }

  async getPostDailyViews(postId: string, days: number) {
    const todayUTC = this.getUtcDateString(new Date());
    const start = new Date();
    start.setUTCDate(start.getUTCDate() - (days - 1));

    const startString = this.getUtcDateString(start);

    const rows = await this.postViewDailyModel
      .find({
        postId,
        date: { $gte: startString, $lte: todayUTC },
      })
      .lean();

    const byDate = new Map(rows.map((r) => [r.date, r]));

    const data: any[] = [];
    const cursor = new Date(start);
    for (let i = 0; i < days; i++) {
      const d = this.getUtcDateString(cursor);
      const row = byDate.get(d);
      data.push({
        date: d,
        views: row?.views ?? 0,
        uniqueViews: row?.uniqueViews ?? 0,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return { postId, days, data };
  }

  async buildAuthorSummary(postIds: string[], days: number, top: number) {
    if (!Array.isArray(postIds) || postIds.length === 0) {
      return {
        days,
        totals: { posts: 0, totalViews: 0, uniqueViews: 0 },
        topPosts: [],
        daily: [],
      };
    }

    if (postIds.length > 500) {
      throw new BadRequestException('Too many postIds (max 500).');
    }

    const rollups = await this.postViewRollupsModel
      .find({ postId: { $in: postIds } })
      .lean();

    const totals = rollups.reduce(
      (acc, r) => {
        acc.totalViews += r.totalViews ?? 0;
        acc.uniqueViews += r.uniqueViews ?? 0;
        return acc;
      },
      { posts: postIds.length, totalViews: 0, uniqueViews: 0 },
    );

    const topPosts = rollups
      .sort((a, b) => (b.totalViews ?? 0) - (a.totalViews ?? 0))
      .slice(0, top)
      .map((r) => ({
        postId: r.postId,
        totalViews: r.totalViews ?? 0,
        uniqueViews: r.uniqueViews ?? 0,
        lastViewedAt: r.lastViewedAt ?? null,
      }));

    const daily = await this.getDailyTotals(postIds, days);

    return { days, totals, topPosts, daily };
  }

  async getDailyTotals(postIds: string[], days: number) {
    const todayStr = this.getUtcDateString(new Date());
    const start = new Date();
    start.setUTCDate(start.getUTCDate() - (days - 1));
    const startString = this.getUtcDateString(start);

    // Aggregate across postIds per day
    const rows = await this.postViewDailyModel.aggregate([
      {
        $match: {
          postId: { $in: postIds },
          date: { $gte: startString, $lte: todayStr },
        },
      },
      {
        $group: {
          _id: '$date',
          views: { $sum: '$views' },
          uniqueViews: { $sum: '$uniqueViews' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Fill missing days
    const byDate = new Map(rows.map((r) => [r._id, r]));
    const data: any[] = [];
    const cursor = new Date(start);

    for (let i = 0; i < days; i++) {
      const d = this.getUtcDateString(cursor);
      const row = byDate.get(d);
      data.push({
        date: d,
        views: row?.views ?? 0,
        uniqueViews: row?.uniqueViews ?? 0,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    return data;
  }
}
