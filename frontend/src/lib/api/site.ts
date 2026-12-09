import apiClient, { USE_MOCK, successResponse } from "./axios";
import type { ApiResponse, SiteSettings, Stats, User } from "@/types";
import { mockSettings, mockStats, mockMembers } from "@/lib/mock";

export async function getStats(): Promise<ApiResponse<Stats>> {
  if (USE_MOCK) return successResponse({ ...mockStats });
  const res = await apiClient.get("/site/stats");
  return res.data;
}

export async function getSettings(): Promise<ApiResponse<SiteSettings>> {
  if (USE_MOCK) return successResponse({ ...mockSettings });
  const res = await apiClient.get("/site/settings");
  return res.data;
}

export async function getTeam(): Promise<ApiResponse<User[]>> {
  if (USE_MOCK) {
    const team = mockMembers.filter((m) => m.status === "approved");
    return successResponse([...team]);
  }
  const res = await apiClient.get("/team");
  return res.data;
}

export async function submitContact(data: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<ApiResponse> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 600));
    return successResponse(null, "আপনার বার্তা সফলভাবে পাঠানো হয়েছে!");
  }
  const res = await apiClient.post("/contact", data);
  return res.data;
}
