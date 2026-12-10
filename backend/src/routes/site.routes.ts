import { Router } from "express";
import * as siteCtrl from "../controllers/site.controller";
import { protect, requireApproved } from "../middlewares/auth.middleware";
import { restrictTo } from "../middlewares/role.middleware";
import { validateBody } from "../middlewares/validate.middleware";
import { uploadImageMiddleware } from "../middlewares/upload.middleware";
import { createUpdateSettingsSchema } from "../validators/admin.validator";

const router = Router();

router.get("/stats", siteCtrl.getSiteStats);
router.get("/settings", siteCtrl.getSiteSettings);

router.patch(
  "/settings",
  protect,
  requireApproved,
  restrictTo("admin"),
  validateBody(createUpdateSettingsSchema),
  siteCtrl.updateSiteSettings
);

router.patch(
  "/developer/avatar",
  protect,
  requireApproved,
  restrictTo("admin"),
  uploadImageMiddleware.single("avatar"),
  siteCtrl.updateDeveloperAvatar
);

router.patch(
  "/stats",
  protect,
  requireApproved,
  restrictTo("admin"),
  siteCtrl.updateSiteStats
);

export default router;
