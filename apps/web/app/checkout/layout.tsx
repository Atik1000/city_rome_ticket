import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live in this layout.
export const metadata: Metadata = {
  title: "Checkout | Iconic Rome Tours",
  description:
    "Complete your secure booking with Iconic Rome Tours and receive your Rome tour tickets instantly.",
  robots: { index: false, follow: true },
}

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return children
}
