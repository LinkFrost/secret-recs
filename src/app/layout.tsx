import { ClerkProvider } from "@clerk/nextjs";
import { shadcn } from "@clerk/themes";
import { type Metadata } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";

import { Footer } from "~/components/layout/Footer";
import { Header } from "~/components/layout/Header";
import { ThemeProvider } from "~/components/layout/ThemeProvider";
import { Toaster } from "~/components/ui/sonner";
import { TooltipProvider } from "~/components/ui/tooltip";
import "~/styles/globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Secret Recs", template: "%s | Secret Recs" },
  description:
    "Secret Santa, but for recommendations. Swap a movie, show, game or book with your group, then review what you got.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable}`}
      suppressHydrationWarning
    >
      <body className="flex min-h-dvh flex-col font-sans">
        <ClerkProvider
          appearance={{
            theme: shadcn,
            variables: { colorModalBackdrop: "rgba(0, 0, 0, 0.5)" },
          }}
        >
          <ThemeProvider>
            <TooltipProvider>
              <Header />

              <main className="page-container flex-1 py-8 md:py-12">
                {children}
              </main>

              <Footer />

              <Toaster />
            </TooltipProvider>
          </ThemeProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
