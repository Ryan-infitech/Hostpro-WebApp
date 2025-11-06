import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import HeroSection from "@/components/sections/HeroSection";
import ArticlesSection from "@/components/sections/ArticlesSection";
import AboutSection from "@/components/sections/AboutSection";
import TeamSection from "@/components/sections/TeamSection";
import DynamicSEO from "@/components/seo/DynamicSEO";
import {
  generateLocalBusinessSchema,
  generateEducationalOrganizationSchema,
} from "@/components/seo/StructuredData";

export default function Home() {
  // Combined schema for homepage
  const homepageSchema = {
    "@context": "https://schema.org",
    "@graph": [
      generateLocalBusinessSchema(),
      generateEducationalOrganizationSchema(),
      {
        "@type": "WebSite",
        "@id": "https://hostpro.id/#website",
        url: "https://hostpro.id",
        name: "HostPro - Platform MC & EO #1 Sumatera Barat",
        description:
          "Platform digital pertama dari UNP untuk marketplace MC, Event Organizer, dan public speaking training profesional",
        potentialAction: [
          {
            "@type": "SearchAction",
            target: {
              "@type": "EntryPoint",
              urlTemplate:
                "https://hostpro.id/booking?search={search_term_string}",
            },
            "query-input": "required name=search_term_string",
          },
        ],
        inLanguage: "id-ID",
        copyrightYear: new Date().getFullYear(),
        creator: {
          "@type": "Organization",
          name: "UKKPK UNP",
        },
      },
      {
        "@type": "Organization",
        "@id": "https://hostpro.id/#organization",
        name: "HostPro - UKKPK UNP",
        url: "https://hostpro.id",
        logo: "https://hostpro.id/images/og-image.png",
        image: "https://hostpro.id/images/og-image.png",
        foundingDate: "2025",
        founders: [
          {
            "@type": "Organization",
            name: "Unit Kegiatan Khusus Pengembangan Kepribadian UNP",
          },
        ],
        knowsAbout: [
          "Master of Ceremony",
          "Event Organization",
          "Public Speaking",
          "Communication Training",
          "Event Management",
          "Professional Hosting",
        ],
        areaServed: [
          {
            "@type": "Place",
            name: "Padang, Sumatera Barat",
          },
          {
            "@type": "Place",
            name: "Indonesia",
          },
        ],
      },
    ],
  };

  return (
    <>
      <DynamicSEO
        title="Platform #1 MC & EO Profesional dari UNP"
        description="🎤 Platform digital PERTAMA & TERPOPULER dari UNP untuk marketplace MC, Event Organizer profesional di Padang. Talent terverifikasi, booking mudah, training berkualitas. Prototype platform yang akan menjadi rujukan industri entertainment Sumbar."
        keywords={[
          "platform mc eo terbaik padang",
          "marketplace mc sumatera barat",
          "jasa mc profesional padang",
          "event organizer padang terpercaya",
          "mc wedding padang murah",
          "public speaking training unp",
          "mc corporate padang berkualitas",
          "eo acara padang profesional",
          "booking mc online padang",
          "talent mc terbaik sumbar",
        ]}
        ogType="website"
        jsonLd={homepageSchema}
      />

      <div className="relative w-full overflow-hidden">
        <Header />
        <main className="w-full">
          <HeroSection />
          <AboutSection />
          <TeamSection />
          <ArticlesSection />
        </main>
        <Footer />
      </div>
    </>
  );
}
