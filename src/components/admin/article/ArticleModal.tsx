"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  CalendarClock,
  CalendarDays,
  Image as ImageIcon,
  Loader2,
  Plus,
  Upload,
  X,
} from "lucide-react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import type {
  AdminArticlePayload,
  AdminArticleRecord,
  AdminArticleStatus,
} from "@/lib/api/admin/articles";

export interface ArticleModalSubmitResult {
  payload: AdminArticlePayload;
  thumbnailFile?: File | null;
  removeThumbnail?: boolean;
}

interface ArticleModalProps {
  isOpen: boolean;
  mode: "create" | "edit";
  article?: AdminArticleRecord | null;
  categories?: string[];
  isLoading?: boolean;
  isSaving?: boolean;
  onClose: () => void;
  onSubmit: (result: ArticleModalSubmitResult) => Promise<void> | void;
}

const DEFAULT_CATEGORIES = [
  "Public Speaking",
  "Perencanaan Acara",
  "Pemasaran",
  "Teknologi",
  "Bisnis",
  "Tips & Trik",
];

const EMPTY_CATEGORY_VALUE = "__none";

const STATUS_OPTIONS: Array<{ value: AdminArticleStatus; label: string }> = [
  { value: "DRAFT", label: "Draft" },
  { value: "SCHEDULED", label: "Terjadwal" },
  { value: "PUBLISHED", label: "Terbit" },
  { value: "ARCHIVED", label: "Diarsipkan" },
];

const MAX_TAGS = 12;
const MAX_KEYWORDS = 20;

const tagSchema = z
  .string()
  .trim()
  .min(1, "Tag tidak boleh kosong")
  .max(40, "Tag maksimal 40 karakter")
  .regex(
    /^[a-zA-Z0-9\s-]+$/,
    "Tag hanya boleh berisi huruf, angka, spasi, dan tanda -"
  );

const optionalLimitedString = (max: number, message: string) =>
  z.union([z.string().trim().max(max, message), z.literal("")]);

const optionalUrlString = z.union([
  z.string().trim().url("URL tidak valid").max(500, "URL terlalu panjang"),
  z.literal(""),
]);

const optionalDateTimeString = z.union([
  z
    .string()
    .trim()
    .refine((value) => !Number.isNaN(Date.parse(value)), {
      message: "Format tanggal tidak valid",
    }),
  z.literal(""),
]);

const articleFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(5, "Judul minimal 5 karakter")
      .max(180, "Judul maksimal 180 karakter"),
    excerpt: optionalLimitedString(320, "Excerpt maksimal 320 karakter"),
    content: z.string().trim().min(20, "Konten minimal 20 karakter"),
    category: optionalLimitedString(80, "Kategori maksimal 80 karakter"),
    tags: z.array(tagSchema).max(MAX_TAGS, `Tag maksimal ${MAX_TAGS} item`),
    metaTitle: optionalLimitedString(180, "Meta title maksimal 180 karakter"),
    metaDescription: optionalLimitedString(
      320,
      "Meta description maksimal 320 karakter"
    ),
    metaKeywords: z
      .array(tagSchema)
      .max(MAX_KEYWORDS, `Keyword SEO maksimal ${MAX_KEYWORDS} item`),
    isFeatured: z.boolean(),
    allowComments: z.boolean(),
    status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"]),
    scheduledAt: optionalDateTimeString,
    publishedAt: optionalDateTimeString,
    thumbnail: z.union([
      z.string().trim().url("URL thumbnail tidak valid"),
      z.literal(""),
    ]),
    thumbnailPublicId: z.union([
      z.string().trim().max(255, "Public ID terlalu panjang"),
      z.literal(""),
    ]),
    thumbnailAlt: optionalLimitedString(120, "Alt text maksimal 120 karakter"),
  })
  .superRefine((data, ctx) => {
    if (data.status === "SCHEDULED" && !data.scheduledAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Tanggal terjadwal diperlukan",
        path: ["scheduledAt"],
      });
    }

    const uniqueTags = new Set(data.tags);
    if (uniqueTags.size !== data.tags.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Tag tidak boleh duplikat",
        path: ["tags"],
      });
    }

    const uniqueKeywords = new Set(data.metaKeywords);
    if (uniqueKeywords.size !== data.metaKeywords.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Keyword SEO tidak boleh duplikat",
        path: ["metaKeywords"],
      });
    }
  });

type ArticleFormValues = z.infer<typeof articleFormSchema>;

const DEFAULT_FORM_VALUES: ArticleFormValues = {
  title: "",
  excerpt: "",
  content: "",
  category: "",
  tags: [],
  metaTitle: "",
  metaDescription: "",
  metaKeywords: [],
  isFeatured: false,
  allowComments: true,
  status: "DRAFT",
  scheduledAt: "",
  publishedAt: "",
  thumbnail: "",
  thumbnailPublicId: "",
  thumbnailAlt: "",
};

const toDateTimeLocalValue = (value?: string | null): string => {
  if (!value) return "";
  const date = new Date(value);
  const tzOffset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - tzOffset * 60_000);
  return local.toISOString().slice(0, 16);
};

const toISOStringOrUndefined = (value?: string): string | undefined => {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString();
};

const resolveOptionalField = (
  value: string,
  options: { allowEmptyOnUpdate?: boolean } = {}
): string | undefined => {
  const normalized = value.trim();
  if (!normalized) {
    return options.allowEmptyOnUpdate ? "" : undefined;
  }
  return normalized;
};

export default function ArticleModal({
  isOpen,
  mode,
  article,
  categories,
  isLoading = false,
  isSaving = false,
  onClose,
  onSubmit,
}: ArticleModalProps) {
  const form = useForm<ArticleFormValues>({
    resolver: zodResolver(articleFormSchema),
    defaultValues: DEFAULT_FORM_VALUES,
    mode: "onChange",
  });
  const [tagInput, setTagInput] = useState("");
  const [metaKeywordInput, setMetaKeywordInput] = useState("");
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [removeThumbnail, setRemoveThumbnail] = useState(false);
  const [showSeoFields, setShowSeoFields] = useState(false);
  const [internalSubmitting, setInternalSubmitting] = useState(false);
  const objectUrlRef = useRef<string | null>(null);

  const availableCategories = useMemo(() => {
    if (categories && categories.length > 0) {
      return Array.from(new Set(categories.concat(DEFAULT_CATEGORIES)));
    }
    return DEFAULT_CATEGORIES;
  }, [categories]);

  const status = form.watch("status");
  const isScheduled = status === "SCHEDULED";
  const isPublished = status === "PUBLISHED";
  const isDisabled = internalSubmitting || isSaving;

  const thumbnailValue = form.watch("thumbnail");
  const scheduledAtValue = form.watch("scheduledAt");
  const hasThumbnail = useMemo(() => {
    if (thumbnailFile) return true;
    if (removeThumbnail) return false;
    return Boolean(thumbnailValue);
  }, [thumbnailFile, removeThumbnail, thumbnailValue]);

  const cleanupObjectUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      cleanupObjectUrl();
      setThumbnailFile(null);
      setThumbnailPreview(null);
      setRemoveThumbnail(false);
      setTagInput("");
      setMetaKeywordInput("");
      setShowSeoFields(false);
      form.reset(DEFAULT_FORM_VALUES, {
        keepDirty: false,
        keepTouched: false,
        keepErrors: false,
      });
      return;
    }

    if (mode === "edit" && article) {
      cleanupObjectUrl();
      form.reset(
        {
          title: article.title ?? "",
          excerpt: article.excerpt ?? "",
          content: article.content ?? "",
          category: article.category ?? "",
          tags: article.tags ?? [],
          metaTitle: article.metaTitle ?? "",
          metaDescription: article.metaDescription ?? "",
          metaKeywords: article.metaKeywords ?? [],
          isFeatured: article.isFeatured ?? false,
          allowComments: article.allowComments ?? true,
          status: article.status ?? "DRAFT",
          scheduledAt: article.scheduledAt
            ? toDateTimeLocalValue(article.scheduledAt)
            : "",
          publishedAt: article.publishedAt
            ? toDateTimeLocalValue(article.publishedAt)
            : "",
          thumbnail: article.thumbnail ?? "",
          thumbnailPublicId: article.thumbnailPublicId ?? "",
          thumbnailAlt: article.thumbnailAlt ?? "",
        },
        {
          keepDirty: false,
          keepTouched: false,
          keepErrors: false,
        }
      );
      setThumbnailPreview(article.thumbnail ?? null);
      setThumbnailFile(null);
      setRemoveThumbnail(false);
      setTagInput("");
      setMetaKeywordInput("");
      setShowSeoFields(
        Boolean(
          article.metaTitle ||
            article.metaDescription ||
            (article.metaKeywords?.length || 0) > 0
        )
      );
    }

    if (mode === "create") {
      cleanupObjectUrl();
      form.reset(DEFAULT_FORM_VALUES, {
        keepDirty: false,
        keepTouched: false,
        keepErrors: false,
      });
      setThumbnailPreview(null);
      setThumbnailFile(null);
      setRemoveThumbnail(false);
      setTagInput("");
      setMetaKeywordInput("");
      setShowSeoFields(false);
    }
  }, [article, isOpen, mode, cleanupObjectUrl, form]);

  useEffect(() => () => cleanupObjectUrl(), [cleanupObjectUrl]);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      if (isDisabled) return;
      onClose();
    }
  };

  const handleStatusChange = (status: AdminArticleStatus) => {
    form.setValue("status", status, {
      shouldDirty: true,
      shouldValidate: true,
    });
    if (status !== "SCHEDULED") {
      form.setValue("scheduledAt", "", {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
    if (status !== "PUBLISHED") {
      form.setValue("publishedAt", "", {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  };

  const addTag = () => {
    const trimmed = tagInput.trim();
    if (!trimmed) return;
    const currentTags = form.getValues("tags");
    if (currentTags.includes(trimmed)) {
      setTagInput("");
      return;
    }
    form.setValue("tags", [...currentTags, trimmed], {
      shouldDirty: true,
      shouldValidate: true,
    });
    setTagInput("");
  };

  const removeTag = (tag: string) => {
    const currentTags = form.getValues("tags");
    form.setValue(
      "tags",
      currentTags.filter((item) => item !== tag),
      { shouldDirty: true, shouldValidate: true }
    );
  };

  const addMetaKeyword = () => {
    const trimmed = metaKeywordInput.trim();
    if (!trimmed) return;
    const currentKeywords = form.getValues("metaKeywords");
    if (currentKeywords.includes(trimmed)) {
      setMetaKeywordInput("");
      return;
    }
    form.setValue("metaKeywords", [...currentKeywords, trimmed], {
      shouldDirty: true,
      shouldValidate: true,
    });
    setMetaKeywordInput("");
  };

  const removeMetaKeyword = (keyword: string) => {
    const currentKeywords = form.getValues("metaKeywords");
    form.setValue(
      "metaKeywords",
      currentKeywords.filter((item) => item !== keyword),
      { shouldDirty: true, shouldValidate: true }
    );
  };

  const handleThumbnailChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    cleanupObjectUrl();
    const objectUrl = URL.createObjectURL(file);
    objectUrlRef.current = objectUrl;
    setThumbnailPreview(objectUrl);
    setThumbnailFile(file);
    setRemoveThumbnail(false);
    form.setValue("thumbnail", "", {
      shouldDirty: true,
      shouldValidate: true,
    });
    form.setValue("thumbnailPublicId", "", {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const handleThumbnailRemove = () => {
    cleanupObjectUrl();
    setThumbnailPreview(null);
    setThumbnailFile(null);
    setRemoveThumbnail(true);
    form.setValue("thumbnail", "", {
      shouldDirty: true,
      shouldValidate: true,
    });
    form.setValue("thumbnailPublicId", "", {
      shouldDirty: true,
      shouldValidate: true,
    });
  };
  const submitForm = form.handleSubmit(async (values) => {
    if (isDisabled) return;

    const payload: AdminArticlePayload = {
      title: values.title.trim(),
      content: values.content.trim(),
      excerpt: resolveOptionalField(values.excerpt ?? "", {
        allowEmptyOnUpdate: mode === "edit",
      }),
      category: resolveOptionalField(values.category ?? "", {
        allowEmptyOnUpdate: mode === "edit",
      }),
      tags: values.tags,
      metaTitle: resolveOptionalField(values.metaTitle ?? "", {
        allowEmptyOnUpdate: mode === "edit",
      }),
      metaDescription: resolveOptionalField(values.metaDescription ?? "", {
        allowEmptyOnUpdate: mode === "edit",
      }),
      metaKeywords: values.metaKeywords,
      isFeatured: values.isFeatured,
      allowComments: values.allowComments,
      status: values.status,
      thumbnail: removeThumbnail
        ? undefined
        : values.thumbnail.trim() || undefined,
      thumbnailPublicId: removeThumbnail
        ? undefined
        : values.thumbnailPublicId.trim() || undefined,
      thumbnailAlt: resolveOptionalField(values.thumbnailAlt ?? "", {
        allowEmptyOnUpdate: mode === "edit",
      }),
    };

    if (values.status === "SCHEDULED") {
      const scheduledAt = toISOStringOrUndefined(
        values.scheduledAt || undefined
      );
      if (scheduledAt) {
        payload.scheduledAt = scheduledAt;
      }
    }

    if (values.status === "PUBLISHED") {
      const publishedAt =
        toISOStringOrUndefined(values.publishedAt || undefined) ??
        new Date().toISOString();
      payload.publishedAt = publishedAt;
    }

    const result: ArticleModalSubmitResult = {
      payload,
      thumbnailFile,
      removeThumbnail,
    };

    setInternalSubmitting(true);
    try {
      await onSubmit(result);
      onClose();
    } finally {
      setInternalSubmitting(false);
    }
  });

  const canSubmit =
    form.formState.isValid &&
    (!isScheduled || Boolean(scheduledAtValue)) &&
    (mode !== "create" || hasThumbnail) &&
    !isDisabled;

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            {mode === "create" ? "Buat Artikel Baru" : "Edit Artikel"}
          </DialogTitle>
        </DialogHeader>

        {isLoading && mode === "edit" && !article ? (
          <div className="flex h-72 items-center justify-center">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-primary" />
            <span className="text-sm text-muted-foreground">
              Memuat detail artikel...
            </span>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={submitForm} className="space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Judul *</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            disabled={isDisabled}
                            placeholder="Masukkan judul artikel..."
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="excerpt"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Ringkasan</FormLabel>
                        <FormControl>
                          <Textarea
                            {...field}
                            rows={3}
                            disabled={isDisabled}
                            placeholder="Deskripsi singkat artikel..."
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="content"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Konten *</FormLabel>
                        <FormControl>
                          <Textarea
                            {...field}
                            rows={12}
                            disabled={isDisabled}
                            placeholder="Tulis konten artikel di sini..."
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="tags"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tag</FormLabel>
                        <div className="mt-2 space-y-2">
                          <div className="flex flex-wrap gap-2">
                            {(field.value ?? []).map((tag) => (
                              <Badge
                                key={tag}
                                variant="secondary"
                                className="flex items-center gap-1"
                              >
                                {tag}
                                <button
                                  type="button"
                                  onClick={() => removeTag(tag)}
                                  className="inline-flex items-center justify-center"
                                  disabled={isDisabled}
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </Badge>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <Input
                              value={tagInput}
                              onChange={(event) =>
                                setTagInput(event.target.value)
                              }
                              onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                  event.preventDefault();
                                  addTag();
                                }
                              }}
                              placeholder="Tambah tag dan tekan Enter..."
                              disabled={isDisabled}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              onClick={addTag}
                              disabled={!tagInput.trim() || isDisabled}
                            >
                              <Plus className="mr-2 h-4 w-4" />
                              Tambah
                            </Button>
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="space-y-4">
                  <div>
                    <Label>Gambar Utama {mode === "create" ? "*" : ""}</Label>
                    {thumbnailPreview ? (
                      <div className="relative mt-2 overflow-hidden rounded-lg border">
                        <img
                          src={thumbnailPreview}
                          alt="Preview thumbnail"
                          className="h-48 w-full object-cover"
                        />
                        <div className="absolute right-3 top-3 flex gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              document
                                .getElementById("thumbnail-upload")
                                ?.click()
                            }
                            disabled={isDisabled}
                          >
                            <Upload className="mr-2 h-4 w-4" />
                            Ganti
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            onClick={handleThumbnailRemove}
                            disabled={isDisabled}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <label
                        htmlFor="thumbnail-upload"
                        className="mt-2 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-muted-foreground/50 p-8 text-center text-muted-foreground transition hover:border-primary hover:text-primary"
                      >
                        <ImageIcon className="h-12 w-12" />
                        <div className="text-sm font-medium">
                          Klik untuk unggah thumbnail
                        </div>
                        <div className="text-xs text-muted-foreground">
                          PNG, JPG, atau JPEG maksimal 5MB
                        </div>
                      </label>
                    )}
                    <Input
                      id="thumbnail-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleThumbnailChange}
                      className="hidden"
                      disabled={isDisabled}
                    />
                    {mode === "create" && !hasThumbnail && (
                      <p className="mt-2 text-sm text-destructive">
                        Thumbnail wajib diunggah untuk artikel baru.
                      </p>
                    )}
                  </div>

                  <FormField
                    control={form.control}
                    name="thumbnailAlt"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Alt Text Gambar</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            disabled={isDisabled}
                            placeholder="Deskripsi singkat untuk gambar"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Kategori</FormLabel>
                        <Select
                          value={
                            field.value ? field.value : EMPTY_CATEGORY_VALUE
                          }
                          onValueChange={(value) =>
                            field.onChange(
                              value === EMPTY_CATEGORY_VALUE ? "" : value
                            )
                          }
                          disabled={isDisabled}
                        >
                          <FormControl>
                            <SelectTrigger className="mt-1">
                              <SelectValue placeholder="Pilih kategori..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value={EMPTY_CATEGORY_VALUE}>
                              <span className="text-muted-foreground">
                                Tanpa kategori
                              </span>
                            </SelectItem>
                            {availableCategories.map((categoryOption) => (
                              <SelectItem
                                key={categoryOption}
                                value={categoryOption}
                              >
                                {categoryOption}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status *</FormLabel>
                        <Select
                          value={field.value}
                          onValueChange={(value) =>
                            handleStatusChange(value as AdminArticleStatus)
                          }
                          disabled={isDisabled}
                        >
                          <FormControl>
                            <SelectTrigger className="mt-1">
                              <SelectValue placeholder="Pilih status..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {STATUS_OPTIONS.map((option) => (
                              <SelectItem
                                key={option.value}
                                value={option.value}
                              >
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {isScheduled && (
                    <div>
                      <Label
                        htmlFor="scheduledAt"
                        className="flex items-center gap-2"
                      >
                        <CalendarClock className="h-4 w-4" />
                        Jadwalkan Publikasi
                      </Label>
                      <FormField
                        control={form.control}
                        name="scheduledAt"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                {...field}
                                id="scheduledAt"
                                type="datetime-local"
                                min={toDateTimeLocalValue(
                                  new Date().toISOString()
                                )}
                                disabled={isDisabled}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}

                  {isPublished && (
                    <div>
                      <Label
                        htmlFor="publishedAt"
                        className="flex items-center gap-2"
                      >
                        <CalendarDays className="h-4 w-4" />
                        Tanggal Publikasi
                      </Label>
                      <FormField
                        control={form.control}
                        name="publishedAt"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                {...field}
                                id="publishedAt"
                                type="datetime-local"
                                disabled={isDisabled}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}

                  <FormField
                    control={form.control}
                    name="isFeatured"
                    render={({ field }) => (
                      <div className="flex items-center justify-between rounded-lg border p-4">
                        <div>
                          <Label className="flex items-center gap-2 text-sm">
                            <span>Artikel Unggulan</span>
                          </Label>
                          <p className="text-xs text-muted-foreground">
                            Tampilkan artikel pada daftar unggulan halaman
                            utama.
                          </p>
                        </div>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={isDisabled}
                        />
                      </div>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="allowComments"
                    render={({ field }) => (
                      <div className="flex items-center justify-between rounded-lg border p-4">
                        <div>
                          <Label className="flex items-center gap-2 text-sm">
                            <span>Izinkan Komentar</span>
                          </Label>
                          <p className="text-xs text-muted-foreground">
                            Pengguna dapat meninggalkan komentar pada artikel
                            ini.
                          </p>
                        </div>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={isDisabled}
                        />
                      </div>
                    )}
                  />

                  <div className="rounded-lg border p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h4 className="text-sm font-semibold">
                          Pengaturan SEO
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          Optimalkan hasil pencarian mesin pencari.
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowSeoFields((value) => !value)}
                      >
                        {showSeoFields ? "Sembunyikan" : "Tampilkan"}
                      </Button>
                    </div>

                    {showSeoFields && (
                      <div className="mt-4 space-y-3">
                        <FormField
                          control={form.control}
                          name="metaTitle"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Meta Title</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  disabled={isDisabled}
                                  placeholder="Judul untuk SEO"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="metaDescription"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Meta Description</FormLabel>
                              <FormControl>
                                <Textarea
                                  {...field}
                                  rows={3}
                                  disabled={isDisabled}
                                  placeholder="Ringkasan singkat untuk SEO"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="metaKeywords"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Keyword SEO</FormLabel>
                              <div className="mt-2 space-y-2">
                                <div className="flex flex-wrap gap-2">
                                  {(field.value ?? []).map((keyword) => (
                                    <Badge
                                      key={keyword}
                                      variant="outline"
                                      className="flex items-center gap-1"
                                    >
                                      {keyword}
                                      <button
                                        type="button"
                                        onClick={() =>
                                          removeMetaKeyword(keyword)
                                        }
                                        className="inline-flex items-center justify-center"
                                        disabled={isDisabled}
                                      >
                                        <X className="h-3 w-3" />
                                      </button>
                                    </Badge>
                                  ))}
                                </div>
                                <div className="flex gap-2">
                                  <Input
                                    value={metaKeywordInput}
                                    onChange={(event) =>
                                      setMetaKeywordInput(event.target.value)
                                    }
                                    onKeyDown={(event) => {
                                      if (event.key === "Enter") {
                                        event.preventDefault();
                                        addMetaKeyword();
                                      }
                                    }}
                                    placeholder="Tambah keyword dan tekan Enter..."
                                    disabled={isDisabled}
                                  />
                                  <Button
                                    type="button"
                                    variant="outline"
                                    onClick={addMetaKeyword}
                                    disabled={
                                      !metaKeywordInput.trim() || isDisabled
                                    }
                                  >
                                    <Plus className="mr-2 h-4 w-4" />
                                    Tambah
                                  </Button>
                                </div>
                              </div>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    )}
                  </div>

                  {mode === "edit" && article && (
                    <div className="rounded-lg border p-4">
                      <h4 className="text-sm font-semibold">
                        Statistik Artikel
                      </h4>
                      <dl className="mt-3 grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <dt className="text-muted-foreground">Dilihat</dt>
                          <dd className="font-semibold">
                            {article.viewCount?.toLocaleString() ?? 0}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Suka</dt>
                          <dd className="font-semibold">
                            {article.likeCount?.toLocaleString() ?? 0}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Komentar</dt>
                          <dd className="font-semibold">
                            {article.commentCount?.toLocaleString() ?? 0}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Dibagikan</dt>
                          <dd className="font-semibold">
                            {article.shareCount?.toLocaleString() ?? 0}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  disabled={isDisabled}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={!canSubmit}
                  className="text-white"
                  style={{ backgroundColor: "#73b4f5" }}
                >
                  {(isSaving || internalSubmitting) && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {mode === "create" ? "Publikasikan" : "Simpan Perubahan"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
