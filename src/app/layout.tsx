import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Oops, Pip!",
  description: "Pip is learning math. Can you check Pip's answers?",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // P6: the browser bar matches the page.
  themeColor: "#fffbeb",   // --color-cream
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        {/* 480 px on phones. From 768 px the column is 600 px, and everything
            sized in rem scales with the root font size (globals.css). */}
        <div className="mx-auto flex w-full max-w-[480px] flex-1 flex-col md:max-w-[600px]">
          {children}
        </div>
      </body>
    </html>
  );
}

