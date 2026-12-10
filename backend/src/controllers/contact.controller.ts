import type { Request, Response } from "express";
import { ContactMessage } from "../models/ContactMessage";
import { DEFAULT_LOCALE, getMessages } from "../locales";
import { emitStaffNotification } from "../sockets/notification.socket";
import { sendSuccess } from "../utils/apiResponse";
import { catchAsync } from "../utils/catchAsync";

export const submitContactMessage = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const { name, email, phone, subject, message } = req.body;
    const saved = await ContactMessage.create({
      name,
      email,
      phone: phone || "",
      subject,
      message,
    });

    // স্টাফদের রিয়েল-টাইম নোটিফিকেশন: নতুন contact message এসেছে
    emitStaffNotification("contact:created", {
      id: String(saved._id),
      name,
      subject,
      at: new Date().toISOString(),
    });

    return sendSuccess(
      res,
      { _id: String(saved._id) },
      m.contact.submitted,
      201
    );
  }
);
