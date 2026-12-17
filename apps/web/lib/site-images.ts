import { getSiteImages, isSiteImagePath } from "@iconic/db/site-images";

/** Hero/CTA images chosen in the admin (server only); "" = use the defaults. */
export async function getHomepageImages(): Promise<{ hero: string; cta: string }> {
  try {
    const images = await getSiteImages();
    return {
      hero: isSiteImagePath(images.hero_image) ? images.hero_image : "",
      cta: isSiteImagePath(images.cta_image) ? images.cta_image : "",
    };
  } catch (error) {
    console.error("site images: could not load, using defaults", error);
    return { hero: "", cta: "" };
  }
}
