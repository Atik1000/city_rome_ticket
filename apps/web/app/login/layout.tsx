import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live in this layout.
export const metadata: Metadata = {
  title: "Log In | Iconic Rome Tours",
  description:
    "Log in to your Iconic Rome Tours account to view your bookings and manage your Rome tour tickets.",
  robots: { index: false, follow: true },
}

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children
}
