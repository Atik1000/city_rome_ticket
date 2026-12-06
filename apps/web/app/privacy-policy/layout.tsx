import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live in this layout.
export const metadata: Metadata = {
  title: "Privacy Policy | Iconic Rome Tours",
  description:
    "How Iconic Rome Tours collects, uses and protects your personal data when you browse our website and book tours and tickets in Rome.",
  alternates: { canonical: "/privacy-policy" },
}

export default function PrivacyPolicyLayout({ children }: { children: React.ReactNode }) {
  return children
}
