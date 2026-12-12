import type { Metadata, Viewport } from "next";
import { Figtree, Gabarito } from "next/font/google";
import { Providers } from "@/components/Providers";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import "./globals.css";

const display = Gabarito({ variable: "--font-gabarito", subsets: ["latin"], weight: ["500", "600", "700", "800"] });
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
};

export const viewport: Viewport = {
  themeColor: "#05071a",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only z-[60] rounded-full bg-lav-200 px-4 py-2 font-semibold text-night-950 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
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
