import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Oops, Pip!",
  description: "Pip is learning math. Can you check Pip's answers?",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <div className="mx-auto flex w-full max-w-[480px] flex-1 flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}

