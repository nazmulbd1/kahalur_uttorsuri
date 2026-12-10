import { z } from "zod";
import mongoose from "mongoose";
import { getMessages, type SupportedLocale } from "../locales";
import { REACTION_TYPES } from "../models/MessageReaction";

export function createSocketChatMessageSchema(locale: SupportedLocale = "en") {
  const v = getMessages(locale).validation;
  return z
    .object({
      text: z.string().trim().max(2000, v.chatTextMax).optional(),
      images: z.array(z.string().url()).max(5, v.chatImagesMax).optional(),
      replyTo: z
        .string()
        .trim()
        .refine(
          (id) => id === "" || mongoose.Types.ObjectId.isValid(id),
          { message: v.invalidReplyTarget }
        )
        .optional(),
    })
    .refine(
      (d) =>
        Boolean((d.text && d.text.length > 0) || (d.images && d.images.length > 0)),
      { message: v.chatTextOrImagesRequired }
    );
}

export function createEditChatMessageSchema(locale: SupportedLocale = "en") {
  const v = getMessages(locale).validation;
  return z.object({
    text: z
      .string()
      .trim()
      .min(1, v.editTextRequired)
      .max(2000, v.chatTextMax),
  });
}

export function createMarkChatReadSchema(locale: SupportedLocale = "en") {
  const v = getMessages(locale).validation;
  return z.object({
    lastMessageId: z
      .string()
      .trim()
      .min(1, v.lastMessageIdRequired)
      .refine((id) => mongoose.Types.ObjectId.isValid(id), {
        message: v.lastMessageIdRequired,
      }),
  });
}

export function createReactionSchema(locale: SupportedLocale = "en") {
  const v = getMessages(locale).validation;
  return z.object({
    type: z.enum(REACTION_TYPES, {
      message: v.invalidReactionType,
    }),
  });
}

export const socketChatMessageSchema = createSocketChatMessageSchema("en");
