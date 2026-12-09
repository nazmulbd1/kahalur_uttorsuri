import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Tailwind class merge সহিত শর্তসাপেক্ষ ক্লাস নাম তৈরি করে।
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
