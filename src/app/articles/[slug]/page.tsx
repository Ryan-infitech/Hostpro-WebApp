import { Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ArticleDetail from "@/components/sections/ArticleDetail";
import DynamicSEO from "@/components/seo/DynamicSEO";
import { API_BASE_URL } from "@/lib/api";
import type { ArticleRecord } from "@/lib/api/articles";

interface PageProps {
  params: {
    slug: string;
  };
}

const fetchArticleBySlug = async (
  slug: string
): Promise<ArticleRecord | null> => {
  try {
    const response = await fetch(`${API_BASE_URL}/articles/slug/${slug}`, {
      headers: {
        "Content-Type": "application/json",
      },
      next: { revalidate: 120 },
    });

    if (!response.ok) {
      return null;
    }

    const payload = await response.json();

    if (payload?.status !== "success" || !payload.data) {
      return null;
    }

    return payload.data as ArticleRecord;
  } catch (error) {
    console.error("Failed to fetch article by slug", error);
    return null;
  }
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const article = await fetchArticleBySlug(params.slug);

  if (!article) {
    return {
      title: "Article Not Found",
      description: "Artikel yang Anda cari tidak ditemukan.",
    };
  }

  const description =
    article.excerpt ||
    "Pelajari tips, trik, dan wawasan terbaru seputar dunia MC dan Event Organizer.";

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://hostpro.id";
  const normalizedBaseUrl = baseUrl.replace(/\/+$/, "");
  const canonicalUrl =
    article.canonicalUrl || `${normalizedBaseUrl}/articles/${article.slug}`;

  const imageUrl = article.thumbnail
    ? article.thumbnail.startsWith("http")
      ? article.thumbnail
      : `${normalizedBaseUrl}${article.thumbnail}`
    : `${normalizedBaseUrl}/images/og-image.png`;

  return {
    title: `${article.title} | UKKPK UNP`,
    description,
    authors: article.author?.name ? [{ name: article.author.name }] : undefined,
    openGraph: {
      title: article.title,
      description,
      url: canonicalUrl,
      images: [
        {
          url: imageUrl,
          width: 1080,
          height: 1080,
          alt: article.thumbnailAlt || article.title,
        },
      ],
      type: "article",
      publishedTime: article.publishedAt || undefined,
      modifiedTime: article.updatedAt,
      authors: article.author?.name ? [article.author.name] : undefined,
      tags: article.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description,
      images: [imageUrl],
    },
    alternates: {
      canonical: canonicalUrl,
    },
  };
}

export default async function ArticlePage({ params }: PageProps) {
  const article = await fetchArticleBySlug(params.slug);

  if (!article) {
    notFound();
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://hostpro.id";
  const normalizedBaseUrl = baseUrl.replace(/\/+$/, "");

  const description =
    article.metaDescription ||
    article.excerpt ||
    "Pelajari tips, trik, dan wawasan terbaru seputar dunia MC dan Event Organizer.";

  const keywords = article.metaKeywords?.length
    ? article.metaKeywords
    : article.tags.length
    ? article.tags
    : ["artikel", "ukkpk", "public speaking"];

  const canonicalUrl =
    article.canonicalUrl || `${normalizedBaseUrl}/articles/${article.slug}`;
  const ogImage = article.thumbnail
    ? article.thumbnail.startsWith("http")
      ? article.thumbnail
      : `${normalizedBaseUrl}${article.thumbnail}`
    : `${normalizedBaseUrl}/images/og-image.png`;

  return (
    <div className="min-h-screen">
      <DynamicSEO
        title={article.metaTitle || article.title}
        description={description}
        keywords={keywords}
        canonicalUrl={canonicalUrl}
        ogImage={ogImage}
        ogType="article"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: article.title,
          description,
          datePublished: article.publishedAt ?? undefined,
          dateModified: article.updatedAt ?? undefined,
          author: article.author?.name
            ? {
                "@type": "Person",
                name: article.author.name,
              }
            : undefined,
          image: ogImage,
          mainEntityOfPage: canonicalUrl,
        }}
      />
      <Header />
      <ArticleDetail slug={params.slug} initialArticle={article} />
      <Footer />
    </div>
  );
}
