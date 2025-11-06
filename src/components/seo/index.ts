// Export all SEO components for easy importing
export { default as DynamicSEO } from "./DynamicSEO";
export {
  generateLocalBusinessSchema,
  generateEducationalOrganizationSchema,
  generateServiceSchema,
  generatePersonSchema,
} from "./StructuredData";

// Additional SEO utilities
export const SEOUtils = {
  // Generate breadcrumb schema
  generateBreadcrumbSchema: (items: Array<{ name: string; url: string }>) => ({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  }),

  // Generate FAQ schema
  generateFAQSchema: (faqs: Array<{ question: string; answer: string }>) => ({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  }),

  // Generate article schema
  generateArticleSchema: (article: {
    title: string;
    description: string;
    author: string;
    publishedDate: string;
    modifiedDate?: string;
    image?: string;
    url: string;
  }) => ({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.description,
    author: {
      "@type": "Person",
      name: article.author,
    },
    datePublished: article.publishedDate,
    dateModified: article.modifiedDate || article.publishedDate,
    image: article.image,
    url: article.url,
    publisher: {
      "@type": "Organization",
      name: "HostPro - UKKPK UNP",
      logo: "https://hostpro.vercel.app/images/logo.png",
    },
  }),

  // Generate event schema
  generateEventSchema: (event: {
    name: string;
    description: string;
    startDate: string;
    endDate?: string;
    location: string;
    organizer: string;
    url?: string;
  }) => ({
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.name,
    description: event.description,
    startDate: event.startDate,
    endDate: event.endDate,
    location: {
      "@type": "Place",
      name: event.location,
      address: {
        "@type": "PostalAddress",
        addressLocality: "Padang",
        addressRegion: "Sumatera Barat",
        addressCountry: "ID",
      },
    },
    organizer: {
      "@type": "Organization",
      name: event.organizer,
    },
    url: event.url,
  }),

  // Common keywords for the platform
  getCommonKeywords: () => [
    "MC Padang",
    "Event Organizer Padang",
    "MC Sumatera Barat",
    "UKKPK UNP",
    "Public Speaking Padang",
    "Platform MC EO",
    "HostPro",
  ],

  // Format price for schema
  formatPrice: (price: number) => price.toString(),

  // Generate canonical URL
  getCanonicalUrl: (path: string) => {
    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL || "https://hostpro.vercel.app";
    return `${baseUrl}${path}`;
  },
};
