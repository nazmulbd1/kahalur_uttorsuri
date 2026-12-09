import { Router } from "express";
import * as catCtrl from "../controllers/category.controller";
import { protect, requireApproved } from "../middlewares/auth.middleware";
import { restrictTo } from "../middlewares/role.middleware";
import { validateBody } from "../middlewares/validate.middleware";
import {
  createCategorySchema,
  createUpdateCategorySchema,
} from "../validators/admin.validator";

const router = Router();

router.get("/", catCtrl.listCategories);

router.post(
  "/",
  protect,
  requireApproved,
  restrictTo("admin"),
  validateBody(createCategorySchema),
  catCtrl.createCategory
);

router.patch(
  "/:id",
  protect,
  requireApproved,
  restrictTo("admin"),
  validateBody(createUpdateCategorySchema),
  catCtrl.updateCategory
);

router.delete(
  "/:id",
  protect,
  requireApproved,
  restrictTo("admin"),
  catCtrl.deleteCategory
);

export default router;
