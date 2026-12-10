import { Router } from "express";
import * as authCtrl from "../controllers/auth.controller";
import { protect, requireApproved } from "../middlewares/auth.middleware";
import {
  authLimiter,
  resendOtpLimiter,
} from "../middlewares/rateLimit.middleware";
import { uploadImageMiddleware } from "../middlewares/upload.middleware";
import { validateBody } from "../middlewares/validate.middleware";
import {
  createChangePasswordSchema,
  createDeleteAccountSchema,
  createForgotPasswordSchema,
  createLoginSchema,
  createRegisterSchema,
  createResendOtpSchema,
  createResetPasswordSchema,
  createUpdateProfileSchema,
  createVerifyEmailSchema,
} from "../validators/auth.validator";

const router = Router();

router.post(
  "/register",
  authLimiter,
  uploadImageMiddleware.single("avatar"),
  validateBody(createRegisterSchema),
  authCtrl.register
);

router.post(
  "/verify-email",
  authLimiter,
  validateBody(createVerifyEmailSchema),
  authCtrl.verifyEmail
);

router.post(
  "/resend-otp",
  resendOtpLimiter,
  validateBody(createResendOtpSchema),
  authCtrl.resendOtp
);

router.post(
  "/forgot-password",
  resendOtpLimiter,
  validateBody(createForgotPasswordSchema),
  authCtrl.forgotPassword
);

router.post(
  "/reset-password",
  authLimiter,
  validateBody(createResetPasswordSchema),
  authCtrl.resetPassword
);

router.post(
  "/login",
  authLimiter,
  validateBody(createLoginSchema),
  authCtrl.login
);

router.post("/logout", authCtrl.logout);
router.post("/refresh", authCtrl.refresh);

router.get("/me", protect, authCtrl.getMe);
router.get("/socket-token", protect, requireApproved, authCtrl.getSocketToken);

router.post(
  "/delete-account",
  protect,
  requireApproved,
  validateBody(createDeleteAccountSchema),
  authCtrl.requestDeleteAccount
);

router.post("/restore-account", protect, authCtrl.restoreAccount);

router.patch(
  "/change-password",
  protect,
  requireApproved,
  validateBody(createChangePasswordSchema),
  authCtrl.changePassword
);

router.patch(
  "/profile",
  protect,
  requireApproved,
  uploadImageMiddleware.single("avatar"),
  validateBody(createUpdateProfileSchema),
  authCtrl.updateProfile
);

router.patch(
  "/avatar",
  protect,
  requireApproved,
  uploadImageMiddleware.single("avatar"),
  authCtrl.updateAvatar
);

export default router;
