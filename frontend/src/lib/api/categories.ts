import apiClient, { USE_MOCK, successResponse } from "./axios";
import type { ApiResponse, Category } from "@/types";
import { mockCategories } from "@/lib/mock";

export async function getCategories(): Promise<ApiResponse<Category[]>> {
  if (USE_MOCK) {
    return successResponse(mockCategories);
  }
  const res = await apiClient.get("/categories");
  return res.data;
}
