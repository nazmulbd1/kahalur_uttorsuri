import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IChatReadState extends Document {
  user: mongoose.Types.ObjectId;
  lastReadMessage?: mongoose.Types.ObjectId | null;
  lastReadAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const chatReadStateSchema = new Schema<IChatReadState>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    lastReadMessage: {
      type: Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },
    lastReadAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { timestamps: true }
);

chatReadStateSchema.index({ lastReadAt: 1 });

export const ChatReadState: Model<IChatReadState> =
  mongoose.models.ChatReadState ||
  mongoose.model<IChatReadState>("ChatReadState", chatReadStateSchema);
