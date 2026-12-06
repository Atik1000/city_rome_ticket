import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live in this layout.
export const metadata: Metadata = {
  title: "Legal Notice | Iconic Rome Tours",
  description:
    "Legal information about the Iconic Rome Tours website: operator details, intellectual property and limitation of liability.",
  alternates: { canonical: "/legal-notice" },
}

export default function LegalNoticeLayout({ children }: { children: React.ReactNode }) {
  return children
}
