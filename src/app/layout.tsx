import type { Metadata } from "next";

import { Nav } from "@/components/nav";
import { getCurrentUser } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mortgage CRM",
  description:
    "Pipeline, clients, loan steps, and document tracking for a mortgage brokerage.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();

  return (
    <html lang="en">
      <body className="min-h-full antialiased">
        <Nav user={user ? { name: user.name, email: user.email } : null} />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">{children}</main>
      </body>
    </html>
  );
}
