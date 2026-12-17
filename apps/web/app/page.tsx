import Navbar from "@/components/navbar"
import HeroCarousel from "@/components/hero-carousel"
import ToursSection from "@/components/tours-section"
import Footer from "@/components/footer"
import Blogs from "@/components/BlogSection"
import Video from "@/components/video_back"
import { getHomepageImages } from "@/lib/site-images"

// The blog section reads the database, which only exists at runtime.
export const dynamic = "force-dynamic"

export default async function Home() {
  const images = await getHomepageImages()
  return (
    <main className="w-full">
      <Navbar />
      <HeroCarousel image={images.hero || undefined} />
      <ToursSection />
      <Video image={images.cta || undefined} />
      <Blogs />
      <Footer />
    </main>
  )
}
