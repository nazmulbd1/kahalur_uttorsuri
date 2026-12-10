import apiClient, { USE_MOCK, successResponse, errorResponse } from "./axios";
import type { ApiResponse, User } from "@/types";
import {
  mockMembers,
  mockApplications,
  getMockCurrentUser,
  setMockCurrentUserId,
} from "@/lib/mock";

// Mock OTP tracking (email -> { attempts, lastSentAt, invalidated })
const mockOtpState = new Map<
  string,
  { attempts: number; lastSentAt: number; invalidated: boolean }
>();

/** সদস্য আবেদন (register) */
export async function registerApplication(
  formData: FormData
): Promise<ApiResponse<{ email?: string; user?: User } | null>> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 700));
    const name = String(formData.get("name") || "নতুন আবেদনকারী");
    const fatherName = String(formData.get("fatherName") || "");
    const phone = String(formData.get("phone") || "");
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const dateOfBirth = String(formData.get("dateOfBirth") || "");
    const bloodGroup = String(formData.get("bloodGroup") || "");
    const gender = String(formData.get("gender") || "");
    const religion = String(formData.get("religion") || "");
    const maritalStatus = String(formData.get("maritalStatus") || "");
    const orgPosition = String(formData.get("orgPosition") || "");
    const profession = String(formData.get("profession") || "");
    const presentAddress = String(formData.get("presentAddress") || "");
    const permanentAddress = String(formData.get("permanentAddress") || "");
    const education = String(formData.get("education") || "");
    const motivation = String(formData.get("motivation") || "");
    const avatarFile = formData.get("avatar") as File | null;
    const avatar =
      avatarFile && typeof URL !== "undefined" && avatarFile.size > 0
        ? URL.createObjectURL(avatarFile)
        : "";

    const id = `a_${Date.now()}`;
    mockApplications.unshift({
      _id: id,
      name,
      fatherName,
      phone,
      email,
      avatar,
      dateOfBirth,
      bloodGroup,
      gender,
      religion,
      maritalStatus,
      orgPosition,
      profession,
      presentAddress,
      permanentAddress,
      education,
      motivation,
      status: "pending",
      emailVerified: false,
      createdAt: new Date().toISOString(),
    });

    mockMembers.push({
      _id: `u_${Date.now()}`,
      name,
      fatherName,
      phone,
      email,
      avatar,
      role: "member",
      status: "pending",
      emailVerified: false,
      chatAccess: "none",
      dateOfBirth,
      bloodGroup,
      gender,
      religion,
      maritalStatus,
      orgPosition,
      profession,
      presentAddress,
      permanentAddress,
      education,
      createdAt: new Date().toISOString(),
    });

    mockOtpState.set(email, {
      attempts: 0,
      lastSentAt: Date.now(),
      invalidated: false,
    });

    return successResponse(
      { email },
      "আবেদন তৈরি হয়েছে। অনুগ্রহ করে ইমেইল যাচাই করুন (Mock OTP: 123456)।"
    );
  }
  const res = await apiClient.post("/auth/register", formData);
  return res.data;
}

/** ইমেইল ভেরিফিকেশন (OTP) */
export async function verifyEmail(
  email: string,
  otp: string
): Promise<ApiResponse> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500));
    const key = email.trim().toLowerCase();
    const state = mockOtpState.get(key) || {
      attempts: 0,
      lastSentAt: Date.now(),
      invalidated: false,
    };

    if (state.invalidated) {
      throw {
        response: {
          status: 400,
          data: {
            success: false,
            message:
              "৫ বার ভুল কোড দেওয়ার কারণে OTP বাতিল করা হয়েছে। অনুগ্রহ করে নতুন কোড চান।",
          },
        },
      };
    }

    if (otp.trim() !== "123456") {
      state.attempts += 1;
      if (state.attempts >= 5) {
        state.invalidated = true;
        mockOtpState.set(key, state);
        throw {
          response: {
            status: 400,
            data: {
              success: false,
              message:
                "৫ বার ভুল কোড দেওয়ার কারণে OTP বাতিল করা হয়েছে। অনুগ্রহ করে নতুন কোড চান।",
            },
          },
        };
      }
      mockOtpState.set(key, state);
      throw {
        response: {
          status: 400,
          data: {
            success: false,
            message: `ভুল ভেরিফিকেশন কোড। আরও ${5 - state.attempts} বার চেষ্টা করতে পারবেন।`,
          },
        },
      };
    }

    const app = mockApplications.find((a) => a.email.toLowerCase() === key);
    if (app) app.emailVerified = true;
    const member = mockMembers.find((m) => m.email.toLowerCase() === key);
    if (member) member.emailVerified = true;
    mockOtpState.delete(key);

    return successResponse(
      { email: key, emailVerified: true },
      "ইমেইল যাচাই সম্পন্ন, আপনার আবেদন অ্যাডমিনের যাচাইয়ের জন্য জমা হয়েছে"
    );
  }
  const res = await apiClient.post("/auth/verify-email", { email, otp });
  return res.data;
}

/** পুনরায় OTP পাঠানো */
export async function resendOtp(email: string): Promise<ApiResponse> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 450));
    const key = email.trim().toLowerCase();
    const state = mockOtpState.get(key);
    if (state && Date.now() - state.lastSentAt < 180 * 1000 && !state.invalidated) {
      throw {
        response: {
          status: 429,
          data: {
            success: false,
            message: "আরেকটি কোড চাইতে অনুগ্রহ করে ৩ মিনিট অপেক্ষা করুন।",
          },
        },
      };
    }
    mockOtpState.set(key, {
      attempts: 0,
      lastSentAt: Date.now(),
      invalidated: false,
    });
    return successResponse(
      { email: key },
      "নতুন ভেরিফিকেশন কোড পাঠানো হয়েছে (Mock OTP: 123456)"
    );
  }
  const res = await apiClient.post("/auth/resend-otp", { email });
  return res.data;
}

/** পাসওয়ার্ড রিসেটের জন্য ইমেইলে OTP পাঠানো (verify-এর কোটা থেকে আলাদা) */
export async function forgotPassword(email: string): Promise<ApiResponse> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500));
    return successResponse(
      {
        email: email.trim().toLowerCase(),
        cooldownSeconds: 180,
        expiresInSeconds: 180,
      },
      "পাসওয়ার্ড রিসেট কোড পাঠানো হয়েছে (Mock OTP: 123456)"
    );
  }
  const res = await apiClient.post("/auth/forgot-password", { email });
  return res.data;
}

/** OTP যাচাই করে নতুন পাসওয়ার্ড সেট করা */
export async function resetPassword(
  email: string,
  otp: string,
  newPassword: string
): Promise<ApiResponse> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500));
    if (otp.trim() !== "123456") {
      throw {
        response: {
          status: 400,
          data: {
            success: false,
            message: "ভুল বা মেয়াদোত্তীর্ণ রিসেট কোড। অনুগ্রহ করে আবার কোড পাঠান।",
          },
        },
      };
    }
    return successResponse(null, "পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে");
  }
  const res = await apiClient.post("/auth/reset-password", {
    email,
    otp,
    newPassword,
  });
  return res.data;
}

/** লগইন */
export async function login(
  identifier: string,
  password: string
): Promise<ApiResponse<{ user: User }>> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500));
    const q = identifier.trim().toLowerCase();
    const matched = mockMembers.find(
      (m) => m.email.toLowerCase() === q || m.phone === q
    );
    if (!matched) {
      return errorResponse("ইমেইল/ফোন নম্বর অথবা পাসওয়ার্ড সঠিক নয়", null as any);
    }
    if (matched.emailVerified === false) {
      throw {
        response: {
          status: 403,
          data: {
            success: false,
            message:
              "আপনার ইমেইল এখনো যাচাই করা হয়নি। অনুগ্রহ করে ইমেইল যাচাই করুন।",
            data: { email: matched.email, emailVerified: false },
          },
        },
      };
    }
    if (matched.status === "approved" || matched.status === "deletion_requested") {
      setMockCurrentUserId(matched._id);
    }
    if (matched.status === "deletion_requested") {
      return {
        ...successResponse({ user: matched, code: "DELETION_PENDING" }, "অ্যাকাউন্ট ডিলিট অনুরোধ প্রক্রিয়াধীন আছে"),
        code: "DELETION_PENDING",
      };
    }
    return successResponse({ user: matched }, "লগইন সফল");
  }
  const res = await apiClient.post("/auth/login", { identifier, password });
  return res.data;
}

/** লগআউট */
export async function logout(): Promise<ApiResponse> {
  if (USE_MOCK) {
    setMockCurrentUserId(null);
    return successResponse(null, "লগআউট সফল");
  }
  const res = await apiClient.post("/auth/logout");
  return res.data;
}

/** রিফ্রেশ টোকেন */
export async function refreshToken(): Promise<ApiResponse> {
  if (USE_MOCK) return successResponse(null, "রিফ্রেশ সফল");
  const res = await apiClient.post("/auth/refresh");
  return res.data;
}

/** বর্তমান ইউজার */
export async function getMe(): Promise<ApiResponse<User>> {
  if (USE_MOCK) {
    if (typeof document !== "undefined" && !document.cookie.includes("auth_token=")) {
      return errorResponse("লগইন করা নেই", null as any);
    }
    const user = getMockCurrentUser();
    if (user.status === "deletion_requested") {
      return { ...successResponse(user), code: "DELETION_PENDING" };
    }
    return successResponse(user);
  }
  const res = await apiClient.get("/auth/me");
  return res.data;
}

/** পাসওয়ার্ড পরিবর্তন */
export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<ApiResponse> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500));
    return successResponse(null, "পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে");
  }
  const res = await apiClient.patch("/auth/change-password", {
    currentPassword,
    newPassword,
  });
  return res.data;
}

/** প্রোফাইল আপডেট */
export async function updateProfile(data: Partial<User>): Promise<ApiResponse<User>> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500));
    const current = getMockCurrentUser();
    Object.assign(current, data);
    return successResponse({ ...current }, "প্রোফাইল আপডেট হয়েছে");
  }
  const res = await apiClient.patch("/auth/profile", data);
  return res.data;
}

/** প্রোফাইল ছবি আপডেট */
export async function updateAvatar(file: File): Promise<ApiResponse<User>> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500));
    const current = getMockCurrentUser();
    current.avatar = URL.createObjectURL(file);
    return successResponse({ ...current }, "ছবি আপডেট হয়েছে");
  }
  const form = new FormData();
  form.append("avatar", file);
  const res = await apiClient.patch("/auth/avatar", form);
  return res.data;
}

/** অ্যাকাউন্ট ডিলিট অনুরোধ */
export async function requestDeleteAccount(payload: {
  password: string;
  confirmText: string;
  reason?: string;
}): Promise<ApiResponse> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const current = getMockCurrentUser();
    if (current.role === "admin") {
      return errorResponse("Admin cannot self-delete account");
    }
    if (!payload.password || payload.confirmText !== "DELETE") {
      return errorResponse("Invalid confirmation");
    }
    current.previousStatus = current.status;
    current.status = "deletion_requested";
    current.deletionRequestedAt = new Date().toISOString();
    current.deletionReason = payload.reason || "";
    current.chatAccess = "removed";
    if (current.role === "moderator") current.role = "member";
    setMockCurrentUserId(null);
    return successResponse(null, "Account deletion request submitted");
  }
  const res = await apiClient.post("/auth/delete-account", payload);
  return res.data;
}

/** ডিলিট অনুরোধ বাতিল করে অ্যাকাউন্ট পুনরুদ্ধার */
export async function restoreAccount(): Promise<ApiResponse<{ user: User }>> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const current = getMockCurrentUser();
    current.status = current.previousStatus || "approved";
    current.previousStatus = undefined;
    current.deletionRequestedAt = undefined;
    current.deletionReason = undefined;
    return successResponse({ user: { ...current } }, "Account restored");
  }
  const res = await apiClient.post("/auth/restore-account");
  return res.data;
}

/** ক্রস-অরিজিন Socket.IO কানেকশনের জন্য শর্ট-লাইভড অ্যাক্সেস টোকেন */
export async function getSocketToken(): Promise<ApiResponse<{ token: string }>> {
  if (USE_MOCK) {
    return successResponse({ token: "mock-socket-token" });
  }
  const res = await apiClient.get("/auth/socket-token");
  return res.data;
}
