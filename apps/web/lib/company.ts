import { getCompanyInfo } from "@iconic/db/company";
import { DEFAULT_COMPANY_INFO, type SiteCompanyInfo } from "./company-info";

/** Only http(s) links may reach an href; anything else is treated as not given. */
function safeUrl(value: string): string {
  const v = value.trim();
  return /^https?:\/\//i.test(v) ? v : "";
}

/**
 * Company info for the public site (server only). Email and phone fall back to
 * the defaults when empty; a database failure must never take a page down.
 */
export async function getSiteCompanyInfo(): Promise<SiteCompanyInfo> {
  try {
    const stored = await getCompanyInfo();
    return {
      email: stored.email.trim() || DEFAULT_COMPANY_INFO.email,
      phone: stored.phone.trim() || DEFAULT_COMPANY_INFO.phone,
      facebook: safeUrl(stored.facebook),
      instagram: safeUrl(stored.instagram),
      tiktok: safeUrl(stored.tiktok),
    };
  } catch (error) {
    console.error("company info: could not load, using defaults", error);
    return DEFAULT_COMPANY_INFO;
  }
}
