import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import type { Metadata } from "next"
import TourAvailabilityPage from "@/components/tour-availability-page"
import { getTourSeo } from "@/lib/tour-seo"

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const tour = await getTourSeo((await params).id)
    if (!tour) return {}
    return {
        title: `Check Availability: ${tour.title} | Iconic Rome Tours`,
        description: `Pick a date and time and book ${tour.title} online with Iconic Rome Tours.`,
        // A booking step of the tour page; the tour page is the one to rank.
        alternates: { canonical: `/tour/${tour.id}` },
    }
}

export default async function Page({ params }: Props) {
    const { id } = await params
    return (
        <main className="w-full">
            <Navbar />
            <TourAvailabilityPage tourId={Number.parseInt(id)} />
            <Footer />
        </main>
    )
}
