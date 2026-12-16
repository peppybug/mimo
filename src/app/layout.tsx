import type { Metadata, Viewport } from "next";
import { Figtree, Unbounded } from "next/font/google";
import { Providers } from "@/components/Providers";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { TEXT_SIZE_BOOT } from "@/lib/textSize";
import "./globals.css";

const display = Unbounded({ variable: "--font-unbounded", subsets: ["latin"], weight: ["500", "600", "700", "800"] });
const body = Figtree({ variable: "--font-figtree", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "MIMO: Meet your new favorite AI", template: "%s · MIMO" },
  description:
    "MIMO is a free AI assistant with a little personality. Smart conversations, creative help and a friendly mascot named Mimo. Free to get started.",
  openGraph: {
    title: "MIMO: Meet your new favorite AI",
    description: "Powerful AI, a little personality, and a whole lot of possibilities. Free to get started.",
    type: "website",
  },
  // Google Search Console ownership of https://peppybug.github.io/mimo/ (needed for Google sign-in branding)
  verification: { google: "iU_coBAQBsayUam66RZ5cu_3VciUMEjaGoOTYgS42x0" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        {/* Applies a saved text size before the first paint. */}
        <script dangerouslySetInnerHTML={{ __html: TEXT_SIZE_BOOT }} />
      </head>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only z-[60] rounded-full bg-lime px-4 py-2 font-semibold text-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <Providers>
          <Nav />
          <main id="main">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
