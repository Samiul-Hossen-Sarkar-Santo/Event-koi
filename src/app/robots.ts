import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/organizer", "/admin", "/api/", "/go/", "/login", "/signup", "/reset-password", "/verify-email"],
      },
    ],
    sitemap: `${appUrl}/sitemap.xml`,
  };
}
