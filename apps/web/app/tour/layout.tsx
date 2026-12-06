import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live in this layout.
export const metadata: Metadata = {
  title: "Rome Tours & Skip-the-Line Tickets | Iconic Rome Tours",
  description:
    "Browse all Rome tours and skip-the-line tickets: Colosseum, Vatican Museums, Sistine Chapel, Pantheon and more. Compare prices, check live availability and book online.",
  alternates: { canonical: "/tour" },
}

export default function TourLayout({ children }: { children: React.ReactNode }) {
  return children
}
