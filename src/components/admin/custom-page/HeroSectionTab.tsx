"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  ArrowDown,
  ArrowUp,
  ArrowRight,
  Globe,
  Loader2,
  Play,
  Plus,
  RefreshCcw,
  Save,
  Sparkles,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  HeroSection,
  HeroSlide,
  HeroContentPayload,
  customPageApi,
} from "@/lib/api/custom-page";

interface HeroSectionTabProps {
  isEditing: boolean;
}

interface HeroContentFormState {
  title: string;
  subtitle: string;
  rating: string;
  ratingLabel: string;
}

const sanitizeString = (value: string | null | undefined): string => {
  if (!value) {
    return "";
  }
  return value;
};

const sortSlides = (slides: HeroSlide[]): HeroSlide[] => {
  return [...slides].sort((a, b) => a.order - b.order);
};

const HERO_PREVIEW_FALLBACK_IMAGE = "/images/hero/1.jpg";

const HERO_PREVIEW_GALLERY = [
  { src: "images/feature/5.jpg", alt: "Preview gallery 1" },
  { src: "images/feature/8.jpg", alt: "Preview gallery 2" },
  { src: "images/feature/7.jpg", alt: "Preview gallery 3" },
  { src: "images/feature/12.jpg", alt: "Preview gallery 4" },
  { src: "images/feature/11.jpg", alt: "Preview gallery 5" },
];

const HERO_PREVIEW_BADGE_TEXT = "Platform #1 untuk MC & EO Profesional";
const HERO_PREVIEW_RATING_FALLBACK_VALUE = "4.9/5";
const HERO_PREVIEW_RATING_FALLBACK_LABEL = "Berdasarkan 200+ review";

const parseRatingValue = (
  value: string | number | null | undefined
): number | null => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const numeric = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(numeric)) {
    return null;
  }

  return numeric;
};

const buildRatingCopy = (
  ratingValue: string | number | null | undefined,
  ratingLabel: string | null | undefined
): string => {
  const parsedRating = parseRatingValue(ratingValue);
  const baseValue =
    parsedRating !== null
      ? `${parsedRating.toFixed(1)}/5`
      : HERO_PREVIEW_RATING_FALLBACK_VALUE;
  const label = ratingLabel?.trim() || HERO_PREVIEW_RATING_FALLBACK_LABEL;
  return `${baseValue} ${label}`;
};

interface HeroPreviewProps {
  title: string;
  subtitle: string;
  ratingCopy: string;
  backgroundImage: string | null;
  galleryImages: Array<{ src: string; alt: string }>;
}

const HeroPreview = ({
  title,
  subtitle,
  ratingCopy,
  backgroundImage,
  galleryImages,
}: HeroPreviewProps) => {
  const displayTitle = title.trim() || "Custom Page Management";
  const displaySubtitle =
    subtitle.trim() ||
    "Kelola konten landing page HostPro dengan mudah dan profesional. Customize setiap bagian untuk menciptakan pengalaman yang menarik bagi pengunjung.";
  const backgroundUrl = backgroundImage || HERO_PREVIEW_FALLBACK_IMAGE;

  const previewGallery = galleryImages.length
    ? galleryImages
    : HERO_PREVIEW_GALLERY;

  return (
    <div className="relative overflow-hidden rounded-2xl min-h-[360px] md:h-[360px] bg-gray-900 text-white shadow-xl">
      <img
        src={backgroundUrl}
        alt="Hero preview background"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/20" />
      <div className="absolute inset-0 bg-[#73b4f5]/20" />
      <div className="relative h-full flex flex-col md:flex-row gap-6 p-6 md:p-8">
        <div className="w-full md:flex-1 flex flex-col justify-center space-y-5">
          <Badge className="w-fit bg-white/15 border border-white/30 text-white text-xs md:text-sm backdrop-blur-md px-3 py-1">
            <Sparkles className="mr-2 h-4 w-4 text-yellow-300" />
            {HERO_PREVIEW_BADGE_TEXT}
          </Badge>
          <h3 className="text-3xl md:text-4xl font-bold leading-tight drop-shadow-md">
            {displayTitle}
          </h3>
          <p className="text-sm md:text-base text-blue-100/90 leading-relaxed max-w-xl">
            {displaySubtitle}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
            <Button className="w-full sm:w-auto bg-[#73b4f5] hover:bg-[#5fa5f0] text-white font-semibold px-6 py-5">
              <ArrowRight className="mr-2 h-4 w-4" /> Mulai Booking
            </Button>
            <Button
              variant="outline"
              className="w-full sm:w-auto bg-white/15 border-white/60 text-white font-medium hover:bg-white/25 hover:border-white px-6 py-5"
            >
              <Play className="mr-2 h-4 w-4" /> Lihat Kelas
            </Button>
          </div>
          <div className="inline-flex items-center bg-white/15 backdrop-blur-md rounded-full px-4 py-2 w-fit">
            <div className="flex items-center space-x-1">
              {[...Array(5)].map((_, index) => (
                <Star
                  key={index}
                  className="h-4 w-4 text-yellow-400 fill-current"
                />
              ))}
            </div>
            <span className="ml-3 text-xs md:text-sm text-blue-100 font-medium">
              {ratingCopy}
            </span>
          </div>
        </div>
        <div className="w-full md:flex-[0.9] flex items-center justify-center mt-6 md:mt-0">
          <div className="grid grid-cols-2 sm:grid-cols-2 gap-3 w-full">
            {previewGallery.map((photo, index) => (
              <div
                key={`${photo.src}-${index}`}
                className="relative overflow-hidden rounded-xl aspect-[4/3] shadow-lg border border-white/10"
              >
                <img
                  src={photo.src}
                  alt={photo.alt}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-black/20 opacity-0 transition-opacity duration-200 hover:opacity-100" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export function HeroSectionTab({ isEditing }: HeroSectionTabProps) {
  const { toast } = useToast();

  const [hero, setHero] = useState<HeroSection | null>(null);
  const [formState, setFormState] = useState<HeroContentFormState>(() => ({
    title: "",
    subtitle: "",
    rating: "",
    ratingLabel: "",
  }));
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSavingContent, setIsSavingContent] = useState(false);
  const [isUploadingSlide, setIsUploadingSlide] = useState(false);
  const [busySlideIds, setBusySlideIds] = useState<Set<string>>(new Set());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const slides = useMemo(() => {
    if (!hero) return [] as HeroSlide[];
    return sortSlides(hero.slides);
  }, [hero]);

  const galleryImages = useMemo(() => {
    if (!hero || !hero.gallery) {
      return [] as Array<{ src: string; alt: string }>;
    }

    return hero.gallery
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((item, index) => ({
        src: item.imageUrl,
        alt: `Gallery hero ${index + 1}`,
      }));
  }, [hero]);

  const syncFormWithHero = useCallback((data: HeroSection | null) => {
    if (!data) {
      setFormState({
        title: "",
        subtitle: "",
        rating: "",
        ratingLabel: "",
      });
      return;
    }

    setFormState({
      title: sanitizeString(data.title),
      subtitle: sanitizeString(data.subtitle),
      rating:
        data.rating !== null && data.rating !== undefined
          ? String(Number(data.rating))
          : "",
      ratingLabel: sanitizeString(data.ratingLabel),
    });
  }, []);

  const loadHero = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const data = await customPageApi.getHeroSection();
      setHero(data);
      syncFormWithHero(data);
    } catch (error) {
      const description =
        error instanceof Error ? error.message : "Gagal memuat hero section";
      setErrorMessage(description);
      toast({
        variant: "destructive",
        title: "Tidak dapat memuat data hero",
        description,
      });
    } finally {
      setIsLoading(false);
    }
  }, [syncFormWithHero, toast]);

  useEffect(() => {
    void loadHero();
  }, [loadHero]);

  useEffect(() => {
    if (isEditing && hero) {
      syncFormWithHero(hero);
    }
  }, [hero, isEditing, syncFormWithHero]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const data = await customPageApi.getHeroSection();
      setHero(data);
      syncFormWithHero(data);
      toast({
        title: "Data terbaru dimuat",
        description: "Hero section berhasil diperbarui",
      });
    } catch (error) {
      const description =
        error instanceof Error ? error.message : "Tidak dapat memuat ulang";
      toast({
        variant: "destructive",
        title: "Gagal memuat ulang",
        description,
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const updateHeroState = (
    data: HeroSection,
    options: { preserveForm?: boolean } = {}
  ) => {
    setHero(data);
    if (options.preserveForm) {
      return;
    }
    syncFormWithHero(data);
  };

  const handleFieldChange = (
    field: keyof HeroContentFormState,
    value: string
  ) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveContent = async () => {
    if (isSavingContent) {
      return;
    }

    const trimmedTitle = formState.title.trim();
    const trimmedSubtitle = formState.subtitle.trim();
    const trimmedRatingLabel = formState.ratingLabel.trim();
    const ratingInput = formState.rating.trim();

    if (!trimmedTitle) {
      toast({
        variant: "destructive",
        title: "Judul wajib diisi",
        description: "Harap masukkan judul utama hero section.",
      });
      return;
    }

    const payload: HeroContentPayload = {};

    if (!hero || trimmedTitle !== hero.title) {
      payload.title = trimmedTitle;
    }

    const normalizedSubtitle = trimmedSubtitle || null;
    if (!hero || normalizedSubtitle !== (hero.subtitle ?? null)) {
      payload.subtitle = normalizedSubtitle;
    }

    const normalizedRatingLabel = trimmedRatingLabel || null;
    if (!hero || normalizedRatingLabel !== (hero.ratingLabel ?? null)) {
      payload.ratingLabel = normalizedRatingLabel;
    }

    if (ratingInput) {
      const ratingNumber = Number(ratingInput);
      if (Number.isNaN(ratingNumber)) {
        toast({
          variant: "destructive",
          title: "Format rating tidak valid",
          description: "Gunakan angka antara 0 - 5.",
        });
        return;
      }

      if (ratingNumber < 0 || ratingNumber > 5) {
        toast({
          variant: "destructive",
          title: "Rating di luar batas",
          description: "Nilai rating harus di antara 0 hingga 5.",
        });
        return;
      }

      if (
        !hero ||
        hero.rating === null ||
        Number(hero.rating) !== ratingNumber
      ) {
        payload.rating = ratingNumber;
      }
    }

    if (Object.keys(payload).length === 0) {
      toast({
        title: "Tidak ada perubahan",
        description: "Perbarui konten terlebih dahulu sebelum menyimpan.",
      });
      return;
    }

    setIsSavingContent(true);
    try {
      const updated = await customPageApi.updateHeroSection(payload);
      updateHeroState(updated);
      toast({
        title: "Hero section diperbarui",
        description: "Perubahan konten berhasil disimpan.",
      });
    } catch (error) {
      const description =
        error instanceof Error ? error.message : "Gagal memperbarui hero";
      toast({
        variant: "destructive",
        title: "Tidak dapat menyimpan",
        description,
      });
    } finally {
      setIsSavingContent(false);
    }
  };

  const handleUploadSlide = async (file: File | null) => {
    if (isUploadingSlide) {
      return;
    }

    if (!file) {
      return;
    }

    setIsUploadingSlide(true);
    try {
      const updated = await customPageApi.createHeroSlide({
        file,
        order: hero?.slides.length ?? 0,
      });
      updateHeroState(updated, { preserveForm: isEditing });
      toast({
        title: "Slide ditambahkan",
        description: "Gambar hero baru berhasil diunggah.",
      });
    } catch (error) {
      const description =
        error instanceof Error ? error.message : "Gagal menambahkan slide";
      toast({
        variant: "destructive",
        title: "Tidak dapat mengunggah slide",
        description,
      });
    } finally {
      setIsUploadingSlide(false);
      if (createInputRef.current) {
        createInputRef.current.value = "";
      }
    }
  };

  const updateBusySlide = (slideId: string, busy: boolean) => {
    setBusySlideIds((prev) => {
      const next = new Set(prev);
      if (busy) {
        next.add(slideId);
      } else {
        next.delete(slideId);
      }
      return next;
    });
  };

  const handleReplaceSlide = async (slideId: string, file: File | null) => {
    if (!file) return;

    updateBusySlide(slideId, true);
    try {
      const updated = await customPageApi.updateHeroSlide(slideId, {
        file,
      });
      updateHeroState(updated, { preserveForm: isEditing });
      toast({
        title: "Slide diperbarui",
        description: "Gambar slide berhasil diganti.",
      });
    } catch (error) {
      const description =
        error instanceof Error
          ? error.message
          : "Gagal memperbarui gambar slide";
      toast({
        variant: "destructive",
        title: "Tidak dapat mengganti gambar",
        description,
      });
    } finally {
      const ref = replaceInputRefs.current[slideId];
      if (ref) {
        ref.value = "";
      }
      updateBusySlide(slideId, false);
    }
  };

  const handleDeleteSlide = async (slideId: string) => {
    if (!hero) return;

    updateBusySlide(slideId, true);
    try {
      const updated = await customPageApi.deleteHeroSlide(slideId);
      updateHeroState(updated, { preserveForm: isEditing });
      toast({
        title: "Slide dihapus",
        description: "Gambar hero berhasil dihapus.",
      });
    } catch (error) {
      const description =
        error instanceof Error ? error.message : "Gagal menghapus slide";
      toast({
        variant: "destructive",
        title: "Tidak dapat menghapus slide",
        description,
      });
    } finally {
      updateBusySlide(slideId, false);
    }
  };

  const handleReorderSlide = async (
    slideId: string,
    direction: "up" | "down"
  ) => {
    if (!hero) return;

    const ordered = sortSlides(hero.slides);
    const index = ordered.findIndex((item) => item.id === slideId);
    const targetIndex = index + (direction === "up" ? -1 : 1);

    if (index < 0 || targetIndex < 0 || targetIndex >= ordered.length) {
      return;
    }

    const swapped = [...ordered];
    const temp = swapped[index];
    swapped[index] = swapped[targetIndex];
    swapped[targetIndex] = temp;

    const payload = swapped.map((slide, order) => ({
      id: slide.id,
      order,
    }));

    const involvedIds = [swapped[index].id, swapped[targetIndex].id];
    involvedIds.forEach((id) => updateBusySlide(id, true));

    try {
      const updated = await customPageApi.reorderHeroSlides(payload);
      updateHeroState(updated, { preserveForm: isEditing });
      toast({
        title: "Urutan diperbarui",
        description: "Posisi slide hero berhasil disesuaikan.",
      });
    } catch (error) {
      const description =
        error instanceof Error ? error.message : "Gagal mengubah urutan slide";
      toast({
        variant: "destructive",
        title: "Tidak dapat mengubah urutan",
        description,
      });
    } finally {
      involvedIds.forEach((id) => updateBusySlide(id, false));
    }
  };

  const renderLoading = () => (
    <div className="flex flex-col items-center justify-center py-12">
      <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
      <p className="mt-3 text-sm text-gray-600">Memuat hero section…</p>
    </div>
  );

  const renderError = () => (
    <div className="flex flex-col items-center justify-center py-12 space-y-3">
      <p className="text-sm text-red-600 text-center">
        {errorMessage ?? "Hero section tidak dapat dimuat"}
      </p>
      <Button onClick={() => void loadHero()} variant="outline">
        <RefreshCcw className="mr-2 h-4 w-4" /> Muat ulang
      </Button>
    </div>
  );

  const heroBackgroundPreview = useMemo(() => {
    if (slides.length > 0) {
      return slides[0]?.imageUrl;
    }
    return null;
  }, [slides]);

  const renderViewMode = () => {
    const ratingCopy = buildRatingCopy(
      hero?.rating ?? null,
      hero?.ratingLabel ?? null
    );

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg p-6 border border-gray-200 space-y-4">
            <div>
              <h3 className="font-semibold text-gray-900 mb-2 flex items-center">
                <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                Judul
              </h3>
              <p className="text-gray-700 text-lg font-medium">
                {hero?.title ?? "Belum diset"}
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 mb-2 flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                Subjudul
              </h3>
              <p className="text-gray-700">{hero?.subtitle ?? "Belum diset"}</p>
            </div>
            <div className="flex items-center space-x-4">
              <div>
                <h3 className="font-semibold text-gray-900 mb-2 flex items-center">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></div>
                  Rating
                </h3>
                <div className="text-gray-700">
                  {hero?.rating !== null && hero?.rating !== undefined
                    ? Number(hero.rating).toFixed(1)
                    : "-"}
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2 flex items-center">
                  <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                  Label Rating
                </h3>
                <div className="text-gray-700">
                  {hero?.ratingLabel ?? "Belum diset"}
                </div>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Preview</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={isRefreshing}
              >
                {isRefreshing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCcw className="mr-2 h-4 w-4" />
                )}
                Refresh
              </Button>
            </div>
            <HeroPreview
              title={hero?.title ?? ""}
              subtitle={hero?.subtitle ?? ""}
              ratingCopy={ratingCopy}
              backgroundImage={heroBackgroundPreview}
              galleryImages={galleryImages}
            />
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200">
          <div className="flex items-center justify-between p-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Slide Hero Aktif
              </h3>
              <p className="text-sm text-gray-600">
                Total {slides.length} slide ditampilkan pada landing page.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
            >
              {isRefreshing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <RefreshCcw className="mr-2 h-4 w-4" />
              )}
              Refresh
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-6 pt-0">
            {slides.length === 0 && (
              <div className="col-span-full text-center text-sm text-gray-500 py-8">
                Belum ada slide. Tambahkan gambar hero melalui mode edit.
              </div>
            )}
            {slides.map((slide) => (
              <div
                key={slide.id}
                className="border border-gray-200 rounded-lg overflow-hidden"
              >
                <div className="aspect-video bg-gray-200">
                  <img
                    src={slide.imageUrl}
                    alt="Hero slide"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-4 flex items-center justify-between">
                  <div>
                    <Badge variant="outline">Urutan {slide.order + 1}</Badge>
                    <p className="text-xs text-gray-500 mt-1">
                      Diperbarui {new Date(slide.updatedAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderEditMode = () => {
    const ratingValueInput =
      formState.rating.trim() !== "" ? formState.rating : hero?.rating ?? null;
    const ratingLabelInput =
      formState.ratingLabel.trim() !== ""
        ? formState.ratingLabel
        : hero?.ratingLabel ?? null;

    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-5">
            <div>
              <Label className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
                <Globe className="w-4 h-4 mr-2 text-blue-600" />
                Judul Utama
              </Label>
              <Input
                value={formState.title}
                onChange={(event) =>
                  handleFieldChange("title", event.target.value)
                }
                placeholder="Masukkan judul utama hero"
                className="h-12"
              />
            </div>
            <div>
              <Label className="text-sm font-semibold text-gray-700 mb-2">
                Deskripsi / Subjudul
              </Label>
              <Textarea
                value={formState.subtitle}
                onChange={(event) =>
                  handleFieldChange("subtitle", event.target.value)
                }
                rows={4}
                placeholder="Tambahkan deskripsi singkat"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-semibold text-gray-700 mb-2">
                  Rating (0-5)
                </Label>
                <Input
                  type="number"
                  step="0.1"
                  min={0}
                  max={5}
                  value={formState.rating}
                  onChange={(event) =>
                    handleFieldChange("rating", event.target.value)
                  }
                  placeholder="Contoh: 4.8"
                />
              </div>
              <div>
                <Label className="text-sm font-semibold text-gray-700 mb-2">
                  Label Rating
                </Label>
                <Input
                  value={formState.ratingLabel}
                  onChange={(event) =>
                    handleFieldChange("ratingLabel", event.target.value)
                  }
                  placeholder="Contoh: Berdasarkan 120+ ulasan"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                onClick={handleSaveContent}
                disabled={isSavingContent}
                className="bg-[#73b4f5] hover:bg-[#5fa5f0] text-white disabled:opacity-60"
              >
                {isSavingContent ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Simpan Konten Hero
              </Button>
            </div>
          </div>
          <div className="bg-white rounded-lg p-6 border border-gray-200">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              Preview Langsung
            </h3>
            <HeroPreview
              title={formState.title || hero?.title || ""}
              subtitle={formState.subtitle || hero?.subtitle || ""}
              ratingCopy={buildRatingCopy(ratingValueInput, ratingLabelInput)}
              backgroundImage={heroBackgroundPreview}
              galleryImages={galleryImages}
            />
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-6 pb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Kelola Slide Hero
              </h3>
              <p className="text-sm text-gray-600">
                Atur urutan slide hero, ganti gambar, atau hapus slide yang
                tidak diperlukan.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <input
                ref={createInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) =>
                  handleUploadSlide(event.target.files?.[0] ?? null)
                }
              />
              <Button
                onClick={() => createInputRef.current?.click()}
                disabled={isUploadingSlide}
                className="bg-[#73b4f5] hover:bg-[#5fa5f0] text-white disabled:opacity-60"
              >
                {isUploadingSlide ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="mr-2 h-4 w-4" />
                )}
                Tambah Slide
              </Button>
              <Button
                variant="outline"
                onClick={handleRefresh}
                disabled={isRefreshing}
              >
                {isRefreshing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCcw className="mr-2 h-4 w-4" />
                )}
                Refresh
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 p-6 pt-0">
            {slides.length === 0 && (
              <div className="col-span-full text-center text-sm text-gray-500 py-8">
                Belum ada slide hero. Tambahkan minimal satu gambar.
              </div>
            )}
            {slides.map((slide, index) => {
              const isBusy = busySlideIds.has(slide.id);
              return (
                <div
                  key={slide.id}
                  className="border border-gray-200 rounded-lg overflow-hidden flex flex-col bg-white"
                >
                  <div className="aspect-video bg-gray-100">
                    <img
                      src={slide.imageUrl}
                      alt={`Hero slide ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-4 space-y-3 flex-1">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline">Urutan {index + 1}</Badge>
                      <p className="text-xs text-gray-500">
                        Terakhir diperbarui{" "}
                        {new Date(slide.updatedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={index === 0 || isBusy}
                        onClick={() => handleReorderSlide(slide.id, "up")}
                      >
                        <ArrowUp className="mr-1 h-4 w-4" />
                        Naik
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={index === slides.length - 1 || isBusy}
                        onClick={() => handleReorderSlide(slide.id, "down")}
                      >
                        <ArrowDown className="mr-1 h-4 w-4" />
                        Turun
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        ref={(element) => {
                          replaceInputRefs.current[slide.id] = element;
                        }}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(event) =>
                          handleReplaceSlide(
                            slide.id,
                            event.target.files?.[0] ?? null
                          )
                        }
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          replaceInputRefs.current[slide.id]?.click()
                        }
                        disabled={isBusy}
                      >
                        {isBusy ? (
                          <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                        ) : (
                          <Upload className="mr-1 h-4 w-4" />
                        )}
                        Ganti
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDeleteSlide(slide.id)}
                        disabled={isBusy}
                      >
                        {isBusy ? (
                          <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="mr-1 h-4 w-4" />
                        )}
                        Hapus
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <Card className="shadow-md border-0 bg-gradient-to-r from-blue-50 to-indigo-50">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center text-xl font-bold text-gray-900">
          <div className="p-2 bg-blue-100 rounded-lg mr-3">
            <Globe className="w-5 h-5 text-blue-600" />
          </div>
          Hero Section Configuration
        </CardTitle>
        <p className="text-sm text-gray-600 mt-2">
          Kelola konten hero landing page termasuk teks utama dan aset gambar.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {isLoading && renderLoading()}
        {!isLoading && errorMessage && renderError()}
        {!isLoading &&
          !errorMessage &&
          (isEditing ? renderEditMode() : renderViewMode())}
      </CardContent>
    </Card>
  );
}

export default HeroSectionTab;
