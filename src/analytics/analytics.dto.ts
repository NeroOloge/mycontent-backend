import { IsArray, IsEnum, IsNotEmpty, IsOptional } from 'class-validator';
import { ViewerTypeEnum } from './analytics.enum';

export class NewViewDto {
  @IsNotEmpty()
  postId: string;

  @IsEnum(ViewerTypeEnum)
  viewerType: ViewerTypeEnum;

  @IsNotEmpty()
  viewerKey: string;

  @IsOptional()
  durationMs?: number;

  @IsOptional()
  scrollPct?: number;
}

export class AuthorSummaryDto {
  @IsArray()
  postIds: string[];
}
