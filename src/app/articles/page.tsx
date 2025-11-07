import { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ArticlesArchive from "@/components/sections/ArticlesArchive";
import DynamicSEO from "@/components/seo/DynamicSEO";

export const metadata: Metadata = {
  title: "Artikel & Insights | UKKPK UNP",
  description:
    "Pelajari tips, trik, dan wawasan terbaru seputar dunia MC, Event Organizer, dan Public Speaking dari para ahli berpengalaman.",
  openGraph: {
    title: "Artikel & Insights | UKKPK UNP",
    description:
      "Pelajari tips, trik, dan wawasan terbaru seputar dunia MC, Event Organizer, dan Public Speaking dari para ahli berpengalaman.",
    type: "website",
  },
};

export default function ArticlesPage() {
  return (
    <div className="min-h-screen">
      <DynamicSEO
        title="Artikel & Insights | UKKPK UNP"
        description="Pelajari tips, trik, dan wawasan terbaru seputar dunia MC, Event Organizer, dan Public Speaking dari para ahli berpengalaman."
        keywords={[
          "artikel mc",
          "artikel event organizer",
          "public speaking tips",
          "ukkpk unp",
          "insight mc",
        ]}
        ogType="website"
        canonicalUrl={`${
          process.env.NEXT_PUBLIC_APP_URL || "https://hostpro.vercel.app"
        }/articles`}
      />
      <Header />
      <ArticlesArchive />
      <Footer />
    </div>
  );
}
