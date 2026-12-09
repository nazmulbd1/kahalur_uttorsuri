import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { defaultLocale, isValidLocale, LOCALE_COOKIE, type Locale } from "./config";

export async function getCookieLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(LOCALE_COOKIE)?.value;
  // Never auto-detect browser Accept-Language; always default to English on first visit
  return isValidLocale(raw) ? raw : defaultLocale;
}

export default getRequestConfig(async () => {
  const locale = await getCookieLocale();
  const messages = (await import(`../../messages/${locale}.json`)).default;

  return {
    locale,
    messages,
  };
});
