import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://hostpro.id";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/account/",
          "/api/",
          "/_next/",
          "/admin/",
          "/_vercel/",
          "/private/",
          "*.json$",
          "*?*utm_*",
          "*?*fbclid*",
          "*?*gclid*",
        ],
      },
      {
        userAgent: "Googlebot",
        allow: [
          "/",
          "/booking",
          "/online-class",
          "/contact",
          "/booking/mc/",
          "/booking/portfolio/",
        ],
        disallow: ["/account/", "/api/", "/_next/", "/admin/"],
      },
      {
        userAgent: "Bingbot",
        allow: ["/", "/booking", "/online-class", "/contact"],
        disallow: ["/account/", "/api/", "/_next/", "/admin/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
