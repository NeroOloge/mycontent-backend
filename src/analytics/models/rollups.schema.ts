/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PostViewRollupsDocument = HydratedDocument<PostViewRollups>;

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
export class PostViewRollups {
  @Prop({ unique: true })
  postId: string;

  @Prop()
  totalViews: number;

  @Prop()
  uniqueViews: number;

  @Prop({ index: true })
  lastViewedAt: Date;
}

export const PostViewRollupsSchema =
  SchemaFactory.createForClass(PostViewRollups);
