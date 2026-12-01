import Navbar from "@/components/navbar"
import HeroCarousel from "@/components/hero-carousel"
import ToursSection from "@/components/tours-section"
import Footer from "@/components/footer"
import Blogs from "@/components/BlogSection"
import Video from "@/components/video_back"

// The blog section reads the database, which only exists at runtime.
export const dynamic = "force-dynamic"

export default function Home() {
  return (
    <main className="w-full">
      <Navbar />
      <HeroCarousel />
      <ToursSection />
      <Video/>
      <Blogs />
      <Footer />
    </main>
  )
}
