import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live in this layout.
export const metadata: Metadata = {
  title: "Contact Us | Iconic Rome Tours",
  description:
    "Questions about a booking or planning your visit to Rome? Contact the Iconic Rome Tours team by email, phone or WhatsApp and we'll get back to you quickly.",
  alternates: { canonical: "/contact" },
}

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children
}
