// Company contact details and social links. The values come from the admin
// panel (Settings → Company Info); this file is safe to import from client code.

export interface SiteCompanyInfo {
  /** Always set: falls back to the default when the admin left it empty. */
  email: string;
  /** Always set: falls back to the default when the admin left it empty. */
  phone: string;
  /** Social links are "" when not given, and their footer icon is hidden. */
  facebook: string;
  instagram: string;
  tiktok: string;
}

/** Shown until an email / phone number is saved in the admin panel. */
export const DEFAULT_COMPANY_INFO: SiteCompanyInfo = {
  email: "info@iconicrometours.com",
  phone: "+39 371 046 2213",
  facebook: "",
  instagram: "",
  tiktok: "",
};

/** "+39 371 046 2213" → "tel:+393710462213" */
export function telHref(phone: string): string {
  return `tel:${phone.trim().startsWith("+") ? "+" : ""}${phone.replace(/\D/g, "")}`;
}

/** "+39 371 046 2213" → "https://wa.me/393710462213" */
export function whatsappHref(phone: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}`;
}
