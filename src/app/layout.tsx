import type { Metadata } from "next";
import "./globals.css";
import { NotificationToaster } from "@/components/notifications";

export const metadata: Metadata = {
  title: "SpecFlow AI",
  description: "A focused workspace for requirements and delivery.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        {children}
        <NotificationToaster />
      </body>
    </html>
  );
}
