import type { Metadata } from "next"
import { Poppins } from "next/font/google"
import "./globals.css"
import { Providers } from "./providers"

const poppins = Poppins({ 
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-poppins",
})

export const metadata: Metadata = {
  title: "Chroma Explorer",
  description: "GUI for exploring and managing ChromaDB collections",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={poppins.className}>
        <div className="hidden lg:block">
          <Providers>{children}</Providers>
        </div>
        <div className="lg:hidden flex min-h-screen items-center justify-center p-6 bg-background">
          <div className="text-center space-y-4 max-w-md">
            <h1 className="text-2xl font-bold text-foreground">Chroma Explorer</h1>
            <p className="text-muted-foreground">
              This website is not available for mobile or tablet view. Please access it from a desktop device.
            </p>
          </div>
        </div>
      </body>
    </html>
  )
}


