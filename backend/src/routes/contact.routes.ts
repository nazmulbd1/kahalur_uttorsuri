import { Router } from "express";
import { submitContactMessage } from "../controllers/contact.controller";
import { validateBody } from "../middlewares/validate.middleware";
import { createContactSchema } from "../validators/contact.validator";

const router = Router();

router.post("/", validateBody(createContactSchema), submitContactMessage);

export default router;
