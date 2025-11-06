"use client";

import Head from "next/head";

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string[];
  canonicalUrl?: string;
  ogImage?: string;
  ogType?: string;
  jsonLd?: object;
  noIndex?: boolean;
  locale?: string;
}

export default function DynamicSEO({
  title,
  description,
  keywords = [],
  canonicalUrl,
  ogImage = "/images/logo.png",
  ogType = "website",
  jsonLd,
  noIndex = false,
  locale = "id_ID",
}: SEOProps) {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL || "https://hostpro.vercel.app";

  // Default values untuk platform
  const defaultTitle = "HostPro - Platform #1 MC & EO Padang | UKKPK UNP";
  const defaultDescription =
    "🎤 Platform digital PERTAMA dari UNP untuk marketplace MC & Event Organizer profesional di Sumatera Barat. Talent terverifikasi, booking online, training berkualitas.";

  const fullTitle = title ? `${title} | HostPro` : defaultTitle;
  const fullDescription = description || defaultDescription;
  const fullCanonicalUrl = canonicalUrl || baseUrl;
  const fullOgImage = ogImage.startsWith("http")
    ? ogImage
    : `${baseUrl}${ogImage}`;

  // Base keywords yang selalu ada
  const baseKeywords = [
    "MC Padang",
    "Event Organizer Padang",
    "MC Sumatera Barat",
    "UKKPK UNP",
    "Public Speaking Padang",
  ];

  const allKeywords = [...baseKeywords, ...keywords];

  return (
    <>
      <Head>
        <title>{fullTitle}</title>
        <meta name="description" content={fullDescription} />
        <meta name="keywords" content={allKeywords.join(", ")} />
        <link rel="canonical" href={fullCanonicalUrl} />

        {/* Robots */}
        {noIndex ? (
          <meta name="robots" content="noindex, nofollow" />
        ) : (
          <meta
            name="robots"
            content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
          />
        )}

        {/* Open Graph */}
        <meta property="og:title" content={fullTitle} />
        <meta property="og:description" content={fullDescription} />
        <meta property="og:type" content={ogType} />
        <meta property="og:url" content={fullCanonicalUrl} />
        <meta property="og:image" content={fullOgImage} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={fullTitle} />
        <meta
          property="og:site_name"
          content="HostPro - Platform MC & EO Sumatera Barat"
        />
        <meta property="og:locale" content={locale} />

        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={fullTitle} />
        <meta name="twitter:description" content={fullDescription} />
        <meta name="twitter:image" content={fullOgImage} />
        <meta name="twitter:site" content="@hostpro_unp" />
        <meta name="twitter:creator" content="@ukkpk_unp" />

        {/* Additional Meta Tags */}
        <meta name="format-detection" content="telephone=no" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="theme-color" content="#2563eb" />

        {/* Geo Tags for Local SEO */}
        <meta name="geo.region" content="ID-SB" />
        <meta name="geo.placename" content="Padang, Sumatera Barat" />
        <meta name="geo.position" content="-0.9492;100.3543" />
        <meta name="ICBM" content="-0.9492, 100.3543" />

        {/* JSON-LD Structured Data */}
        {jsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
        )}
      </Head>
    </>
  );
}
