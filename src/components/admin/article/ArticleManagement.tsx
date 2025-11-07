"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  FileText,
  Plus,
  Edit,
  Trash2,
  Eye,
  Search,
  RefreshCcw,
  Loader2,
  Image as ImageIcon,
} from "lucide-react";
import ArticleModal, { ArticleModalSubmitResult } from "./ArticleModal";
import DeleteArticleDialog from "./DeleteArticleDialog";
import { useToast } from "@/hooks/use-toast";
import {
  adminArticleApi,
  type AdminArticleRecord,
  type AdminArticleQuery,
  type AdminArticleStatus,
} from "@/lib/api/admin/articles";
import type { PaginationMeta } from "@/lib/api/articles";
import { Skeleton } from "@/components/ui/skeleton";

const PAGE_SIZE = 12;

const DEFAULT_CATEGORY_VALUES = [
  "Public Speaking",
  "Perencanaan Acara",
  "Pemasaran",
  "Teknologi",
  "Bisnis",
  "Tips & Trik",
];

const STATUS_FILTERS: Array<{
  label: string;
  value: AdminArticleStatus | undefined;
}> = [
  { label: "Semua", value: undefined },
  { label: "Draft", value: "DRAFT" },
  { label: "Terjadwal", value: "SCHEDULED" },
  { label: "Terbit", value: "PUBLISHED" },
  { label: "Diarsipkan", value: "ARCHIVED" },
];

const STATUS_LABELS: Record<
  AdminArticleStatus,
  { label: string; tone: "green" | "orange" | "gray" | "blue" }
> = {
  DRAFT: { label: "Draft", tone: "gray" },
  SCHEDULED: { label: "Terjadwal", tone: "orange" },
  PUBLISHED: { label: "Terbit", tone: "green" },
  ARCHIVED: { label: "Diarsipkan", tone: "blue" },
};

const toneClasses: Record<"green" | "orange" | "gray" | "blue", string> = {
  green: "bg-green-100 text-green-800",
  orange: "bg-amber-100 text-amber-800",
  gray: "bg-slate-200 text-slate-700",
  blue: "bg-sky-100 text-sky-800",
};

const parseValidationErrors = (message: string): string | null => {
  try {
    const parsed = JSON.parse(message);
    if (Array.isArray(parsed)) {
      const collected = parsed
        .map((item) => {
          if (item && typeof item === "object") {
            if (typeof (item as { message?: unknown }).message === "string") {
              return (item as { message: string }).message;
            }
            if (Array.isArray((item as { errors?: unknown }).errors)) {
              return (item as { errors: unknown[] }).errors
                .map((error) =>
                  typeof (error as { message?: unknown })?.message === "string"
                    ? (error as { message: string }).message
                    : undefined
                )
                .filter(Boolean)
                .join("\n");
            }
          }
          return undefined;
        })
        .filter(Boolean);

      if (collected.length > 0) {
        return collected.join("\n");
      }
    }
  } catch (error) {
    return null;
  }

  return null;
};

const formatDate = (value?: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const ArticleListSkeleton = () => (
  <div className="grid grid-cols-1 gap-6">
    {Array.from({ length: 3 }).map((_, index) => (
      <Card key={index} className="overflow-hidden">
        <div className="md:flex">
          <Skeleton className="h-48 w-full md:h-auto md:w-48" />
          <div className="flex-1 space-y-4 p-6">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <div className="flex gap-4">
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-8 w-20" />
            </div>
          </div>
        </div>
      </Card>
    ))}
  </div>
);

const renderStatusBadge = (status: AdminArticleStatus) => {
  const config = STATUS_LABELS[status] ?? { label: status, tone: "gray" };
  return (
    <Badge className={`${toneClasses[config.tone]} font-medium`}>
      {config.label}
    </Badge>
  );
};

export default function ArticleManagement() {
  const { toast } = useToast();

  const [articles, setArticles] = useState<AdminArticleRecord[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [dynamicCategories, setDynamicCategories] = useState<string[]>([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    string | undefined
  >();
  const [selectedStatus, setSelectedStatus] = useState<
    AdminArticleStatus | undefined
  >();
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isArticleModalOpen, setIsArticleModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [activeArticle, setActiveArticle] = useState<AdminArticleRecord | null>(
    null
  );
  const [isModalLoading, setIsModalLoading] = useState(false);
  const [isSavingArticle, setIsSavingArticle] = useState(false);

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminArticleRecord | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const currentQueryRef = useRef<AdminArticleQuery>({
    page: 1,
    limit: PAGE_SIZE,
    orderBy: "createdAt",
    sortDirection: "desc",
  });
  const isInitialFetch = useRef(true);

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(searchTerm), 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedCategory, selectedStatus]);

  const loadArticles = useCallback(
    async (
      query: AdminArticleQuery,
      options: { showLoader?: boolean } = {}
    ) => {
      const shouldShowLoader = options.showLoader ?? isInitialFetch.current;

      if (shouldShowLoader) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }

      try {
        const { articles: list, pagination } = await adminArticleApi.list(
          query
        );
        setArticles(list);
        setPagination(pagination);
        setError(null);
        currentQueryRef.current = query;

        setDynamicCategories((prev) => {
          const merged = new Set(prev);
          list.forEach((article) => {
            if (article.category) {
              merged.add(article.category);
            }
          });
          return Array.from(merged).sort((a, b) => a.localeCompare(b, "id-ID"));
        });

        return true;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Gagal memuat artikel";
        setError(message);
        toast({
          variant: "destructive",
          title: "Gagal memuat artikel",
          description: message,
        });
        return false;
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
        isInitialFetch.current = false;
      }
    },
    [toast]
  );

  const refreshArticles = useCallback(async () => {
    const query = currentQueryRef.current;
    await loadArticles(query, { showLoader: false });
  }, [loadArticles]);

  useEffect(() => {
    const query: AdminArticleQuery = {
      page,
      limit: PAGE_SIZE,
      orderBy: "createdAt",
      sortDirection: "desc",
      search: debouncedSearch || undefined,
      category: selectedCategory,
      status: selectedStatus,
    };

    loadArticles(query).catch(() => {
      /* error handled inside loadArticles */
    });
  }, [page, debouncedSearch, selectedCategory, selectedStatus, loadArticles]);

  const categoryFilters = useMemo(() => {
    const categories = new Set(DEFAULT_CATEGORY_VALUES);
    dynamicCategories.forEach((value) => {
      if (value) categories.add(value);
    });
    const sorted = Array.from(categories).sort((a, b) =>
      a.localeCompare(b, "id-ID")
    );
    return [
      { label: "Semua", value: undefined },
      ...sorted.map((value) => ({ label: value, value })),
    ];
  }, [dynamicCategories]);

  const modalCategories = useMemo(
    () =>
      categoryFilters
        .map((item) => item.value)
        .filter((value): value is string => Boolean(value)),
    [categoryFilters]
  );

  const openCreateModal = () => {
    setModalMode("create");
    setActiveArticle(null);
    setIsModalLoading(false);
    setIsArticleModalOpen(true);
  };

  const handleEditArticle = async (articleId: string) => {
    setModalMode("edit");
    setActiveArticle(null);
    setIsModalLoading(true);
    setIsArticleModalOpen(true);

    try {
      const detail = await adminArticleApi.getById(articleId);
      setActiveArticle(detail);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memuat detail artikel";
      toast({
        variant: "destructive",
        title: "Tidak dapat membuka artikel",
        description: message,
      });
      setIsArticleModalOpen(false);
    } finally {
      setIsModalLoading(false);
    }
  };

  const handleArticleSubmit = async (
    result: ArticleModalSubmitResult
  ): Promise<void> => {
    const { payload, thumbnailFile, removeThumbnail } = result;

    try {
      setIsSavingArticle(true);
      const finalPayload = { ...payload };

      if (thumbnailFile) {
        const upload = await adminArticleApi.uploadThumbnail(thumbnailFile);
        finalPayload.thumbnail = upload.url;
        finalPayload.thumbnailPublicId = upload.publicId;
      } else if (removeThumbnail) {
        finalPayload.thumbnail = undefined;
        finalPayload.thumbnailPublicId = undefined;
      }

      if (modalMode === "create") {
        const query = {
          ...currentQueryRef.current,
          page: 1,
        };
        await adminArticleApi.create(finalPayload);
        await loadArticles(query, { showLoader: false });
        setPage(1);
        toast({
          title: "Artikel berhasil dibuat",
          description: "Artikel baru telah ditambahkan ke daftar.",
        });
      } else if (modalMode === "edit" && activeArticle) {
        await adminArticleApi.update(activeArticle.id, finalPayload);
        await refreshArticles();
        toast({
          title: "Perubahan tersimpan",
          description: `Artikel "${activeArticle.title}" berhasil diperbarui.`,
        });
      }
    } catch (err) {
      const rawMessage =
        err instanceof Error ? err.message : "Gagal menyimpan artikel";
      const description =
        typeof rawMessage === "string"
          ? parseValidationErrors(rawMessage) ?? rawMessage
          : "Gagal menyimpan artikel";
      toast({
        variant: "destructive",
        title: "Tidak dapat menyimpan artikel",
        description,
      });
      throw err;
    } finally {
      setIsSavingArticle(false);
    }
  };

  const handleViewArticle = (article: AdminArticleRecord) => {
    if (article.status !== "PUBLISHED") {
      toast({
        title: "Artikel belum terbit",
        description: "Publikasikan artikel untuk melihat halaman publik.",
      });
      return;
    }

    if (!article.slug) {
      toast({
        variant: "destructive",
        title: "Slug tidak tersedia",
        description:
          "Artikel ini belum memiliki slug. Silakan perbarui terlebih dahulu.",
      });
      return;
    }

    window.open(`/articles/${article.slug}`, "_blank", "noopener,noreferrer");
  };

  const handleDeleteArticle = (article: AdminArticleRecord) => {
    setDeleteTarget(article);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      setIsDeleting(true);
      await adminArticleApi.delete(deleteTarget.id);
      toast({
        title: "Artikel dihapus",
        description: `Artikel "${deleteTarget.title}" berhasil dihapus.`,
      });
      setIsDeleteDialogOpen(false);
      setDeleteTarget(null);
      await refreshArticles();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menghapus artikel";
      toast({
        variant: "destructive",
        title: "Tidak dapat menghapus",
        description: message,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const closeModal = () => {
    if (isSavingArticle) return;
    setIsArticleModalOpen(false);
    setActiveArticle(null);
  };

  const isEmptyState = !isLoading && articles.length === 0;
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 md:text-3xl">
            Manajemen Artikel
          </h1>
          <p className="mt-1 text-gray-600">
            Kelola artikel dan konten blog HostPro secara terpadu.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => refreshArticles()}
            disabled={isRefreshing}
          >
            {isRefreshing ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <RefreshCcw className="mr-2 h-4 w-4" />
            )}
            Segarkan
          </Button>
          <Button
            className="text-white"
            style={{ backgroundColor: "#73b4f5" }}
            onClick={openCreateModal}
          >
            <Plus className="mr-2 h-4 w-4" />
            Buat Artikel
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex-1">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Cari artikel..."
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {categoryFilters.map(({ label, value }) => {
              const isActive = selectedCategory === value;
              return (
                <Button
                  key={label}
                  variant={isActive ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(value)}
                  style={
                    isActive
                      ? { backgroundColor: "#73b4f5", color: "white" }
                      : undefined
                  }
                >
                  {label}
                </Button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-3">
            {STATUS_FILTERS.map(({ label, value }) => {
              const isActive = selectedStatus === value;
              return (
                <Button
                  key={label}
                  variant={isActive ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedStatus(value)}
                  style={
                    isActive
                      ? { backgroundColor: "#73b4f5", color: "white" }
                      : undefined
                  }
                >
                  {label}
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <ArticleListSkeleton />
      ) : error && articles.length === 0 ? (
        <Card>
          <CardContent className="space-y-4 p-12 text-center">
            <FileText className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="text-lg font-semibold text-gray-900">
              Gagal memuat artikel
            </h3>
            <p className="text-gray-600">{error}</p>
            <Button onClick={() => loadArticles(currentQueryRef.current)}>
              Coba Lagi
            </Button>
          </CardContent>
        </Card>
      ) : isEmptyState ? (
        <Card>
          <CardContent className="space-y-4 p-12 text-center">
            <FileText className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="text-lg font-semibold text-gray-900">
              Belum ada artikel
            </h3>
            <p className="text-gray-600">
              Mulai buat artikel baru untuk mengisi blog HostPro.
            </p>
            <Button
              className="text-white"
              style={{ backgroundColor: "#73b4f5" }}
              onClick={openCreateModal}
            >
              <Plus className="mr-2 h-4 w-4" />
              Buat Artikel Pertama
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {articles.map((article) => {
            const authorName = article.author?.name ?? "Tidak diketahui";
            const publishedDate = formatDate(article.publishedAt);
            const scheduledDate = formatDate(article.scheduledAt);
            const showScheduledBadge =
              article.status === "SCHEDULED" && scheduledDate;

            return (
              <Card key={article.id} className="overflow-hidden">
                <div className="md:flex">
                  <div className="h-48 w-full md:h-auto md:w-48">
                    {article.thumbnail ? (
                      <img
                        src={article.thumbnail}
                        alt={article.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-500">
                        <ImageIcon className="h-8 w-8" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 p-6">
                    <div className="mb-3 flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {article.category ? (
                            <Badge variant="outline">{article.category}</Badge>
                          ) : (
                            <Badge variant="secondary">Tanpa kategori</Badge>
                          )}
                          {renderStatusBadge(article.status)}
                          {article.isFeatured && (
                            <Badge className="bg-purple-100 text-purple-800">
                              Unggulan
                            </Badge>
                          )}
                          {showScheduledBadge && (
                            <Badge variant="secondary">
                              Terjadwal {scheduledDate}
                            </Badge>
                          )}
                        </div>
                        <div>
                          <h3 className="line-clamp-2 text-xl font-semibold text-gray-900">
                            {article.title}
                          </h3>
                          <p className="mt-2 line-clamp-3 text-sm text-gray-600">
                            {article.excerpt ??
                              "Belum ada ringkasan untuk artikel ini."}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleViewArticle(article)}
                          disabled={article.status !== "PUBLISHED"}
                          title={
                            article.status === "PUBLISHED"
                              ? "Lihat artikel"
                              : "Artikel belum terbit"
                          }
                        >
                          <Eye className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEditArticle(article.id)}
                          title="Edit artikel"
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeleteArticle(article)}
                          title="Hapus artikel"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                      <div>
                        Penulis{" "}
                        <span className="font-medium">{authorName}</span>
                      </div>
                      {publishedDate && (
                        <div>
                          Terbit{" "}
                          <span className="font-medium">{publishedDate}</span>
                        </div>
                      )}
                      <div>
                        {(article.viewCount ?? 0).toLocaleString()} dilihat
                      </div>
                      <div>{article.likeCount ?? 0} suka</div>
                      <div>{article.commentCount ?? 0} komentar</div>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <Card>
          <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-600">
              Menampilkan {articles.length} dari {pagination.totalItems}{" "}
              artikel.
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                disabled={page <= 1}
              >
                Sebelumnya
              </Button>
              <span className="text-sm text-gray-600">
                Halaman {page} dari {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setPage((prev) =>
                    Math.min(prev + 1, pagination.totalPages ?? prev + 1)
                  )
                }
                disabled={page >= pagination.totalPages}
              >
                Berikutnya
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <ArticleModal
        isOpen={isArticleModalOpen}
        onClose={closeModal}
        mode={modalMode}
        article={activeArticle}
        categories={modalCategories}
        isLoading={isModalLoading}
        isSaving={isSavingArticle}
        onSubmit={handleArticleSubmit}
      />

      <DeleteArticleDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => {
          if (isDeleting) return;
          setIsDeleteDialogOpen(false);
          setDeleteTarget(null);
        }}
        onConfirm={handleConfirmDelete}
        article={deleteTarget}
        isProcessing={isDeleting}
      />
    </div>
  );
}
