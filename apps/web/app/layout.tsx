import type React from "react"
import type { Metadata } from "next"
import { Inter, Fraunces } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"
import StoreProvider from "@/components/StoreProvider"
import { LanguageProvider } from "@/components/LanguageProvider"
import GoogleTranslate from "@/components/GoogleTranslate"
import MotionProvider from "@/components/animation/motion-provider"
import { Toaster } from "@/components/ui/sonner"
import DiscountModal from "@/components/discount-modal"
import { CompanyInfoProvider } from "@/components/CompanyInfoProvider"
import { getSiteCompanyInfo } from "@/lib/company"

// Company info (email, phone, social links) is edited in the admin panel and read
// from the database on each request, so a change shows up without a rebuild.
export const dynamic = "force-dynamic"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  axes: ["opsz"],
})

export const metadata: Metadata = {
  title: "Iconic Rome Tours- Skip-the-Line Tours & Experiences in Rome",
  description:
    "Book skip-the-line tickets and expert-guided tours of the Colosseum, Vatican, Pantheon and more with Iconic Rome Tours. Instant mobile tickets.",
  metadataBase: new URL("https://iconicrometours.com"),
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-32.png", type: "image/png", sizes: "32x32" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    apple: "/apple-icon.png",
  },
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const companyInfo = await getSiteCompanyInfo()

  return (
    <html lang="en">
      <body className={`${inter.variable} ${fraunces.variable} font-sans antialiased`}>
        <CompanyInfoProvider value={companyInfo}>
        <LanguageProvider>
          <StoreProvider>
            <MotionProvider>
              <GoogleTranslate />
              {children}
              {/* Admin notice: shown on whichever page a visitor lands on first */}
              <DiscountModal />
            </MotionProvider>
          </StoreProvider>
        </LanguageProvider>
        </CompanyInfoProvider>
        <Toaster position="top-center" richColors closeButton duration={30000} />
        <Analytics />
      </body>
    </html>
  )
}
