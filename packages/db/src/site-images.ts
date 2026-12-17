// Homepage images chosen on the admin Settings page: the hero background and
// the CTA ("Book the Past") section background. "" = use the built-in default.
import { prisma } from "./index";

export const SITE_IMAGE_FIELDS = ["hero_image", "cta_image"] as const;
export type SiteImageField = (typeof SITE_IMAGE_FIELDS)[number];
export type SiteImages = Record<SiteImageField, string>;

const KEY_PREFIX = "site.";

export async function getSiteImages(): Promise<SiteImages> {
  const rows = await prisma.setting.findMany({
    where: { key: { in: SITE_IMAGE_FIELDS.map((f) => KEY_PREFIX + f) } },
  });
  const byKey = new Map(rows.map((r) => [r.key, r.value]));
  const images = {} as SiteImages;
  for (const f of SITE_IMAGE_FIELDS) images[f] = byKey.get(KEY_PREFIX + f) ?? "";
  return images;
}

export async function saveSiteImages(values: Partial<SiteImages>): Promise<SiteImages> {
  const fields = SITE_IMAGE_FIELDS.filter((f) => typeof values[f] === "string");
  await prisma.$transaction(
    fields.map((f) =>
      prisma.setting.upsert({
        where: { key: KEY_PREFIX + f },
        create: { key: KEY_PREFIX + f, value: values[f]! },
        update: { value: values[f]! },
      })
    )
  );
  return getSiteImages();
}

/** Only uploaded files (served from /api/v1/files/) may be used as site images. */
export function isSiteImagePath(value: string): boolean {
  return /^\/api\/v1\/files\/[A-Za-z0-9._-]+$/.test(value);
}
