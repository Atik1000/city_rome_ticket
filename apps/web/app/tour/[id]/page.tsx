import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import type { Metadata } from "next"
import TourDetailPage from "@/components/tour-detail-page"
import { getTourSeo, metaDescription } from "@/lib/tour-seo"

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const tour = await getTourSeo((await params).id)
    if (!tour) return {}
    const description = metaDescription(tour.description)
    const image = tour.images[0]?.file
    return {
        title: `${tour.title} | Iconic Rome Tours`,
        description,
        alternates: { canonical: `/tour/${tour.id}` },
        openGraph: {
            title: tour.title,
            description,
            images: image ? [image] : undefined,
        },
    }
}

export default async function TourPage({ params }: Props) {
    const { id } = await params
    return (
        <main className="w-full">
            <Navbar />
            <TourDetailPage tourId={Number.parseInt(id)} />
            <Footer />
        </main>
    )
}
