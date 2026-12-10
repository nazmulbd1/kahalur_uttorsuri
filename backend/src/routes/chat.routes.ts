import { Router } from "express";
import * as chatCtrl from "../controllers/chat.controller";
import {
  protect,
  requireApproved,
  requireChatAccess,
} from "../middlewares/auth.middleware";
import { uploadImageMiddleware } from "../middlewares/upload.middleware";
import { validateBody } from "../middlewares/validate.middleware";
import { reactionLimiter } from "../middlewares/rateLimit.middleware";
import {
  createEditChatMessageSchema,
  createMarkChatReadSchema,
  createReactionSchema,
} from "../validators/chat.validator";

const router = Router();

router.use(protect, requireApproved);

router.post("/request", chatCtrl.requestChatAccess);
router.get("/status", chatCtrl.getChatStatus);

router.get("/unread-count", requireChatAccess, chatCtrl.getUnreadCount);
router.post(
  "/read",
  requireChatAccess,
  validateBody(createMarkChatReadSchema),
  chatCtrl.markChatRead
);
router.get("/presence", requireChatAccess, chatCtrl.getChatPresence);

router.get("/messages", requireChatAccess, chatCtrl.getChatMessages);
router.get("/messages/:id/seen", requireChatAccess, chatCtrl.getMessageSeen);
router.get(
  "/messages/:id/reactions",
  requireChatAccess,
  chatCtrl.getMessageReactions
);
router.post(
  "/messages/:id/reactions",
  requireChatAccess,
  reactionLimiter,
  validateBody(createReactionSchema),
  chatCtrl.addOrUpdateReaction
);
router.delete(
  "/messages/:id/reactions",
  requireChatAccess,
  reactionLimiter,
  chatCtrl.removeReaction
);

router.get("/members", requireChatAccess, chatCtrl.getAdminChatMembers);
router.post(
  "/upload",
  requireChatAccess,
  uploadImageMiddleware.fields([
    { name: "images", maxCount: 5 },
    { name: "image", maxCount: 5 },
  ]),
  chatCtrl.uploadChatImages
);

// শুধু নিজের মেসেজ unsend করার এন্ডপয়েন্ট
router.delete("/messages/:id/unsend", chatCtrl.unsendChatMessage);

// শুধু নিজের মেসেজ এডিট করার এন্ডপয়েন্ট
router.patch(
  "/messages/:id",
  requireChatAccess,
  validateBody(createEditChatMessageSchema),
  chatCtrl.editChatMessage
);

export default router;
