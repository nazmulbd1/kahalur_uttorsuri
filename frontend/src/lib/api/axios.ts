import axios from "axios";
import { defaultLocale, isValidLocale, LOCALE_COOKIE, type Locale } from "@/i18n/config";

export function getClientLocale(): Locale {
  if (typeof document === "undefined") return defaultLocale;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${LOCALE_COOKIE}=`));
  const value = match?.split("=")[1];
  return isValidLocale(value) ? value : defaultLocale;
}

/**
 * Axios কেন্দ্রীয় ইনস্ট্যান্স। withCredentials: true দিয়ে
 * httpOnly cookie (JWT) এবং Accept-Language header সহ সব অনুরোধ পাঠায়।
 */
const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "/api/v1",
  withCredentials: true,
  timeout: 45000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  config.headers["Accept-Language"] = getClientLocale();
  if (typeof FormData !== "undefined" && config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }
  return config;
});

let refreshPromise: Promise<void> | null = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes("/auth/login") &&
      !originalRequest.url?.includes("/auth/refresh")
    ) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = apiClient
            .post("/auth/refresh")
            .then(() => undefined)
            .finally(() => {
              refreshPromise = null;
            });
        }
        await refreshPromise;
        return apiClient(originalRequest);
      } catch (refreshError) {
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;

/** Mock mode চালু আছে কিনা */
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

/** স্ট্যান্ডার্ড সাফল্য রেসপন্স তৈরি */
export function successResponse<T>(data: T, message = "সফল", meta?: any) {
  return { success: true, message, data, meta };
}

/** স্ট্যান্ডার্ড ব্যর্থতা রেসপন্স তৈরি */
export function errorResponse<T = null>(message: string, data: T = null as T) {
  return { success: false, message, data };
}
