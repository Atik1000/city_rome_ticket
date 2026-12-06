import type React from "react"
import type { Metadata } from "next"

// The page itself is a client component, so its SEO tags live in this layout.
export const metadata: Metadata = {
  title: "Account Settings | Iconic Rome Tours",
  description:
    "Manage your Iconic Rome Tours profile, bookings and account preferences.",
  robots: { index: false, follow: true },
}

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return children
}
