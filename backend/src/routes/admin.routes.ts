import { Router } from "express";
import * as adminCtrl from "../controllers/admin.controller";
import * as catCtrl from "../controllers/category.controller";
import * as chatCtrl from "../controllers/chat.controller";
import * as siteCtrl from "../controllers/site.controller";
import { protect, requireApproved } from "../middlewares/auth.middleware";
import { restrictTo } from "../middlewares/role.middleware";
import { validateBody } from "../middlewares/validate.middleware";
import {
  createCategorySchema,
  createRejectApplicationSchema,
  createUpdateCategorySchema,
  createUpdateSettingsSchema,
} from "../validators/admin.validator";

const router = Router();

router.use(protect, requireApproved, restrictTo("admin"));

router.get("/dashboard", adminCtrl.getDashboard);

// Applications
router.get("/applications", adminCtrl.getApplications);
router.get("/applications/:id", adminCtrl.getApplicationById);
router.patch("/applications/:id/approve", adminCtrl.approveApplication);
router.patch(
  "/applications/:id/reject",
  validateBody(createRejectApplicationSchema),
  adminCtrl.rejectApplication
);

// Members & Moderators
router.get("/members", adminCtrl.getMembers);
router.patch("/members/:id/suspend", adminCtrl.toggleSuspendMember);
router.delete("/members/:id/permanent", adminCtrl.permanentDeleteMember);
router.patch("/members/:id/restore-deletion", adminCtrl.restoreMemberDeletion);
router.delete("/members/:id", adminCtrl.deleteMember);
router.patch("/members/:id/make-moderator", adminCtrl.makeModerator);
router.patch("/members/:id/remove-moderator", adminCtrl.removeModerator);
router.patch("/members/:id/profile", adminCtrl.updateMemberProfile);

// Deletion requests & Audit logs
router.get("/deletion-requests", adminCtrl.getDeletionRequests);
router.get("/audit-logs", adminCtrl.getAuditLogs);
router.get("/profile-changes", adminCtrl.getProfileChanges);
router.post("/profile-changes/seen", adminCtrl.markProfileChangesViewed);

// Site Settings & Stats
router.patch(
  "/site/settings",
  validateBody(createUpdateSettingsSchema),
  siteCtrl.updateSiteSettings
);
router.patch("/site/stats", siteCtrl.updateSiteStats);

// Categories CRUD
router.get("/categories", catCtrl.listCategories);
router.post(
  "/categories",
  validateBody(createCategorySchema),
  catCtrl.createCategory
);
router.patch(
  "/categories/:id",
  validateBody(createUpdateCategorySchema),
  catCtrl.updateCategory
);
router.delete("/categories/:id", catCtrl.deleteCategory);

// Contact messages
router.get("/contact-messages", adminCtrl.getContactMessages);
router.patch("/contact-messages/read-all", adminCtrl.markAllContactMessagesRead);
router.patch("/contact-messages/:id/read", adminCtrl.markContactMessageRead);
router.delete("/contact-messages/:id", adminCtrl.deleteContactMessage);

// Chat management
router.get("/chat/requests", chatCtrl.getAdminChatRequests);
router.patch("/chat/requests/:id/approve", chatCtrl.approveChatRequest);
router.patch("/chat/requests/:id/reject", chatCtrl.rejectChatRequest);
router.get("/chat/members", chatCtrl.getAdminChatMembers);
router.patch("/chat/members/:id/remove", chatCtrl.removeChatMember);
router.patch("/chat/members/:id/add", chatCtrl.addChatMember);
router.get("/chat/messages", chatCtrl.getAdminChatMessages);
router.delete("/chat/messages/:id", chatCtrl.adminRemoveChatMessage);

export default router;
