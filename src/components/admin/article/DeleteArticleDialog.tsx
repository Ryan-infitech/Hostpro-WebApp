"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import type {
  AdminArticleRecord,
  AdminArticleStatus,
} from "@/lib/api/admin/articles";
import {
  AlertTriangle,
  FileText,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";

interface DeleteArticleDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  article: AdminArticleRecord | null;
  isProcessing?: boolean;
}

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

const formatLocalizedDate = (value?: string | null) => {
  if (!value) return null;
  try {
    return new Date(value).toLocaleDateString("id-ID", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch (error) {
    return null;
  }
};

const renderStatusBadge = (status: AdminArticleStatus) => {
  const config = STATUS_LABELS[status] ?? {
    label: status,
    tone: "gray",
  };

  return (
    <Badge className={`${toneClasses[config.tone]} font-medium`}>
      {config.label}
    </Badge>
  );
};

export default function DeleteArticleDialog({
  isOpen,
  onClose,
  onConfirm,
  article,
  isProcessing = false,
}: DeleteArticleDialogProps) {
  if (!article) return null;

  const thumbnail = article.thumbnail;
  const hasEngagement =
    (article.viewCount ?? 0) > 0 ||
    (article.likeCount ?? 0) > 0 ||
    (article.commentCount ?? 0) > 0;
  const isPublished = article.status === "PUBLISHED";
  const publishedDate = formatLocalizedDate(article.publishedAt);
  const authorName = article.author?.name ?? "Tidak diketahui";

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-red-100">
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
            <AlertDialogTitle className="text-lg font-semibold text-gray-900">
              Hapus Artikel
            </AlertDialogTitle>
          </div>
        </AlertDialogHeader>

        <div className="space-y-4">
          <AlertDialogDescription className="text-gray-600">
            Apakah Anda yakin ingin menghapus artikel ini? Tindakan ini akan
            mengarsipkan artikel dan tidak dapat dibatalkan.
          </AlertDialogDescription>

          <div className="space-y-3 rounded-lg bg-gray-50 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-white">
                {thumbnail ? (
                  <img
                    src={thumbnail}
                    alt={article.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageIcon className="h-6 w-6 text-muted-foreground" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="line-clamp-2 font-medium text-gray-900">
                  {article.title}
                </h4>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  {article.category ? (
                    <Badge variant="outline" className="font-medium">
                      {article.category}
                    </Badge>
                  ) : (
                    <Badge variant="secondary">Tanpa Kategori</Badge>
                  )}
                  {renderStatusBadge(article.status)}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  oleh {authorName}
                  {publishedDate && (
                    <span className="ml-1">• {publishedDate}</span>
                  )}
                </p>
              </div>
            </div>

            {hasEngagement && (
              <div className="border-t pt-3 text-xs text-gray-600">
                <div className="flex flex-wrap gap-4">
                  <span>
                    {(article.viewCount ?? 0).toLocaleString()} dilihat
                  </span>
                  <span>{article.likeCount ?? 0} suka</span>
                  <span>{article.commentCount ?? 0} komentar</span>
                </div>
              </div>
            )}
          </div>

          {isPublished && (
            <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                <div>
                  <p className="font-medium">
                    Peringatan: Artikel Sudah Terbit
                  </p>
                  <p>
                    Menghapus artikel terbit akan menghilangkannya dari website
                    secara permanen. Pertimbangkan untuk mengarsipkan jika Anda
                    masih memerlukan riwayatnya.
                  </p>
                </div>
              </div>
            </div>
          )}

          {hasEngagement && (
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
              <div className="flex items-start gap-2">
                <FileText className="mt-0.5 h-4 w-4 flex-shrink-0" />
                <div>
                  <p className="font-medium">Artikel memiliki interaksi</p>
                  <p>
                    Artikel ini telah menerima{" "}
                    {(article.viewCount ?? 0).toLocaleString()} kali dilihat,{" "}
                    {article.likeCount ?? 0} suka, dan{" "}
                    {article.commentCount ?? 0} komentar.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel disabled={isProcessing}>Batal</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isProcessing}
            className="bg-red-600 text-white hover:bg-red-700"
          >
            {isProcessing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Hapus Artikel
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
