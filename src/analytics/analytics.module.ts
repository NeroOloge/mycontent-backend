import { Module } from '@nestjs/common';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { MongooseModule } from '@nestjs/mongoose';
import {
  PostViewRollups,
  PostViewRollupsSchema,
} from './models/rollups.schema';
import {
  PostViewUniques,
  PostViewUniquesSchema,
} from './models/uniques.schema';
import { PostViewDaily, PostViewDailySchema } from './models/daily.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PostViewRollups.name, schema: PostViewRollupsSchema },
      { name: PostViewUniques.name, schema: PostViewUniquesSchema },
      { name: PostViewDaily.name, schema: PostViewDailySchema },
    ]),
  ],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
})
export class AnalyticsModule {}
