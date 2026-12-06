import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live in this layout.
export const metadata: Metadata = {
  title: "About Us | Iconic Rome Tours",
  description:
    "Meet Iconic Rome Tours, the Rome-based team behind skip-the-line tickets and expert-guided tours of the Colosseum, Vatican and the city's top landmarks.",
  alternates: { canonical: "/about-us" },
}

export default function AboutUsLayout({ children }: { children: React.ReactNode }) {
  return children
}
