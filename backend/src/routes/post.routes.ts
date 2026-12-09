import { Router } from "express";
import * as postCtrl from "../controllers/post.controller";
import {
  optionalProtect,
  protect,
  requireApproved,
} from "../middlewares/auth.middleware";
import { restrictTo } from "../middlewares/role.middleware";
import { uploadImageMiddleware } from "../middlewares/upload.middleware";
import { validateBody } from "../middlewares/validate.middleware";
import {
  createCreatePostSchema,
  createUpdatePostSchema,
} from "../validators/post.validator";

const router = Router();

// Static / specific routes MUST precede /:slug
router.get("/archive", postCtrl.getArchive);
router.get("/sitemap", postCtrl.getSitemapPosts);
router.get(
  "/manage/list",
  protect,
  requireApproved,
  restrictTo("admin", "moderator"),
  postCtrl.listManagePosts
);

// Public list & detail
router.get("/", postCtrl.listPublicPosts);
router.get("/:slug/related", postCtrl.getRelatedPosts);
router.get("/:slug", optionalProtect, postCtrl.getPostDetail);

// Admin & Moderator mutations
router.post(
  "/",
  protect,
  requireApproved,
  restrictTo("admin", "moderator"),
  uploadImageMiddleware.array("images", 10),
  validateBody(createCreatePostSchema),
  postCtrl.createPost
);

router.patch(
  "/:id/hide",
  protect,
  requireApproved,
  restrictTo("admin", "moderator"),
  postCtrl.hidePost
);

router.patch(
  "/:id/unhide",
  protect,
  requireApproved,
  restrictTo("admin", "moderator"),
  postCtrl.unhidePost
);

router.patch(
  "/:id",
  protect,
  requireApproved,
  restrictTo("admin", "moderator"),
  uploadImageMiddleware.array("images", 10),
  validateBody(createUpdatePostSchema),
  postCtrl.updatePost
);

router.delete(
  "/:id",
  protect,
  requireApproved,
  restrictTo("admin", "moderator"),
  postCtrl.deletePost
);

export default router;
