import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live in this layout.
export const metadata: Metadata = {
  title: "Your Cart | Iconic Rome Tours",
  description:
    "Review the Rome tours and tickets in your cart before checking out with Iconic Rome Tours.",
  robots: { index: false, follow: true },
}

export default function CartLayout({ children }: { children: React.ReactNode }) {
  return children
}
