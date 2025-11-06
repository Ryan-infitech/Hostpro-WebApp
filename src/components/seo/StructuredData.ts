interface LocalBusinessSchemaProps {
  name?: string;
  description?: string;
  address?: {
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
  };
  telephone?: string;
  url?: string;
  image?: string;
  openingHours?: string[];
  priceRange?: string;
  services?: string[];
}

export function generateLocalBusinessSchema({
  name = "HostPro - Platform MC & EO UKKPK UNP",
  description = "Platform digital pertama dari UNP untuk jasa Master of Ceremony (MC), Event Organizer (EO), dan pelatihan public speaking profesional di Padang, Sumatera Barat.",
  address = {
    streetAddress: "Jl. Prof. Dr. Hamka, Air Tawar Barat",
    addressLocality: "Padang",
    addressRegion: "Sumatera Barat",
    postalCode: "25131",
    addressCountry: "ID",
  },
  telephone = "+62-751-7051000",
  url = "https://hostpro.vercel.app",
  image = "https://hostpro.vercel.app/images/logo.png",
  openingHours = ["Mo-Fr 08:00-17:00", "Sa 08:00-12:00"],
  priceRange = "Rp 500,000 - Rp 2,000,000",
  services = [
    "Master of Ceremony",
    "Event Organizer",
    "Public Speaking Training",
    "Wedding MC",
    "Corporate Event MC",
    "Conference Hosting",
  ],
}: LocalBusinessSchemaProps = {}) {
  return {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "EducationalOrganization"],
    name,
    description,
    url,
    image,
    telephone,
    address: {
      "@type": "PostalAddress",
      ...address,
    },
    openingHoursSpecification: openingHours.map((hours) => {
      const [days, time] = hours.split(" ");
      const [open, close] = time.split("-");
      return {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: days
          .replace("Mo", "Monday")
          .replace("Tu", "Tuesday")
          .replace("We", "Wednesday")
          .replace("Th", "Thursday")
          .replace("Fr", "Friday")
          .replace("Sa", "Saturday")
          .replace("Su", "Sunday"),
        opens: open,
        closes: close,
      };
    }),
    priceRange,
    serviceType: services,
    areaServed: [
      {
        "@type": "Place",
        name: "Padang",
      },
      {
        "@type": "Place",
        name: "Sumatera Barat",
      },
      {
        "@type": "Place",
        name: "Indonesia",
      },
    ],
    founder: {
      "@type": "Organization",
      name: "UKKPK UNP",
      description:
        "Unit Kegiatan Khusus Pengembangan Kepribadian Universitas Negeri Padang",
    },
    parentOrganization: {
      "@type": "EducationalOrganization",
      name: "Universitas Negeri Padang",
      alternateName: "UNP",
      url: "https://unp.ac.id",
    },
    sameAs: [
      "https://instagram.com/hostpro_unp",
      "https://facebook.com/hostpro.unp",
      "https://twitter.com/hostpro_unp",
      "https://linkedin.com/company/hostpro-unp",
    ],
    contactPoint: {
      "@type": "ContactPoint",
      telephone,
      contactType: "customer service",
      availableLanguage: ["Indonesian", "English"],
      areaServed: "ID",
    },
  };
}

export function generateEducationalOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: "HostPro Academy - UKKPK UNP",
    description:
      "Lembaga pelatihan public speaking, MC, dan event organizer pertama dari Universitas Negeri Padang yang menyediakan kursus profesional dan sertifikasi industri.",
    url: "https://hostpro.vercel.app/online-class",
    logo: "https://hostpro.vercel.app/images/logo.png",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Jl. Prof. Dr. Hamka, Air Tawar Barat",
      addressLocality: "Padang",
      addressRegion: "Sumatera Barat",
      postalCode: "25131",
      addressCountry: "ID",
    },
    parentOrganization: {
      "@type": "EducationalOrganization",
      name: "Universitas Negeri Padang",
      url: "https://unp.ac.id",
    },
    hasCredential: [
      {
        "@type": "EducationalOccupationalCredential",
        name: "Certified Professional MC",
        description: "Sertifikat resmi untuk Master of Ceremony profesional",
      },
      {
        "@type": "EducationalOccupationalCredential",
        name: "Event Organizer Certification",
        description: "Sertifikat profesional event organizer",
      },
    ],
    educationalProgram: [
      {
        "@type": "Course",
        name: "Public Speaking Fundamentals",
        description: "Kursus dasar berbicara di depan umum untuk pemula",
        provider: {
          "@type": "EducationalOrganization",
          name: "HostPro Academy",
        },
      },
      {
        "@type": "Course",
        name: "Professional Speaker Mastery",
        description:
          "Program intensif untuk menjadi speaker dan MC profesional",
        provider: {
          "@type": "EducationalOrganization",
          name: "HostPro Academy",
        },
      },
    ],
    areaServed: {
      "@type": "Place",
      name: "Indonesia",
    },
  };
}

export function generateServiceSchema(
  serviceName: string,
  serviceDescription: string,
  price?: string
) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: serviceName,
    description: serviceDescription,
    provider: {
      "@type": "LocalBusiness",
      name: "HostPro - UKKPK UNP",
      url: "https://hostpro.vercel.app",
    },
    areaServed: [
      {
        "@type": "Place",
        name: "Padang",
      },
      {
        "@type": "Place",
        name: "Sumatera Barat",
      },
    ],
    ...(price && {
      offers: {
        "@type": "Offer",
        price: price,
        priceCurrency: "IDR",
        availability: "https://schema.org/InStock",
      },
    }),
  };
}

export function generatePersonSchema(person: {
  name: string;
  jobTitle: string;
  description: string;
  image?: string;
  email?: string;
  telephone?: string;
  skills?: string[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: person.name,
    jobTitle: person.jobTitle,
    description: person.description,
    image: person.image,
    email: person.email,
    telephone: person.telephone,
    knowsAbout: person.skills,
    worksFor: {
      "@type": "Organization",
      name: "HostPro - UKKPK UNP",
      url: "https://hostpro.vercel.app",
    },
    alumniOf: {
      "@type": "EducationalOrganization",
      name: "Universitas Negeri Padang",
    },
  };
}
