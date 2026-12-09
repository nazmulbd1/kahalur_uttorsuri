import mongoose, { Schema, type Document, type Model } from "mongoose";

export const REACTION_TYPES = [
  "like",
  "care",
  "love",
  "haha",
  "sad",
  "angry",
] as const;

export type ReactionType = (typeof REACTION_TYPES)[number];

export interface IMessageReaction extends Document {
  message: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  type: ReactionType;
  createdAt: Date;
  updatedAt: Date;
}

const messageReactionSchema = new Schema<IMessageReaction>(
  {
    message: {
      type: Schema.Types.ObjectId,
      ref: "Message",
      required: true,
      index: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: REACTION_TYPES,
      required: true,
    },
  },
  { timestamps: true }
);

messageReactionSchema.index({ message: 1, user: 1 }, { unique: true });

export const MessageReaction: Model<IMessageReaction> =
  mongoose.models.MessageReaction ||
  mongoose.model<IMessageReaction>("MessageReaction", messageReactionSchema);
