import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/e/"], disallow: ["/dashboard", "/events", "/contacts", "/settings", "/team", "/integrations", "/tutorial", "/tickets/", "/invite/", "/auth/", "/onboarding", "/reset-password"] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
