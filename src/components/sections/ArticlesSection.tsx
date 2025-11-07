"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Clock,
  Calendar,
  ArrowRight,
  TrendingUp,
  BookOpen,
  Lightbulb,
  Users,
  Loader2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ArticleRecord, PaginationMeta, articleApi } from "@/lib/api/articles";
import { format, formatDistanceToNow } from "date-fns";
import { id as localeId } from "date-fns/locale";

const categories = [
  { name: "All", icon: BookOpen, color: "text-white", bgColor: "#73b4f5" },
  {
    name: "Public Speaking",
    icon: Lightbulb,
    color: "bg-green-100 text-green-700",
  },
  {
    name: "Event Management",
    icon: Users,
    color: "bg-purple-100 text-purple-700",
  },
  {
    name: "Tips & Tricks",
    icon: TrendingUp,
    color: "bg-orange-100 text-orange-700",
  },
];

interface ArticlesSectionProps {
  isHomePage?: boolean;
  showCategories?: boolean;
}

type ArticleCard = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  image: string;
  author: string;
  featured: boolean;
  tags: string[];
  publishedAt: string | null;
  publishedDate: string;
  publishedRelative: string | null;
};

const FALLBACK_IMAGE = "/images/feature/10.jpg";

const FeaturedSkeleton = () => (
  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
    <div className="lg:col-span-2">
      <div className="overflow-hidden rounded-3xl shadow-xl border-0 bg-white animate-pulse">
        <div className="aspect-video bg-slate-200" />
        <div className="p-8 space-y-4">
          <div className="flex items-center space-x-4">
            <div className="h-6 w-24 bg-slate-200 rounded-full" />
            <div className="h-4 w-32 bg-slate-200 rounded-full" />
            <div className="h-4 w-20 bg-slate-200 rounded-full" />
          </div>
          <div className="h-10 w-3/4 bg-slate-200 rounded-md" />
          <div className="space-y-2">
            <div className="h-4 bg-slate-200 rounded-md w-full" />
            <div className="h-4 bg-slate-200 rounded-md w-5/6" />
            <div className="h-4 bg-slate-200 rounded-md w-2/3" />
          </div>
          <div className="h-4 w-40 bg-slate-200 rounded-md" />
        </div>
      </div>
    </div>
    <div className="space-y-6">
      {[0, 1].map((index) => (
        <div
          key={index}
          className="flex overflow-hidden rounded-2xl shadow-lg border-0 bg-white animate-pulse"
        >
          <div className="w-1/3 aspect-square bg-slate-200" />
          <div className="flex-1 p-4 space-y-3">
            <div className="h-4 w-24 bg-slate-200 rounded-full" />
            <div className="h-6 w-5/6 bg-slate-200 rounded-md" />
            <div className="h-4 w-20 bg-slate-200 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

const RegularSkeleton = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
    {[0, 1, 2].map((index) => (
      <div
        key={index}
        className="overflow-hidden rounded-3xl shadow-lg border-0 bg-white animate-pulse"
      >
        <div className="aspect-video bg-slate-200" />
        <div className="p-6 space-y-3">
          <div className="flex items-center space-x-3">
            <div className="h-4 w-24 bg-slate-200 rounded-full" />
            <div className="h-4 w-28 bg-slate-200 rounded-full" />
            <div className="h-4 w-16 bg-slate-200 rounded-full" />
          </div>
          <div className="h-6 w-11/12 bg-slate-200 rounded-md" />
          <div className="space-y-2">
            <div className="h-4 bg-slate-200 rounded-md w-full" />
            <div className="h-4 bg-slate-200 rounded-md w-5/6" />
          </div>
          <div className="h-4 w-24 bg-slate-200 rounded-full" />
        </div>
      </div>
    ))}
  </div>
);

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

const formatPublishedRelative = (iso?: string | null): string | null => {
  if (!iso) {
    return null;
  }

  try {
    return formatDistanceToNow(new Date(iso), {
      addSuffix: true,
      locale: localeId,
    });
  } catch (_error) {
    return null;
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
  featured: record.isFeatured,
  tags: record.tags ?? [],
  publishedAt: record.publishedAt,
  publishedDate: formatPublishedDate(record.publishedAt),
  publishedRelative: formatPublishedRelative(record.publishedAt),
});

export default function ArticlesSection({
  isHomePage = true,
  showCategories = true,
}: ArticlesSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [isVisible, setIsVisible] = useState(false);
  const [articles, setArticles] = useState<ArticleCard[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const limitPerPage = isHomePage ? 6 : 18;

  const fetchArticles = useCallback(
    async (page: number = 1, { append = false } = {}) => {
      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }

      try {
        const categoryParam =
          selectedCategory === "All" ? undefined : selectedCategory;

        const data = await articleApi.list({
          page,
          limit: limitPerPage,
          category: categoryParam,
          orderBy: "publishedAt",
          sortDirection: "desc",
        });

        const mapped = data.articles.map(mapArticleRecord);

        setArticles((prev) => (append ? [...prev, ...mapped] : mapped));
        setPagination(data.pagination);
        setError(null);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Gagal memuat artikel";
        setError(message);
        if (!append) {
          setArticles([]);
          setPagination(null);
        }
      } finally {
        if (append) {
          setIsLoadingMore(false);
        } else {
          setIsLoading(false);
        }
      }
    },
    [selectedCategory, limitPerPage]
  );

  useEffect(() => {
    fetchArticles(1, { append: false });
  }, [fetchArticles, isHomePage]);

  const handleLoadMore = async () => {
    if (isHomePage || isLoadingMore) {
      return;
    }

    const totalItems = pagination?.totalItems ?? articles.length;
    if (articles.length >= totalItems) {
      return;
    }

    const currentPage =
      pagination?.currentPage ?? Math.ceil(articles.length / limitPerPage);
    const nextPage = currentPage + 1;

    await fetchArticles(nextPage, { append: true });
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    const section = document.getElementById("articles-section");
    if (section) observer.observe(section);

    return () => observer.disconnect();
  }, []);

  const displayedArticles = articles;
  const featuredArticles = displayedArticles.filter(
    (article) => article.featured
  );
  const regularArticles = displayedArticles.filter(
    (article) => !article.featured
  );
  const totalAvailable = pagination?.totalItems ?? displayedArticles.length;
  const hasMoreFromMeta =
    pagination?.currentPage !== undefined &&
    pagination?.totalPages !== undefined &&
    pagination.currentPage < pagination.totalPages;
  const hasMoreArticles =
    !isHomePage &&
    (hasMoreFromMeta || displayedArticles.length < totalAvailable);
  const hasLoadedAll =
    !isHomePage && !hasMoreArticles && displayedArticles.length > 0;
  const displayedCount = Math.min(displayedArticles.length, totalAvailable);

  return (
    <section
      id="articles-section"
      className="py-24 bg-gradient-to-br from-gray-50 to-blue-50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div
          className={`text-center mb-16 transform transition-all duration-1000 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"
          }`}
        >
          <Badge
            variant="secondary"
            className="mb-4 text-white hover:opacity-90 transition-colors duration-300"
            style={{ backgroundColor: "#73b4f5" }}
          >
            <BookOpen className="w-3 h-3 mr-1" />
            Knowledge Hub
          </Badge>
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Artikel & Insights
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Pelajari tips, trik, dan wawasan terbaru seputar dunia MC, Event
            Organizer, dan Public Speaking dari para ahli berpengalaman.
          </p>
        </div>

        {/* Category Filter - Only show if showCategories is true */}
        {showCategories && (
          <div
            className={`flex flex-wrap justify-center gap-3 mb-12 transform transition-all duration-1000 delay-200 ${
              isVisible
                ? "translate-y-0 opacity-100"
                : "translate-y-10 opacity-0"
            }`}
          >
            {categories.map((category) => {
              const IconComponent = category.icon;
              return (
                <button
                  key={category.name}
                  onClick={() => setSelectedCategory(category.name)}
                  className={`flex items-center space-x-2 px-6 py-3 rounded-full transition-all duration-300 ${
                    selectedCategory === category.name
                      ? category.name === "All"
                        ? "text-white shadow-lg transform scale-105"
                        : `${category.color} shadow-lg transform scale-105`
                      : "bg-white text-gray-600 hover:bg-gray-50 shadow-md hover:shadow-lg"
                  }`}
                  style={
                    selectedCategory === category.name &&
                    category.name === "All"
                      ? { backgroundColor: category.bgColor }
                      : {}
                  }
                >
                  <IconComponent className="w-4 h-4" />
                  <span className="font-medium">{category.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Loading State */}
        {isLoading && displayedArticles.length === 0 && (
          <>
            <FeaturedSkeleton />
            <RegularSkeleton />
          </>
        )}

        {/* Error State */}
        {error && displayedArticles.length === 0 && !isLoading && (
          <div className="text-center py-12">
            <p className="text-red-600 mb-4">{error}</p>
            <Button
              variant="outline"
              onClick={() => {
                toast({
                  title: "Gagal memuat artikel",
                  description: "Silakan coba lagi.",
                  variant: "destructive",
                });
                fetchArticles(1, { append: false });
              }}
            >
              Coba Lagi
            </Button>
          </div>
        )}

        {displayedArticles.length > 0 && (
          <>
            {/* Featured Articles Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
              <div
                className={`lg:col-span-2 transform transition-all duration-1000 delay-300 ${
                  isVisible
                    ? "translate-x-0 opacity-100"
                    : "translate-x-10 opacity-0"
                }`}
              >
                {featuredArticles[0] && (
                  <Link href={`/articles/${featuredArticles[0].slug}`}>
                    <Card className="group overflow-hidden border-0 shadow-xl hover:shadow-2xl transition-all duration-500 transform hover:scale-105">
                      <div className="relative aspect-video overflow-hidden">
                        <img
                          src={featuredArticles[0].image}
                          alt={featuredArticles[0].title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                        <Badge className="absolute top-4 left-4 gradient-primary text-white border-0">
                          Featured
                        </Badge>
                      </div>
                      <CardContent className="p-8">
                        <div className="flex items-center space-x-4 mb-4">
                          <Badge
                            variant="outline"
                            className="text-blue-600 border-blue-200"
                          >
                            {featuredArticles[0].category}
                          </Badge>
                          <div className="flex items-center text-gray-500 text-sm">
                            <Calendar className="w-4 h-4 mr-1" />
                            {featuredArticles[0].publishedDate}
                          </div>
                          {featuredArticles[0].publishedRelative && (
                            <div className="flex items-center text-gray-400 text-xs">
                              <Clock className="w-4 h-4 mr-1" />
                              {featuredArticles[0].publishedRelative}
                            </div>
                          )}
                        </div>
                        <h3 className="text-2xl font-bold text-gray-900 mb-3 group-hover:text-blue-600 transition-colors duration-300">
                          {featuredArticles[0].title}
                        </h3>
                        <p className="text-gray-600 mb-6 leading-relaxed">
                          {featuredArticles[0].excerpt}
                        </p>
                        <div className="flex items-center justify-between">
                          <div className="text-sm text-gray-500">
                            By {featuredArticles[0].author}
                          </div>
                          <Button
                            variant="ghost"
                            className="group/btn text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                          >
                            Baca Selengkapnya
                            <ArrowRight className="w-4 h-4 ml-2 group-hover/btn:translate-x-1 transition-transform duration-300" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                )}
              </div>

              <div
                className={`space-y-6 transform transition-all duration-1000 delay-500 ${
                  isVisible
                    ? "translate-x-0 opacity-100"
                    : "translate-x-10 opacity-0"
                }`}
              >
                {featuredArticles.slice(1, 3).map((article) => (
                  <Link key={article.id} href={`/articles/${article.slug}`}>
                    <Card className="group overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
                      <div className="flex">
                        <div className="relative w-1/3 aspect-square overflow-hidden">
                          <img
                            src={article.image}
                            alt={article.title}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          />
                        </div>
                        <CardContent className="flex-1 p-4">
                          <Badge
                            variant="outline"
                            className="text-xs text-blue-600 border-blue-200 mb-2"
                          >
                            {article.category}
                          </Badge>
                          <h4 className="font-semibold text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors duration-300">
                            {article.title}
                          </h4>
                          <div className="flex items-center text-gray-500 text-xs">
                            <Calendar className="w-3 h-3 mr-1" />
                            {article.publishedDate}
                          </div>
                          {article.publishedRelative && (
                            <div className="flex items-center text-gray-400 text-[10px] mt-1">
                              <Clock className="w-3 h-3 mr-1" />
                              {article.publishedRelative}
                            </div>
                          )}
                        </CardContent>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>

            {/* Regular Articles Grid */}
            <div
              className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12 transform transition-all duration-1000 delay-700 ${
                isVisible
                  ? "translate-y-0 opacity-100"
                  : "translate-y-10 opacity-0"
              }`}
            >
              {regularArticles.map((article, index) => (
                <Link key={article.id} href={`/articles/${article.slug}`}>
                  <Card
                    className="group overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <div className="relative aspect-video overflow-hidden">
                      <img
                        src={article.image}
                        alt={article.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    </div>
                    <CardContent className="p-6">
                      <div className="flex items-center space-x-3 mb-3">
                        <Badge
                          variant="outline"
                          className="text-xs text-blue-600 border-blue-200"
                        >
                          {article.category}
                        </Badge>
                        <div className="flex items-center text-gray-500 text-sm">
                          <Calendar className="w-3 h-3 mr-1" />
                          {article.publishedDate}
                        </div>
                        {article.publishedRelative && (
                          <div className="flex items-center text-gray-400 text-xs">
                            <Clock className="w-3 h-3 mr-1" />
                            {article.publishedRelative}
                          </div>
                        )}
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-3 line-clamp-2 group-hover:text-blue-600 transition-colors duration-300">
                        {article.title}
                      </h3>
                      <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                        {article.excerpt}
                      </p>
                      <div className="flex items-center justify-between">
                        <div className="text-xs text-gray-500">
                          By {article.author}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="group/btn text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                        >
                          Read More
                          <ArrowRight className="w-3 h-3 ml-1 group-hover/btn:translate-x-1 transition-transform duration-300" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </>
        )}

        {/* Footer CTA / Load More */}
        {isHomePage ? (
          <div
            className={`text-center transform transition-all duration-1000 delay-900 ${
              isVisible
                ? "translate-y-0 opacity-100"
                : "translate-y-10 opacity-0"
            }`}
          >
            <Button
              asChild
              size="lg"
              className="text-white hover:opacity-90 transition-all duration-300 transform hover:scale-105"
              style={{ backgroundColor: "#73b4f5" }}
            >
              <Link href="/articles" className="flex items-center">
                <BookOpen className="w-5 h-5 mr-2" />
                Lihat Semua Artikel
                <ArrowRight className="w-5 h-5 ml-2" />
              </Link>
            </Button>
          </div>
        ) : (
          <>
            {hasMoreArticles && (
              <div
                className={`text-center transform transition-all duration-1000 delay-900 ${
                  isVisible
                    ? "translate-y-0 opacity-100"
                    : "translate-y-10 opacity-0"
                }`}
              >
                <Button
                  onClick={handleLoadMore}
                  disabled={isLoadingMore}
                  size="lg"
                  className="text-white transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90"
                  style={{ backgroundColor: "#73b4f5" }}
                >
                  {isLoadingMore ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Memuat...
                    </>
                  ) : (
                    <>
                      Muat Lebih Banyak
                      <ArrowRight className="w-5 h-5 ml-2" />
                    </>
                  )}
                </Button>
                <p className="text-sm text-gray-500 mt-3">
                  Menampilkan {displayedCount} dari {totalAvailable} artikel
                </p>
              </div>
            )}

            {hasLoadedAll && (
              <div
                className={`text-center transform transition-all duration-1000 delay-900 ${
                  isVisible
                    ? "translate-y-0 opacity-100"
                    : "translate-y-10 opacity-0"
                }`}
              >
                <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                  <BookOpen className="w-8 h-8 text-green-600 mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-green-800 mb-2">
                    Semua Artikel Telah Dimuat
                  </h3>
                  <p className="text-green-600">
                    Anda telah melihat semua {displayedCount} artikel yang
                    tersedia
                    {selectedCategory !== "All" &&
                      ` dalam kategori "${selectedCategory}"`}
                    .
                  </p>
                </div>
              </div>
            )}
          </>
        )}

        {error && displayedArticles.length > 0 && (
          <div className="text-center mt-8">
            <p className="text-sm text-red-600 mb-4">{error}</p>
            <Button
              variant="outline"
              onClick={() => {
                toast({
                  title: "Terjadi kesalahan",
                  description: "Tidak dapat memuat artikel terbaru.",
                  variant: "destructive",
                });
                fetchArticles(1, { append: false });
              }}
            >
              Muat Ulang
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
