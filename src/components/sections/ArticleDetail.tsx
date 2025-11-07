"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { format, formatDistanceToNow } from "date-fns";
import { id as localeId } from "date-fns/locale";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Copy,
  Eye,
  Facebook,
  Heart,
  Instagram,
  Linkedin,
  MessageCircle,
  MessageSquare,
  Tag,
  Twitter,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  ArticleCommentRecord,
  ArticleRecord,
  PaginationMeta,
  articleApi,
} from "@/lib/api/articles";
import { useAuth } from "@/contexts/AuthContext";

interface ArticleDetailProps {
  slug: string;
  initialArticle?: ArticleRecord | null;
}

const COMMENT_PAGE_SIZE = 10;
const FALLBACK_THUMBNAIL = "/images/dummy/lkmm.jpg";

const formatPublishedDate = (date: string | null) => {
  if (!date) {
    return "Belum dipublikasikan";
  }

  try {
    return format(new Date(date), "d MMMM yyyy", { locale: localeId });
  } catch (error) {
    return "Tanggal tidak valid";
  }
};

const getThumbnail = (article: ArticleRecord) => {
  if (article.thumbnail) {
    return article.thumbnail;
  }

  return FALLBACK_THUMBNAIL;
};

const getThumbnailAlt = (article: ArticleRecord) => {
  if (article.thumbnailAlt) {
    return article.thumbnailAlt;
  }

  return article.title;
};

const getInitials = (value?: string | null) => {
  if (!value) return "U";
  const trimmed = value.trim();
  if (!trimmed) return "U";
  const parts = trimmed.split(/\s+/);
  const initials = parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  return initials || trimmed.charAt(0).toUpperCase();
};

const getCommentInitial = (comment: ArticleCommentRecord) => {
  return getInitials(comment.user.name);
};

export default function ArticleDetail({
  slug,
  initialArticle,
}: ArticleDetailProps) {
  const { toast } = useToast();
  const { user, isAuthenticated } = useAuth();
  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  const [article, setArticle] = useState<ArticleRecord | null>(
    initialArticle ?? null
  );
  const [relatedArticles, setRelatedArticles] = useState<ArticleRecord[]>([]);
  const [isLoading, setIsLoading] = useState(!initialArticle);
  const [isFetchingRelated, setIsFetchingRelated] = useState(false);
  const [copied, setCopied] = useState(false);
  const [readingProgress, setReadingProgress] = useState(0);
  const [isLiked, setIsLiked] = useState(
    Boolean(initialArticle?.likedByCurrentUser)
  );
  const [likeCount, setLikeCount] = useState<number>(
    initialArticle?.likeCount ?? 0
  );
  const [comments, setComments] = useState<ArticleCommentRecord[]>([]);
  const [commentsMeta, setCommentsMeta] = useState<PaginationMeta | null>(null);
  const [isCommentsLoading, setIsCommentsLoading] = useState(false);
  const [commentsPage, setCommentsPage] = useState(1);
  const [newComment, setNewComment] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [replyingTo, setReplyingTo] = useState<ArticleCommentRecord | null>(
    null
  );
  const [replyContent, setReplyContent] = useState("");
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(
    null
  );

  const addReplyToCommentList = useCallback(
    (
      list: ArticleCommentRecord[],
      parentId: string,
      reply: ArticleCommentRecord
    ): ArticleCommentRecord[] => {
      return list.map((comment) => {
        if (comment.id === parentId) {
          const replies = comment.replies
            ? [...comment.replies, reply]
            : [reply];
          return {
            ...comment,
            replies,
          };
        }

        if (comment.replies?.length) {
          return {
            ...comment,
            replies: addReplyToCommentList(comment.replies, parentId, reply),
          };
        }

        return comment;
      });
    },
    []
  );

  const countCommentTree = useCallback(
    (comment: ArticleCommentRecord): number => {
      const childCount =
        comment.replies?.reduce(
          (acc, reply) => acc + countCommentTree(reply),
          0
        ) ?? 0;
      return 1 + childCount;
    },
    []
  );

  const removeCommentFromList = useCallback(
    (
      list: ArticleCommentRecord[],
      commentId: string
    ): {
      updated: ArticleCommentRecord[];
      removed: boolean;
      removedTopLevel: boolean;
      removedCount: number;
    } => {
      let removed = false;
      let removedTopLevel = false;
      let removedCount = 0;

      const updated = list
        .map((comment) => {
          if (comment.id === commentId) {
            removed = true;
            if (!comment.parentId) {
              removedTopLevel = true;
            }
            removedCount += countCommentTree(comment);
            return null;
          }

          if (comment.replies?.length) {
            const result = removeCommentFromList(comment.replies, commentId);
            if (result.removed) {
              removed = true;
              removedTopLevel = removedTopLevel || result.removedTopLevel;
              removedCount += result.removedCount;
              return {
                ...comment,
                replies: result.updated,
              };
            }
          }

          return comment;
        })
        .filter((item): item is ArticleCommentRecord => item !== null);

      return { updated, removed, removedTopLevel, removedCount };
    },
    [countCommentTree]
  );

  const hasMoreComments = useMemo(() => {
    if (!commentsMeta) {
      return false;
    }

    return commentsMeta.currentPage < commentsMeta.totalPages;
  }, [commentsMeta]);

  const loadRelatedArticles = useCallback(
    async (baseArticle: ArticleRecord) => {
      setIsFetchingRelated(true);

      try {
        const related = await articleApi.getRelated(baseArticle.slug, 3);
        setRelatedArticles(
          related.filter((item) => item.id !== baseArticle.id).slice(0, 3)
        );
      } catch (error: any) {
        toast({
          title: "Gagal memuat artikel terkait",
          description:
            error?.message || "Silakan coba lagi dalam beberapa saat.",
          variant: "destructive",
        });
      } finally {
        setIsFetchingRelated(false);
      }
    },
    [toast]
  );

  const loadComments = useCallback(
    async (articleId: string, page = 1, append = false) => {
      setIsCommentsLoading(true);

      try {
        const response = await articleApi.getComments(articleId, {
          page,
          limit: COMMENT_PAGE_SIZE,
        });

        setComments((previousComments) => {
          if (append) {
            return [...previousComments, ...response.comments];
          }

          return response.comments;
        });
        setCommentsMeta(response.pagination);
        setCommentsPage(response.pagination.currentPage);
      } catch (error: any) {
        if (error?.statusCode === 404) {
          toast({
            title: "Komentar tidak ditemukan",
            description: "Komentar untuk artikel ini belum tersedia.",
          });
          return;
        }

        toast({
          title: "Gagal memuat komentar",
          description: error?.message || "Silakan coba lagi nanti.",
          variant: "destructive",
        });
      } finally {
        setIsCommentsLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    let ignore = false;

    const ensureArticle = async () => {
      setComments([]);
      setCommentsMeta(null);
      setIsLiked(false);

      let resolvedArticle =
        initialArticle && initialArticle.slug === slug ? initialArticle : null;

      const shouldFetchFresh = !resolvedArticle || isAuthenticated;

      if (shouldFetchFresh) {
        if (!resolvedArticle) {
          setIsLoading(true);
          setLikeCount(0);
        }

        try {
          const fetched = await articleApi.getBySlug(slug);
          resolvedArticle = fetched;
        } catch (error: any) {
          if (!resolvedArticle) {
            if (error?.statusCode === 404) {
              notFound();
              return;
            }

            toast({
              title: "Tidak dapat memuat artikel",
              description:
                error?.message || "Terjadi kesalahan saat memuat artikel ini.",
              variant: "destructive",
            });

            if (!ignore) {
              setIsLoading(false);
            }

            return;
          }

          toast({
            title: "Tidak dapat memuat artikel terbaru",
            description:
              error?.message || "Menampilkan versi terakhir yang tersedia.",
          });
        }
      }

      if (ignore || !resolvedArticle) {
        return;
      }

      setArticle(resolvedArticle);
      setLikeCount(resolvedArticle.likeCount);
      setIsLiked(Boolean(resolvedArticle.likedByCurrentUser));
      setIsLoading(false);

      loadRelatedArticles(resolvedArticle);

      if (resolvedArticle.allowComments) {
        loadComments(resolvedArticle.id);
      } else {
        setComments([]);
        setCommentsMeta(null);
      }
    };

    ensureArticle();

    return () => {
      ignore = true;
    };
  }, [
    slug,
    initialArticle,
    isAuthenticated,
    loadComments,
    loadRelatedArticles,
    toast,
  ]);

  useEffect(() => {
    const handleScroll = () => {
      const content = document.getElementById("article-content");
      if (!content) {
        return;
      }

      const docHeight = content.offsetHeight;
      const winHeight = window.innerHeight;
      const maxScroll = docHeight - winHeight;

      if (maxScroll <= 0) {
        setReadingProgress(100);
        return;
      }

      const scrollTop = window.scrollY;
      const progress = Math.min(Math.round((scrollTop / maxScroll) * 100), 100);
      setReadingProgress(progress);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleShare = useCallback(
    async (
      platform:
        | "facebook"
        | "twitter"
        | "linkedin"
        | "whatsapp"
        | "instagram"
        | "copy"
    ) => {
      if (typeof window === "undefined") {
        return;
      }

      const url = window.location.href;
      const title = article?.title ?? "Artikel HostPro";

      try {
        switch (platform) {
          case "facebook":
            window.open(
              `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                url
              )}`,
              "_blank"
            );
            break;
          case "twitter":
            window.open(
              `https://twitter.com/intent/tweet?text=${encodeURIComponent(
                title
              )}&url=${encodeURIComponent(url)}`,
              "_blank"
            );
            break;
          case "linkedin":
            window.open(
              `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                url
              )}`,
              "_blank"
            );
            break;
          case "whatsapp":
            window.open(
              `https://wa.me/?text=${encodeURIComponent(`${title} - ${url}`)}`,
              "_blank"
            );
            break;
          case "instagram":
            await navigator.clipboard.writeText(`${title} - ${url}`);
            toast({
              title: "Link tersalin",
              description:
                "Tautan artikel telah disalin. Tempel secara manual di Instagram story atau DM.",
            });
            break;
          case "copy":
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
            toast({
              title: "Link tersalin",
              description: "Tautan artikel telah disalin ke clipboard.",
            });
            break;
        }
      } catch (error) {
        toast({
          title: "Tidak dapat menyalin link",
          description:
            "Salin link secara manual apabila clipboard tidak tersedia.",
          variant: "destructive",
        });
      }
    },
    [article?.title, toast]
  );

  const handleLike = useCallback(async () => {
    if (!article) {
      return;
    }

    const previousLiked = isLiked;

    try {
      const { liked } = await articleApi.toggleLike(article.id);
      setIsLiked(liked);
      setLikeCount((prev) => {
        if (liked && !previousLiked) {
          return prev + 1;
        }

        if (!liked && previousLiked) {
          return Math.max(prev - 1, 0);
        }

        return prev;
      });
    } catch (error: any) {
      if (error?.statusCode === 401) {
        toast({
          title: "Butuh autentikasi",
          description: "Masuk terlebih dahulu untuk menyukai artikel ini.",
        });
        return;
      }

      toast({
        title: "Tidak dapat memperbarui suka",
        description: error?.message || "Silakan coba lagi.",
        variant: "destructive",
      });
    }
  }, [article, isLiked, toast]);

  const handleAddComment = useCallback(async () => {
    if (!article) {
      return;
    }

    if (!isAuthenticated) {
      toast({
        title: "Masuk untuk berkomentar",
        description: "Anda perlu login sebelum dapat mengirim komentar.",
      });
      return;
    }

    const content = newComment.trim();
    if (!content) {
      toast({
        title: "Komentar kosong",
        description: "Tuliskan komentar sebelum mengirim.",
      });
      return;
    }

    setIsSubmittingComment(true);

    try {
      const createdComment = await articleApi.addComment(article.id, {
        content,
      });

      const normalizedComment: ArticleCommentRecord = {
        ...createdComment,
        isOwner: true,
        replies: createdComment.replies ?? [],
      };

      setComments((prev) => [normalizedComment, ...prev]);
      setNewComment("");
      setArticle((prev) => {
        if (!prev) {
          return prev;
        }

        return {
          ...prev,
          commentCount: (prev.commentCount ?? 0) + 1,
        };
      });
      setCommentsMeta((prev) => {
        if (!prev) {
          return prev;
        }

        return {
          ...prev,
          totalItems: prev.totalItems + 1,
        };
      });

      toast({
        title: "Komentar ditambahkan",
        description: "Komentar Anda berhasil dipublikasikan.",
      });
    } catch (error: any) {
      toast({
        title: "Tidak dapat menambah komentar",
        description: error?.message || "Silakan coba lagi nanti.",
        variant: "destructive",
      });
    } finally {
      setIsSubmittingComment(false);
    }
  }, [article, isAuthenticated, newComment, toast]);

  const handleStartReply = useCallback(
    (comment: ArticleCommentRecord) => {
      if (!isAuthenticated) {
        toast({
          title: "Masuk untuk membalas",
          description: "Login terlebih dahulu untuk membalas komentar.",
        });
        return;
      }

      if (replyingTo?.id === comment.id) {
        setReplyingTo(null);
        setReplyContent("");
        return;
      }

      setReplyingTo(comment);
      setReplyContent("");
    },
    [isAuthenticated, replyingTo?.id, toast]
  );

  const handleCancelReply = useCallback(() => {
    setReplyingTo(null);
    setReplyContent("");
  }, []);

  const handleSubmitReply = useCallback(async () => {
    if (!article || !replyingTo) {
      return;
    }

    const content = replyContent.trim();
    if (!content) {
      toast({
        title: "Balasan kosong",
        description: "Tuliskan sesuatu sebelum mengirim balasan.",
      });
      return;
    }

    setIsSubmittingReply(true);

    try {
      const createdReply = await articleApi.addComment(article.id, {
        content,
        parentId: replyingTo.id,
      });

      const normalizedReply: ArticleCommentRecord = {
        ...createdReply,
        isOwner: true,
        replies: createdReply.replies ?? [],
      };

      setComments((prev) =>
        addReplyToCommentList(prev, replyingTo.id, normalizedReply)
      );

      setArticle((prev) => {
        if (!prev) {
          return prev;
        }

        return {
          ...prev,
          commentCount: (prev.commentCount ?? 0) + 1,
        };
      });

      toast({
        title: "Balasan ditambahkan",
        description: "Balasan Anda berhasil dipublikasikan.",
      });
      setReplyingTo(null);
      setReplyContent("");
    } catch (error: any) {
      toast({
        title: "Tidak dapat menambah balasan",
        description: error?.message || "Silakan coba lagi nanti.",
        variant: "destructive",
      });
    } finally {
      setIsSubmittingReply(false);
    }
  }, [addReplyToCommentList, article, replyContent, replyingTo, toast]);

  const handleDeleteComment = useCallback(
    async (comment: ArticleCommentRecord) => {
      if (!article) {
        return;
      }

      const requiresAdminEndpoint = isAdmin && !comment.isOwner;

      setDeletingCommentId(comment.id);

      try {
        if (requiresAdminEndpoint) {
          await articleApi.adminDeleteComment(comment.id);
        } else {
          await articleApi.deleteComment(comment.id);
        }

        let removedCountTotal = 0;
        let removedTopLevel = false;
        let removalOccurred = false;

        setComments((prev) => {
          const result = removeCommentFromList(prev, comment.id);

          if (!result.removed) {
            return prev;
          }

          removalOccurred = true;
          removedCountTotal = result.removedCount;
          removedTopLevel = result.removedTopLevel;

          return result.updated;
        });

        if (removalOccurred) {
          if (removedTopLevel) {
            setCommentsMeta((prevMeta) => {
              if (!prevMeta) {
                return prevMeta;
              }

              return {
                ...prevMeta,
                totalItems: Math.max(prevMeta.totalItems - 1, 0),
              };
            });
          }

          setArticle((prev) => {
            if (!prev) {
              return prev;
            }

            return {
              ...prev,
              commentCount: Math.max(
                (prev.commentCount ?? 0) - removedCountTotal,
                0
              ),
            };
          });

          if (replyingTo?.id === comment.id) {
            setReplyingTo(null);
            setReplyContent("");
          }

          toast({
            title: "Komentar dihapus",
            description: "Komentar berhasil dihapus.",
          });
        } else {
          toast({
            title: "Komentar tidak ditemukan",
            description: "Komentar mungkin telah dihapus sebelumnya.",
          });
        }
      } catch (error: any) {
        toast({
          title: "Tidak dapat menghapus komentar",
          description: error?.message || "Silakan coba lagi nanti.",
          variant: "destructive",
        });
      } finally {
        setDeletingCommentId(null);
      }
    },
    [article, isAdmin, removeCommentFromList, replyingTo?.id, toast]
  );

  const renderComment = (
    comment: ArticleCommentRecord,
    depth: number = 0
  ): JSX.Element => {
    const isReplying = replyingTo?.id === comment.id;
    const canDelete = isAdmin || comment.isOwner;
    const isDeleting = deletingCommentId === comment.id;

    return (
      <div
        key={comment.id}
        className={`bg-gray-50 p-3 sm:p-4 rounded-lg transition-colors duration-200 ${
          depth > 0 ? "ml-4 sm:ml-8" : ""
        } ${isReplying ? "ring-1 ring-[#73b4f5]/60" : ""}`}
      >
        <div className="flex items-start space-x-3 sm:space-x-4">
          <div className="flex-shrink-0">
            <Avatar className="h-8 w-8 sm:h-10 sm:w-10 bg-muted">
              {comment.user.avatar ? (
                <AvatarImage
                  src={comment.user.avatar}
                  alt={comment.user.name}
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
              ) : null}
              <AvatarFallback className="text-xs sm:text-sm font-semibold">
                {getCommentInitial(comment)}
              </AvatarFallback>
            </Avatar>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-3 mb-2">
              <h6 className="font-semibold text-gray-900 text-sm sm:text-base">
                {comment.user.name}
              </h6>
              <span className="text-xs text-gray-500 mt-1 sm:mt-0">
                {formatDistanceToNow(new Date(comment.createdAt), {
                  addSuffix: true,
                  locale: localeId,
                })}
              </span>
              {comment.isEdited && (
                <span className="text-[10px] sm:text-xs text-gray-400 mt-1 sm:mt-0">
                  (Disunting)
                </span>
              )}
            </div>
            <p className="text-gray-700 leading-relaxed mb-3 text-sm sm:text-base">
              {comment.content}
            </p>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => handleStartReply(comment)}
                  className="flex items-center space-x-1 text-gray-500 hover:text-gray-700 transition-colors text-xs sm:text-sm"
                >
                  <MessageCircle className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span>Balas</span>
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => handleDeleteComment(comment)}
                  disabled={isDeleting}
                  className="flex items-center space-x-1 text-red-500 hover:text-red-600 transition-colors text-xs sm:text-sm disabled:opacity-60"
                >
                  <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span>{isDeleting ? "Menghapus..." : "Hapus"}</span>
                </button>
              )}
            </div>

            {isReplying && (
              <div className="mt-4 space-y-3">
                <div>
                  <Label
                    htmlFor={`reply-${comment.id}`}
                    className="text-sm font-medium text-gray-700 mb-2 block"
                  >
                    Balasan Anda
                  </Label>
                  <Textarea
                    id={`reply-${comment.id}`}
                    value={replyContent}
                    onChange={(event) => setReplyContent(event.target.value)}
                    rows={3}
                    placeholder="Tulis balasan Anda di sini..."
                    className="border-gray-300 focus:border-[#73b4f5] focus:ring-[#73b4f5] resize-none w-full"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    size="sm"
                    onClick={handleSubmitReply}
                    disabled={isSubmittingReply}
                    className="text-white px-4 sm:px-5"
                    style={{ backgroundColor: "#73b4f5" }}
                  >
                    {isSubmittingReply ? "Mengirim..." : "Kirim Balasan"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleCancelReply}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    Batalkan
                  </Button>
                </div>
              </div>
            )}

            {comment.replies?.length ? (
              <div className="mt-4 space-y-3">
                {comment.replies.map((reply) =>
                  renderComment(reply, depth + 1)
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  };

  const handleLoadMoreComments = useCallback(async () => {
    if (!article || !hasMoreComments) {
      return;
    }

    const nextPage = commentsPage + 1;
    await loadComments(article.id, nextPage, true);
  }, [article, commentsPage, hasMoreComments, loadComments]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-300 rounded" />
            <div className="h-64 bg-gray-300 rounded" />
            <div className="space-y-4">
              <div className="h-4 bg-gray-200 rounded" />
              <div className="h-4 bg-gray-200 rounded" />
              <div className="h-4 bg-gray-200 rounded w-3/4" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!article) {
    notFound();
  }

  const commentCountDisplay =
    commentsMeta?.totalItems ?? article?.commentCount ?? comments.length;

  return (
    <div className="bg-gray-50">
      <div
        className="fixed top-16 left-0 h-1 z-40 transition-all duration-300"
        style={{ backgroundColor: "#73b4f5", width: `${readingProgress}%` }}
      />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 mt-16">
        <div className="mb-8">
          <Button
            variant="outline"
            asChild
            className="text-gray-600 border-gray-300 hover:bg-gray-50"
            style={{ color: "#73b4f5", borderColor: "#73b4f5" }}
          >
            <Link href="/articles" className="flex items-center space-x-2">
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Artikel</span>
            </Link>
          </Button>
        </div>

        <header className="mb-8">
          <div className="flex flex-wrap items-center gap-4 mb-6">
            {article?.category && (
              <Badge
                variant="outline"
                className="border-gray-300"
                style={{ color: "#73b4f5", borderColor: "#73b4f5" }}
              >
                {article.category}
              </Badge>
            )}
            <div className="flex flex-wrap items-center text-gray-500 text-sm gap-4">
              <div className="flex items-center">
                <Calendar className="w-4 h-4 mr-1" />
                {formatPublishedDate(article?.publishedAt ?? null)}
              </div>
              <div className="flex items-center">
                <Clock className="w-4 h-4 mr-1" />
                {article?.publishedAt
                  ? formatDistanceToNow(new Date(article.publishedAt), {
                      addSuffix: true,
                      locale: localeId,
                    })
                  : "Belum dipublikasikan"}
              </div>
              <div className="flex items-center">
                <Eye className="w-4 h-4 mr-1" />
                {article?.viewCount.toLocaleString("id-ID")}
              </div>
            </div>
          </div>

          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6 leading-tight">
            {article?.title}
          </h1>

          {article?.excerpt && (
            <p className="text-xl text-gray-600 mb-8 leading-relaxed">
              {article.excerpt}
            </p>
          )}

          <div className="flex items-center mb-8">
            <div className="flex items-center space-x-3">
              <Avatar className="h-12 w-12 bg-blue-100">
                {article?.author?.avatar ? (
                  <AvatarImage
                    src={article.author.avatar}
                    alt={article.author.name ?? "Author"}
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                ) : (
                  <AvatarFallback className="font-semibold text-blue-600">
                    {getInitials(article?.author?.name)}
                  </AvatarFallback>
                )}
              </Avatar>
              <div>
                <p className="font-semibold text-gray-900">
                  {article?.author?.name || "Tim HostPro"}
                </p>
                <p className="text-sm text-gray-500">Author</p>
              </div>
            </div>
          </div>

          <div className="relative aspect-video rounded-xl overflow-hidden mb-8">
            <img
              src={article ? getThumbnail(article) : FALLBACK_THUMBNAIL}
              alt={article ? getThumbnailAlt(article) : "Thumbnail artikel"}
              className="w-full h-full object-cover"
            />
            {article?.isFeatured && (
              <Badge className="absolute top-4 left-4 bg-blue-600 text-white border-0">
                Featured Article
              </Badge>
            )}
          </div>

          {article?.tags?.length ? (
            <div className="flex flex-wrap gap-2 mb-8">
              {article.tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="bg-gray-100 text-gray-700 hover:bg-gray-200"
                >
                  <Tag className="w-3 h-3 mr-1" />
                  {tag}
                </Badge>
              ))}
            </div>
          ) : null}
        </header>

        <div
          id="article-content"
          className="prose prose-lg prose-blue max-w-none mb-12 whitespace-pre-wrap"
          dangerouslySetInnerHTML={{ __html: article?.content ?? "" }}
        />

        <Separator className="my-12" />

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-0 mb-8 p-3 sm:p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-center sm:justify-start space-x-4 sm:space-x-6">
            <Button
              variant="ghost"
              onClick={handleLike}
              className={`flex items-center space-x-2 px-3 sm:px-4 py-2 ${
                isLiked
                  ? "text-red-600 hover:text-red-700"
                  : "text-gray-600 hover:text-red-600"
              }`}
            >
              <Heart
                className={`w-4 h-4 sm:w-5 sm:h-5 ${
                  isLiked ? "fill-current" : ""
                }`}
              />
              <span className="text-sm sm:text-base font-medium">
                {likeCount.toLocaleString("id-ID")}
              </span>
            </Button>

            <div className="flex items-center space-x-2 text-gray-600 px-3 sm:px-4 py-2">
              <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="text-sm sm:text-base font-medium">
                {commentCountDisplay}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-center sm:justify-end space-x-1 sm:space-x-2">
            <span className="text-xs sm:text-sm text-gray-500 mr-1 sm:mr-2 hidden sm:inline">
              Share:
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleShare("facebook")}
              className="hover:bg-gray-50 p-2 sm:p-2"
              style={{ color: "#73b4f5" }}
            >
              <Facebook className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleShare("twitter")}
              className="hover:bg-gray-50 p-2 sm:p-2"
              style={{ color: "#73b4f5" }}
            >
              <Twitter className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleShare("linkedin")}
              className="hover:bg-gray-50 p-2 sm:p-2"
              style={{ color: "#73b4f5" }}
            >
              <Linkedin className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleShare("whatsapp")}
              className="hover:bg-gray-50 p-2 sm:p-2"
              style={{ color: "#25D366" }}
            >
              <MessageSquare className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleShare("instagram")}
              className="hover:bg-gray-50 p-2 sm:p-2"
              style={{ color: "#E4405F" }}
            >
              <Instagram className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleShare("copy")}
              className="text-gray-600 hover:bg-gray-50 p-2 sm:p-2"
            >
              {copied ? (
                <Check className="w-4 h-4" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>

        <section className="mt-12">
          <Card className="bg-white border border-gray-200 shadow-lg rounded-xl overflow-hidden">
            <div
              className="px-4 sm:px-8 py-4 sm:py-6"
              style={{
                background: "linear-gradient(to right, #73b4f5, #73b4f5)",
              }}
            >
              <h3 className="text-lg sm:text-xl font-bold text-white flex items-center flex-wrap">
                <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6 mr-2 sm:mr-3" />
                <span className="mr-2 sm:mr-3">Diskusi & Komentar</span>
                <span className="bg-white/20 text-white text-xs sm:text-sm font-medium px-2 sm:px-3 py-1 rounded-full">
                  {commentCountDisplay}
                </span>
              </h3>
            </div>

            <CardContent className="p-4 sm:p-8">
              {article?.allowComments ? (
                <div className="bg-gray-50 rounded-lg p-4 sm:p-6 mb-6 sm:mb-8 border border-gray-200">
                  <h4 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4 flex items-center">
                    <span
                      className="w-2 h-4 sm:h-6 rounded-full mr-2 sm:mr-3"
                      style={{ backgroundColor: "#73b4f5" }}
                    />
                    Bagikan Pendapat Anda
                  </h4>
                  <div className="space-y-3 sm:space-y-4">
                    <div>
                      <Label
                        htmlFor="comment"
                        className="text-sm font-medium text-gray-700 mb-2 block"
                      >
                        Tulis Komentar
                      </Label>
                      <Textarea
                        id="comment"
                        placeholder="Bagikan pemikiran, pertanyaan, atau pengalaman Anda tentang artikel ini..."
                        value={newComment}
                        onChange={(event) => setNewComment(event.target.value)}
                        rows={3}
                        className="border-gray-300 focus:border-[#73b4f5] focus:ring-[#73b4f5] resize-none w-full"
                      />
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
                      <p className="text-xs sm:text-sm text-gray-600 leading-tight">
                        💡 Hanya pengguna yang sudah login yang dapat
                        menambahkan komentar
                      </p>
                      <Button
                        onClick={handleAddComment}
                        disabled={isSubmittingComment}
                        className="text-white px-4 sm:px-6 py-2 font-medium transition-colors duration-200 hover:opacity-90 w-full sm:w-auto"
                        style={{ backgroundColor: "#73b4f5" }}
                      >
                        {isSubmittingComment ? "Mengirim..." : "Kirim Komentar"}
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 sm:p-6 mb-6 sm:mb-8">
                  <h4 className="font-semibold text-amber-800 mb-2">
                    Komentar dinonaktifkan
                  </h4>
                  <p className="text-amber-700 text-sm">
                    Penulis menonaktifkan kolom komentar untuk artikel ini.
                  </p>
                </div>
              )}

              <div className="space-y-4">
                <h5 className="font-semibold text-gray-900 text-base sm:text-lg mb-3 sm:mb-4 border-b border-gray-200 pb-2 sm:pb-3">
                  Semua Komentar ({commentCountDisplay})
                </h5>

                {comments.length > 0 ? (
                  comments.map((comment) => renderComment(comment))
                ) : (
                  <div className="text-center py-8 sm:py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                    <MessageCircle className="w-8 h-8 sm:w-12 sm:h-12 mx-auto mb-3 sm:mb-4 text-gray-400" />
                    <h4 className="text-base sm:text-lg font-semibold text-gray-600 mb-2">
                      Belum Ada Komentar
                    </h4>
                    <p className="text-gray-500 max-w-md mx-auto text-sm sm:text-base">
                      Jadilah yang pertama memulai diskusi tentang artikel ini.
                    </p>
                  </div>
                )}

                {hasMoreComments && (
                  <div className="text-center mt-4 sm:mt-6 pt-3 sm:pt-4 border-t border-gray-200">
                    <Button
                      variant="outline"
                      disabled={isCommentsLoading}
                      onClick={handleLoadMoreComments}
                      className="text-gray-600 border-gray-300 hover:bg-gray-50 px-6 sm:px-8 py-2 text-sm"
                    >
                      {isCommentsLoading
                        ? "Memuat..."
                        : "Muat Lebih Banyak Komentar"}
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="mt-16 bg-gradient-to-br from-gray-50 to-blue-50/30 rounded-2xl p-8">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-gray-900 mb-4 flex items-center justify-center">
              <BookOpen className="w-8 h-8 mr-3" style={{ color: "#73b4f5" }} />
              Artikel Terkait
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Jelajahi artikel-artikel menarik lainnya yang mungkin Anda sukai.
              Temukan wawasan baru dan perkaya pengetahuan Anda.
            </p>
          </div>

          {isFetchingRelated ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="animate-pulse space-y-4">
                  <div className="h-48 bg-gray-200 rounded-lg" />
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : relatedArticles.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {relatedArticles.map((relatedArticle) => (
                  <Card
                    key={relatedArticle.id}
                    className="group overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 bg-white/80 backdrop-blur-sm"
                  >
                    <Link href={`/articles/${relatedArticle.slug}`}>
                      <div className="relative aspect-video overflow-hidden">
                        <img
                          src={getThumbnail(relatedArticle)}
                          alt={getThumbnailAlt(relatedArticle)}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors duration-300" />
                        {relatedArticle.isFeatured && (
                          <div className="absolute top-3 right-3">
                            <Badge
                              className="text-white border-0 shadow-lg"
                              style={{ backgroundColor: "#73b4f5" }}
                            >
                              ⭐ Featured
                            </Badge>
                          </div>
                        )}
                      </div>
                      <CardContent className="p-6">
                        <div className="mb-3">
                          {relatedArticle.category && (
                            <Badge
                              variant="outline"
                              className="text-xs font-medium"
                              style={{
                                color: "#73b4f5",
                                borderColor: "#73b4f5",
                              }}
                            >
                              {relatedArticle.category}
                            </Badge>
                          )}
                        </div>

                        <h3 className="font-bold text-gray-900 mb-3 line-clamp-2 text-lg group-hover:text-[#73b4f5] transition-colors duration-300">
                          {relatedArticle.title}
                        </h3>

                        {relatedArticle.excerpt && (
                          <p className="text-gray-600 text-sm mb-4 line-clamp-3 leading-relaxed">
                            {relatedArticle.excerpt}
                          </p>
                        )}

                        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <Avatar className="h-7 w-7 bg-muted">
                              {relatedArticle.author?.avatar ? (
                                <AvatarImage
                                  src={relatedArticle.author.avatar}
                                  alt={relatedArticle.author.name ?? "Author"}
                                  referrerPolicy="no-referrer"
                                  className="object-cover"
                                />
                              ) : (
                                <AvatarFallback className="text-[10px] font-semibold">
                                  {getInitials(relatedArticle.author?.name)}
                                </AvatarFallback>
                              )}
                            </Avatar>
                            <span>
                              {relatedArticle.author?.name || "Tim HostPro"}
                            </span>
                          </div>
                          <div
                            className="flex items-center text-xs font-medium"
                            style={{ color: "#73b4f5" }}
                          >
                            Baca Selengkapnya
                            <ArrowRight className="w-3 h-3 ml-1 group-hover:translate-x-1 transition-transform duration-300" />
                          </div>
                        </div>
                      </CardContent>
                    </Link>
                  </Card>
                ))}
              </div>

              <div className="text-center mt-10">
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-2 hover:bg-[#73b4f5] hover:text-white hover:border-[#73b4f5] transition-all duration-300 px-8 py-3"
                  style={{ color: "#73b4f5", borderColor: "#73b4f5" }}
                >
                  <Link href="/articles" className="flex items-center">
                    <BookOpen className="w-5 h-5 mr-2" />
                    Jelajahi Semua Artikel
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Link>
                </Button>
              </div>
            </>
          ) : (
            <div className="text-center py-12">
              <BookOpen className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-semibold text-gray-600 mb-2">
                Belum Ada Artikel Terkait
              </h3>
              <p className="text-gray-500 mb-6">
                Artikel terkait akan muncul di sini seiring dengan bertambahnya
                konten.
              </p>
              <Button
                asChild
                className="text-white hover:opacity-90"
                style={{ backgroundColor: "#73b4f5" }}
              >
                <Link href="/articles" className="flex items-center">
                  <BookOpen className="w-4 h-4 mr-2" />
                  Lihat Semua Artikel
                </Link>
              </Button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
