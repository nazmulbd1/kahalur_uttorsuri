import multer from "multer";
import { AppError } from "../utils/AppError";
import { DEFAULT_LOCALE, getMessages } from "../locales";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const storage = multer.memoryStorage();

export const uploadImageMiddleware = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 10,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const m = getMessages((req as any).locale || DEFAULT_LOCALE);
      return cb(
        new AppError(
          m.common.invalidImageFormat(file.originalname || "file"),
          400,
          "INVALID_FILE_TYPE"
        ) as unknown as Error
      );
    }
    cb(null, true);
  },
});
