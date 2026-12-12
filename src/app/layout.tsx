import { ClerkProvider } from "@clerk/nextjs";
import { shadcn } from "@clerk/themes";
import { type Metadata } from "next";
import {
  Fraunces,
  Geist,
  Geist_Mono,
  Mountains_of_Christmas,
} from "next/font/google";

import { Snowfall } from "~/components/festive/Snowfall";
import { Footer } from "~/components/layout/Footer";
import { Header } from "~/components/layout/Header";
import { ThemeProvider } from "~/components/layout/ThemeProvider";
import { Toaster } from "~/components/ui/sonner";
import { TooltipProvider } from "~/components/ui/tooltip";
import { env } from "~/env";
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

const mountains = Mountains_of_Christmas({
  variable: "--font-mountains",
  subsets: ["latin"],
  weight: ["400", "700"],
});

const festiveScript = `try{if(localStorage.getItem("festive")==="off")document.documentElement.dataset.festive="off"}catch(e){}`;

export const metadata: Metadata = {
  title: { default: "Secret Recs", template: "%s | Secret Recs" },
  description:
    "Secret Santa, but for recommendations. Swap a movie, show, game or book with your group, then review what you got.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} ${mountains.variable}`}
      data-festive={env.NEXT_PUBLIC_FESTIVE}
      suppressHydrationWarning
    >
      <head>
        {env.NEXT_PUBLIC_FESTIVE === "on" && (
          <script dangerouslySetInnerHTML={{ __html: festiveScript }} />
        )}
      </head>

      <body className="flex min-h-dvh flex-col font-sans">
        <ClerkProvider
          signInUrl="/sign-in"
          signUpUrl="/sign-up"
          signInFallbackRedirectUrl="/"
          signUpFallbackRedirectUrl="/"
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

              {env.NEXT_PUBLIC_FESTIVE === "on" && <Snowfall />}

              <Toaster />
            </TooltipProvider>
          </ThemeProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
