import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live in this layout.
export const metadata: Metadata = {
  title: "Create an Account | Iconic Rome Tours",
  description:
    "Create your Iconic Rome Tours account to book Rome tours faster and keep all your tickets in one place.",
  robots: { index: false, follow: true },
}

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children
}
