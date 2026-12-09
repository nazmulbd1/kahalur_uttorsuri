import { Router } from "express";
import authRoutes from "./auth.routes";
import postRoutes from "./post.routes";
import categoryRoutes from "./category.routes";
import adminRoutes from "./admin.routes";
import chatRoutes from "./chat.routes";
import siteRoutes from "./site.routes";
import contactRoutes from "./contact.routes";
import { getTeam } from "../controllers/site.controller";

const router = Router();

router.use("/auth", authRoutes);
router.use("/posts", postRoutes);
router.use("/categories", categoryRoutes);
router.use("/admin", adminRoutes);
router.use("/chat", chatRoutes);
router.use("/site", siteRoutes);
router.use("/contact", contactRoutes);
router.get("/team", getTeam);

export default router;
