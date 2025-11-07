"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Calendar, ArrowRight, BookOpen, Loader2 } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ArticleRecord, PaginationMeta, articleApi } from "@/lib/api/articles";

const FALLBACK_IMAGE = "/images/feature/10.jpg";
const ITEMS_PER_PAGE = 9;

const categories = [
  { label: "Semua", value: "All" },
  { label: "Public Speaking", value: "Public Speaking" },
  { label: "Event Management", value: "Event Management" },
  { label: "Tips & Tricks", value: "Tips & Tricks" },
  { label: "Career", value: "Career" },
];

type ArticleCard = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  image: string;
  author: string;
  publishedAt: string | null;
  publishedDate: string;
};

const formatPublishedDate = (iso?: string | null): string => {
  if (!iso) {
    return "Belum dipublikasikan";
  }

  try {
    return format(new Date(iso), "d MMMM yyyy", { locale: localeId });
  } catch (_error) {
    return "Tanggal tidak valid";
  }
};

const mapArticleRecord = (record: ArticleRecord): ArticleCard => ({
  id: record.id,
  slug: record.slug,
  title: record.title,
  excerpt: record.excerpt ?? "",
  category: record.category ?? "Umum",
  image: record.thumbnail ?? FALLBACK_IMAGE,
  author: record.author?.name ?? "Tim UKKPK",
  publishedAt: record.publishedAt,
  publishedDate: formatPublishedDate(record.publishedAt),
});

const buildPageNumbers = (
  pagination: PaginationMeta | null,
  fallbackPage: number
): (number | string)[] => {
  if (!pagination) {
    return [fallbackPage];
  }

  const total = pagination.totalPages;
  const current = pagination.currentPage;

  if (total <= 5) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const pages: (number | string)[] = [];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  pages.push(1);

  if (start > 2) {
    pages.push("left-ellipsis");
  }

  for (let page = start; page <= end; page += 1) {
    pages.push(page);
  }

  if (end < total - 1) {
    pages.push("right-ellipsis");
  }

  pages.push(total);

  return pages;
};

export default function ArticlesArchive() {
  const [articles, setArticles] = useState<ArticleCard[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    let isCancelled = false;

    const loadArticles = async () => {
      setIsLoading(true);
      try {
        const categoryParam =
          selectedCategory === "All" ? undefined : selectedCategory;
        const response = await articleApi.list({
          page: currentPage,
          limit: ITEMS_PER_PAGE,
          category: categoryParam,
          orderBy: "publishedAt",
          sortDirection: "desc",
        });

        if (isCancelled) return;

        setArticles(response.articles.map(mapArticleRecord));
        setPagination(response.pagination);
        setError(null);

        if (
          response.pagination?.currentPage &&
          response.pagination.currentPage !== currentPage
        ) {
          setCurrentPage(response.pagination.currentPage);
        }
      } catch (err) {
        if (isCancelled) return;

        const message =
          err instanceof Error ? err.message : "Gagal memuat artikel";
        setError(message);
        setArticles([]);
        setPagination(null);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    loadArticles();

    return () => {
      isCancelled = true;
    };
  }, [currentPage, selectedCategory]);

  const pageNumbers = useMemo(
    () => buildPageNumbers(pagination, currentPage),
    [pagination, currentPage]
  );

  const totalItems = pagination?.totalItems ?? articles.length;
  const itemsPerPage = pagination?.itemsPerPage ?? ITEMS_PER_PAGE;
  const startIndex =
    totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endIndex = pagination
    ? Math.min(currentPage * pagination.itemsPerPage, pagination.totalItems)
    : Math.min(currentPage * itemsPerPage, totalItems);

  const handlePageChange = (page: number) => {
    if (page === currentPage) return;
    if (pagination && (page < 1 || page > pagination.totalPages)) return;
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCategoryChange = (categoryValue: string) => {
    if (categoryValue === selectedCategory) return;
    setSelectedCategory(categoryValue);
    setCurrentPage(1);
  };

  const handleRetry = () => {
    toast({
      title: "Memuat ulang artikel",
      description: "Mencoba mengambil data terbaru.",
    });
    setCurrentPage(1);
  };

  return (
    <section className="py-20 bg-white" id="articles-archive">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <Badge
            className="mb-4 px-4 py-1 text-sm font-medium"
            style={{ backgroundColor: "#73b4f5" }}
          >
            Artikel &amp; Insight
          </Badge>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Jelajahi Wawasan Terbaru
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Temukan artikel pilihan kami tentang public speaking, event
            management, dan pengembangan karier.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 mb-12">
          {categories.map((category) => (
            <button
              key={category.value}
              onClick={() => handleCategoryChange(category.value)}
              className={`px-5 py-2 rounded-full border transition-all duration-200 text-sm font-medium ${
                selectedCategory === category.value
                  ? "border-transparent text-white shadow"
                  : "border-gray-200 text-gray-600 hover:border-gray-300 hover:text-gray-900"
              }`}
              style={
                selectedCategory === category.value
                  ? { backgroundColor: "#73b4f5" }
                  : { backgroundColor: "#f9fafb" }
              }
            >
              {category.label}
            </button>
          ))}
        </div>

        {error && !isLoading ? (
          <div className="text-center py-12">
            <p className="text-red-500 mb-4">{error}</p>
            <Button variant="outline" onClick={handleRetry}>
              Coba Lagi
            </Button>
          </div>
        ) : null}

        {isLoading && articles.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="rounded-2xl border border-gray-100 shadow-sm overflow-hidden animate-pulse"
              >
                <div className="aspect-video bg-gray-200" />
                <div className="p-6 space-y-4">
                  <div className="h-4 bg-gray-200 rounded w-1/3" />
                  <div className="h-6 bg-gray-200 rounded w-5/6" />
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-200 rounded" />
                    <div className="h-4 bg-gray-200 rounded w-3/4" />
                  </div>
                  <div className="h-4 bg-gray-200 rounded w-1/4" />
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {!isLoading && articles.length === 0 && !error ? (
          <div className="text-center py-16 bg-gray-50 rounded-3xl border border-dashed border-gray-200">
            <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              Belum ada artikel tersedia
            </h3>
            <p className="text-gray-500 max-w-md mx-auto">
              Kami akan segera menghadirkan artikel terbaru. Silakan periksa
              kembali beberapa saat lagi.
            </p>
          </div>
        ) : null}

        {articles.length > 0 ? (
          <>
            <div className="flex items-center justify-between text-sm text-gray-500 mb-6">
              <span>
                Menampilkan {startIndex}–{endIndex} dari {totalItems} artikel
              </span>
              {isLoading && (
                <span className="flex items-center gap-2 text-blue-500">
                  <Loader2 className="w-4 h-4 animate-spin" /> Memuat data
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {articles.map((article) => (
                <Card
                  key={article.id}
                  className="group h-full border border-gray-100 shadow-sm hover:shadow-lg transition-shadow duration-300 overflow-hidden"
                >
                  <Link
                    href={`/articles/${article.slug}`}
                    className="flex flex-col h-full"
                  >
                    <div className="relative aspect-video overflow-hidden">
                      <img
                        src={article.image}
                        alt={article.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    </div>
                    <CardContent className="flex-1 p-6 flex flex-col">
                      <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                        <Badge
                          variant="outline"
                          className="text-[11px] font-medium"
                          style={{ borderColor: "#d0def5" }}
                        >
                          {article.category}
                        </Badge>
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {article.publishedDate}
                        </div>
                      </div>
                      <h2 className="text-lg font-semibold text-gray-900 mb-3 group-hover:text-[#73b4f5] transition-colors duration-300 line-clamp-2">
                        {article.title}
                      </h2>
                      {article.excerpt ? (
                        <p className="text-sm text-gray-600 leading-relaxed line-clamp-3 mb-6">
                          {article.excerpt}
                        </p>
                      ) : (
                        <p className="text-sm text-gray-500 mb-6">
                          Tidak ada ringkasan untuk artikel ini.
                        </p>
                      )}
                      <div
                        className="mt-auto flex items-center justify-between text-sm font-medium"
                        style={{ color: "#73b4f5" }}
                      >
                        Baca selengkapnya
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
                      </div>
                    </CardContent>
                  </Link>
                </Card>
              ))}
            </div>

            {pagination && pagination.totalPages > 1 ? (
              <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4">
                <Button
                  variant="outline"
                  onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="w-full sm:w-auto"
                >
                  Sebelumnya
                </Button>

                <div className="flex items-center gap-2">
                  {pageNumbers.map((item) =>
                    typeof item === "number" ? (
                      <button
                        key={item}
                        onClick={() => handlePageChange(item)}
                        className={`w-10 h-10 rounded-full text-sm font-medium transition-colors ${
                          item === currentPage
                            ? "text-white shadow"
                            : "text-gray-600 hover:text-gray-900"
                        }`}
                        style={
                          item === currentPage
                            ? { backgroundColor: "#73b4f5" }
                            : { backgroundColor: "#f1f5f9" }
                        }
                      >
                        {item}
                      </button>
                    ) : (
                      <span key={item} className="px-2 text-gray-400">
                        …
                      </span>
                    )
                  )}
                </div>

                <Button
                  variant="outline"
                  onClick={() =>
                    handlePageChange(
                      pagination
                        ? Math.min(pagination.totalPages, currentPage + 1)
                        : currentPage + 1
                    )
                  }
                  disabled={
                    pagination ? currentPage === pagination.totalPages : true
                  }
                  className="w-full sm:w-auto"
                >
                  Selanjutnya
                </Button>
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </section>
  );
}
