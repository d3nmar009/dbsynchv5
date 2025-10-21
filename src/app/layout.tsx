import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import Script from "next/script";
import MainNav from "@/components/MainNav";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider"
import { ModeToggle } from "@/components/mode-toggle"
import { Label } from "@/components/ui/label";
import { RefreshCcw } from "lucide-react";


const inter = Inter({ subsets: ['latin'] })



export const metadata: Metadata = {
  title: "DBSync",
  description: "",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={inter.className}
      >
         <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
          <header className="">
            <div className="mx-auto max-w-6xl px-4 py-3">
              <div className="flex items-center justify-between gap-4">
               <div className="flex items-center gap-2">
                 <RefreshCcw className="h-6 w-6 text-emerald-600" />
                 <Label className="text-2xl font-semibold">DBSync</Label>
               </div>
                <div className="flex w-full max-w-md items-center justify-end gap-2">
                  <div className="hidden md:block flex-1"><MainNav /></div>
                  <ModeToggle />
                </div>
              </div>
            </div>
          </header>
          <main>
            {children}
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
