// Company Info: optional contact details and social links edited on the admin
// Settings page and shown across the public website.
import { prisma } from "./index";

export const COMPANY_FIELDS = ["email", "phone", "facebook", "instagram", "tiktok"] as const;
export type CompanyField = (typeof COMPANY_FIELDS)[number];
export type CompanyInfo = Record<CompanyField, string>;

const KEY_PREFIX = "company.";

/** Stored values; a field that was never set (or was cleared) is "". */
export async function getCompanyInfo(): Promise<CompanyInfo> {
  const rows = await prisma.setting.findMany({
    where: { key: { in: COMPANY_FIELDS.map((f) => KEY_PREFIX + f) } },
  });
  const byKey = new Map(rows.map((r) => [r.key, r.value]));
  const info = {} as CompanyInfo;
  for (const f of COMPANY_FIELDS) info[f] = byKey.get(KEY_PREFIX + f) ?? "";
  return info;
}

export async function saveCompanyInfo(values: Partial<CompanyInfo>): Promise<CompanyInfo> {
  const fields = COMPANY_FIELDS.filter((f) => typeof values[f] === "string");
  await prisma.$transaction(
    fields.map((f) =>
      prisma.setting.upsert({
        where: { key: KEY_PREFIX + f },
        create: { key: KEY_PREFIX + f, value: values[f]! },
        update: { value: values[f]! },
      })
    )
  );
  return getCompanyInfo();
}
