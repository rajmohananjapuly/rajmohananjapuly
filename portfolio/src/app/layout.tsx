import type { Metadata } from "next";
import "./globals.css";
import { getSiteSettings } from "@/lib/data/public";
import { env, isSupabaseConfigured } from "@/lib/env";

export async function generateMetadata(): Promise<Metadata> {
  const s = isSupabaseConfigured() ? await getSiteSettings().catch(() => null) : null;
  const title = s?.default_meta_title || s?.site_title || "Rajmohan Anjapuly";
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: title, template: `%s · ${s?.site_title ?? "Rajmohan Anjapuly"}` },
    description: s?.default_meta_description ?? "Producer, head of post production, and builder of AI pipelines.",
    openGraph: { type: "website", siteName: s?.site_title ?? "Rajmohan Anjapuly" },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@500;600;700;800&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
