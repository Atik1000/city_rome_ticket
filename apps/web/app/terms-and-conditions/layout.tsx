import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live in this layout.
export const metadata: Metadata = {
  title: "Terms & Conditions | Iconic Rome Tours",
  description:
    "The terms and conditions for booking tours and tickets with Iconic Rome Tours, including payments, cancellations, refunds and participant responsibilities.",
  alternates: { canonical: "/terms-and-conditions" },
}

export default function TermsAndConditionsLayout({ children }: { children: React.ReactNode }) {
  return children
}
