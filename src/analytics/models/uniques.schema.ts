/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PostViewUniquesDocument = HydratedDocument<PostViewUniques>;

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
export class PostViewUniques {
  @Prop()
  postId: string;

  @Prop()
  viewerHash: string;

  @Prop()
  windowStart: Date;
}

export const PostViewUniquesSchema =
  SchemaFactory.createForClass(PostViewUniques);

PostViewUniquesSchema.index(
  { postId: 1, windowStart: 1, viewerHash: 1 },
  { unique: true },
);

PostViewUniquesSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 30 * 24 * 60 * 60 },
);
