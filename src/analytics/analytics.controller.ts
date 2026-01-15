import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { AuthorSummaryDto, NewViewDto } from './analytics.dto';
import { Throttle } from '@nestjs/throttler';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Post('views')
  @Throttle({ default: { ttl: 60000, limit: 30 } })
  trackView(@Body() newViewDto: NewViewDto) {
    return this.analyticsService.trackView(newViewDto);
  }

  @Get('posts/:postId/views')
  getViewsForPost(@Param('postId') postId: string) {
    return this.analyticsService.getViewsForPost(postId);
  }

  @Get('posts/:postId/views/daily')
  getPostDailyViews(
    @Param('postId') postId: string,
    @Query('days') days: number,
  ) {
    const safeDays = Math.min(Math.max(days, 1), 365); // 1..365
    return this.analyticsService.getPostDailyViews(postId, safeDays);
  }

  @Get('summary')
  getAuthorSummary(
    @Body() authorSummaryDto: AuthorSummaryDto,
    @Query('days') days: number,
    @Query('top') top: number,
  ) {
    return this.analyticsService.buildAuthorSummary(
      authorSummaryDto.postIds,
      days,
      top,
    );
  }
}
