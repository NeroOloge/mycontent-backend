/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PostViewDailyDocument = HydratedDocument<PostViewDaily>;

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: function (doc, ret: any) {
      ret.id = ret._id;
      delete ret._id;
      return ret;
    },
  },
  toObject: {
    virtuals: true,
    versionKey: false,
    transform: function (doc, ret: any) {
      ret.id = ret._id;
      delete ret._id;
      return ret;
    },
  },
})
export class PostViewDaily {
  @Prop({ unique: true })
  postId: string;

  @Prop()
  date: string;

  @Prop()
  views: number;

  @Prop()
  uniqueViews: number;
}

export const PostViewDailySchema = SchemaFactory.createForClass(PostViewDaily);

PostViewDailySchema.index(
  {
    postId: 1,
    date: 1,
  },
  { unique: true },
);
