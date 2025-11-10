"use client";

import {
  type ChangeEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  customPageApi,
  HeroGalleryImage,
  HeroSection,
} from "@/lib/api/custom-page";
import {
  ArrowLeft,
  ArrowRight,
  ImageIcon,
  Loader2,
  Plus,
  RefreshCcw,
  Trash2,
  Upload,
  Save,
} from "lucide-react";

interface GalleryTabProps {
  isEditing: boolean;
}

interface GallerySlot {
  position: number;
  item: HeroGalleryImage | null;
}

const SLOT_COUNT = 5;

const sortGallery = (items: HeroGalleryImage[]): HeroGalleryImage[] =>
  [...items].sort((a, b) => a.position - b.position);

const extractMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  return "Terjadi kesalahan tak terduga";
};

export default function GalleryTab({ isEditing }: GalleryTabProps) {
  const { toast } = useToast();
  const [gallery, setGallery] = useState<HeroGalleryImage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busyKeys, setBusyKeys] = useState<Set<string>>(new Set());
  const [pendingUploadPosition, setPendingUploadPosition] = useState<
    number | null
  >(null);
  const [metadataDrafts, setMetadataDrafts] = useState<
    Record<string, { title: string; tag: string }>
  >({});

  const bulkUploadRef = useRef<HTMLInputElement | null>(null);
  const slotUploadRefs = useRef<Record<number, HTMLInputElement | null>>({});

  const updateGalleryState = useCallback(
    (items: HeroGalleryImage[] | undefined) => {
      if (!items) {
        setGallery([]);
        return;
      }
      setGallery(sortGallery(items));
    },
    []
  );

  const loadGallery = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await customPageApi.getHeroGallery();
      updateGalleryState(data);
    } catch (error) {
      setErrorMessage(extractMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [updateGalleryState]);

  useEffect(() => {
    void loadGallery();
  }, [loadGallery]);

  useEffect(() => {
    setMetadataDrafts((previous) => {
      const validIds = new Set(gallery.map((item) => item.id));
      const nextEntries: Record<string, { title: string; tag: string }> = {};

      validIds.forEach((id) => {
        if (previous[id]) {
          nextEntries[id] = previous[id];
        }
      });

      if (Object.keys(previous).length === Object.keys(nextEntries).length) {
        return previous;
      }

      return nextEntries;
    });
  }, [gallery]);

  const updateBusy = useCallback((key: string, busy: boolean) => {
    setBusyKeys((previous) => {
      const next = new Set(previous);
      if (busy) {
        next.add(key);
      } else {
        next.delete(key);
      }
      return next;
    });
  }, []);

  const slots = useMemo<GallerySlot[]>(() => {
    const byPosition = new Map<number, HeroGalleryImage>();
    gallery.forEach((item) => {
      byPosition.set(item.position, item);
    });

    return Array.from({ length: SLOT_COUNT }, (_, index) => ({
      position: index,
      item: byPosition.get(index) ?? null,
    }));
  }, [gallery]);

  const nextEmptyPosition = useMemo(() => {
    const emptySlot = slots.find((slot) => slot.item === null);
    return emptySlot ? emptySlot.position : null;
  }, [slots]);

  const setFromHero = useCallback(
    (hero: HeroSection | undefined) => {
      if (!hero) {
        return;
      }
      updateGalleryState(hero.gallery);
    },
    [updateGalleryState]
  );

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const data = await customPageApi.getHeroGallery();
      updateGalleryState(data);
      toast({
        title: "Gallery diperbarui",
        description: "Data gallery berhasil dimuat ulang.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Tidak dapat memuat ulang gallery",
        description: extractMessage(error),
      });
    } finally {
      setIsRefreshing(false);
    }
  }, [toast, updateGalleryState]);

  const handleSlotUpload = useCallback(
    async (position: number, file: File | null) => {
      if (!file) {
        return;
      }

      const existing = gallery.find((item) => item.position === position);
      const busyKey = existing ? existing.id : `slot-${position}`;
      updateBusy(busyKey, true);

      try {
        const hero = existing
          ? await customPageApi.updateHeroGalleryImage(existing.id, {
              file,
            })
          : await customPageApi.createHeroGalleryImage({
              file,
              position,
            });

        setFromHero(hero);
        toast({
          title: existing ? "Foto diganti" : "Foto ditambahkan",
          description: existing
            ? "Foto gallery berhasil diperbarui."
            : "Foto baru berhasil ditambahkan ke gallery.",
        });
      } catch (error) {
        toast({
          variant: "destructive",
          title: existing
            ? "Tidak dapat mengganti foto"
            : "Tidak dapat menambahkan foto",
          description: extractMessage(error),
        });
      } finally {
        const ref = slotUploadRefs.current[position];
        if (ref) {
          ref.value = "";
        }
        updateBusy(busyKey, false);
      }
    },
    [gallery, setFromHero, toast, updateBusy]
  );

  const handleMetadataDraftChange = useCallback(
    (id: string, field: "title" | "tag", value: string) => {
      setMetadataDrafts((previous) => {
        const currentItem = gallery.find((item) => item.id === id);
        const base = previous[id] ?? {
          title: currentItem?.title ?? "",
          tag: currentItem?.tag ?? "",
        };

        return {
          ...previous,
          [id]: {
            ...base,
            [field]: value,
          },
        };
      });
    },
    [gallery]
  );

  const handleMetadataSave = useCallback(
    async (item: HeroGalleryImage) => {
      const draft = metadataDrafts[item.id] ?? {
        title: item.title ?? "",
        tag: item.tag ?? "",
      };

      const normalizedTitle = draft.title.trim();
      const normalizedTag = draft.tag.trim();

      const currentTitle = item.title ?? "";
      const currentTag = item.tag ?? "";

      if (
        normalizedTitle === currentTitle.trim() &&
        normalizedTag === currentTag.trim()
      ) {
        toast({
          title: "Tidak ada perubahan",
          description: "Judul dan tag masih sama seperti sebelumnya.",
        });
        return;
      }

      updateBusy(item.id, true);
      try {
        const hero = await customPageApi.updateHeroGalleryImage(item.id, {
          title: normalizedTitle || null,
          tag: normalizedTag || null,
        });

        setFromHero(hero);
        setMetadataDrafts((previous) => {
          const next = { ...previous };
          delete next[item.id];
          return next;
        });
        toast({
          title: "Teks hover tersimpan",
          description: "Judul dan tag berhasil diperbarui.",
        });
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Tidak dapat menyimpan teks",
          description: extractMessage(error),
        });
      } finally {
        updateBusy(item.id, false);
      }
    },
    [customPageApi, metadataDrafts, setFromHero, toast, updateBusy]
  );

  const handleDelete = useCallback(
    async (position: number) => {
      const existing = gallery.find((item) => item.position === position);
      if (!existing) {
        return;
      }

      updateBusy(existing.id, true);
      try {
        const hero = await customPageApi.deleteHeroGalleryImage(existing.id);
        setFromHero(hero);
        toast({
          title: "Foto dihapus",
          description: "Slot gallery berhasil dikosongkan.",
        });
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Tidak dapat menghapus foto",
          description: extractMessage(error),
        });
      } finally {
        updateBusy(existing.id, false);
      }
    },
    [gallery, setFromHero, toast, updateBusy]
  );

  const handleMove = useCallback(
    async (position: number, direction: "left" | "right") => {
      const current = gallery.find((item) => item.position === position);
      if (!current) {
        return;
      }

      const targetPosition = direction === "left" ? position - 1 : position + 1;
      if (targetPosition < 0 || targetPosition >= SLOT_COUNT) {
        return;
      }

      const target = gallery.find((item) => item.position === targetPosition);

      updateBusy(current.id, true);
      if (target) {
        updateBusy(target.id, true);
      }

      try {
        const payload = [{ id: current.id, position: targetPosition }];
        if (target) {
          payload.push({ id: target.id, position });
        }

        const hero = await customPageApi.reorderHeroGallery(payload);
        setFromHero(hero);
        toast({
          title: "Urutan diperbarui",
          description: "Posisi foto gallery berhasil disesuaikan.",
        });
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Tidak dapat mengubah urutan",
          description: extractMessage(error),
        });
      } finally {
        updateBusy(current.id, false);
        if (target) {
          updateBusy(target.id, false);
        }
      }
    },
    [gallery, setFromHero, toast, updateBusy]
  );

  const handleAddButton = useCallback(() => {
    if (nextEmptyPosition === null) {
      toast({
        variant: "destructive",
        title: "Semua slot terisi",
        description: "Kosongkan salah satu slot sebelum menambah foto baru.",
      });
      return;
    }

    setPendingUploadPosition(nextEmptyPosition);
    bulkUploadRef.current?.click();
  }, [nextEmptyPosition, toast]);

  const handleBulkUploadChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0] ?? null;
      const position = pendingUploadPosition;
      event.target.value = "";
      setPendingUploadPosition(null);

      if (position === null) {
        toast({
          variant: "destructive",
          title: "Slot tidak tersedia",
          description: "Tidak dapat menentukan slot gallery yang kosong.",
        });
        return;
      }

      await handleSlotUpload(position, file);
    },
    [handleSlotUpload, pendingUploadPosition, toast]
  );

  const renderLoading = () => (
    <div className="flex flex-col items-center justify-center py-12">
      <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
      <p className="mt-3 text-sm text-gray-600">Memuat gallery hero…</p>
    </div>
  );

  const renderError = () => (
    <div className="flex flex-col items-center justify-center py-12 space-y-3">
      <p className="text-sm text-red-600 text-center">
        {errorMessage ?? "Gallery hero tidak dapat dimuat"}
      </p>
      <Button onClick={() => void loadGallery()} variant="outline">
        <RefreshCcw className="mr-2 h-4 w-4" /> Muat ulang
      </Button>
    </div>
  );

  return (
    <Card className="shadow-md border-0 bg-gradient-to-r from-purple-50 to-blue-50">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <CardTitle className="flex items-center text-xl font-bold text-gray-900">
              <div className="p-2 bg-purple-100 rounded-lg mr-3">
                <ImageIcon className="w-5 h-5 text-purple-600" />
              </div>
              Gallery Hero Profesional
            </CardTitle>
            <p className="text-sm text-gray-600 mt-2 max-w-2xl">
              Kelola 5 foto terbaik yang tampil pada sisi kanan hero landing
              page. Gunakan foto resolusi tinggi agar tampilan tetap
              profesional.
            </p>
          </div>
          <div className="flex items-center gap-2">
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
            {isEditing && (
              <>
                <input
                  ref={bulkUploadRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleBulkUploadChange}
                />
                <Button
                  size="sm"
                  className="bg-[#73b4f5] hover:bg-[#5fa5f0] text-white disabled:opacity-60"
                  onClick={handleAddButton}
                  disabled={nextEmptyPosition === null}
                >
                  <Plus className="mr-2 h-4 w-4" /> Tambah Foto
                </Button>
              </>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading && renderLoading()}
        {!isLoading && errorMessage && renderError()}
        {!isLoading && !errorMessage && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {slots.map((slot) => {
              const key = slot.item ? slot.item.id : `slot-${slot.position}`;
              const busy = busyKeys.has(key);
              const imageUrl = slot.item?.imageUrl;
              const metadata = slot.item
                ? metadataDrafts[slot.item.id] ?? {
                    title: slot.item.title ?? "",
                    tag: slot.item.tag ?? "",
                  }
                : null;
              const hasMetadataChanges = Boolean(
                slot.item &&
                  metadata &&
                  (metadata.title.trim() !== (slot.item.title ?? "").trim() ||
                    metadata.tag.trim() !== (slot.item.tag ?? "").trim())
              );

              return (
                <div
                  key={slot.position}
                  className="border border-gray-200 rounded-xl bg-white shadow-sm overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-square bg-gray-100">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={`Gallery ${slot.position + 1}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
                        <ImageIcon className="w-10 h-10 mb-2" />
                        <span className="text-sm">Slot kosong</span>
                      </div>
                    )}
                  </div>
                  <div className="p-4 space-y-3 flex-1 flex flex-col">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline">Slot {slot.position + 1}</Badge>
                      <span className="text-xs text-gray-500">
                        {slot.item
                          ? `Diperbarui ${new Date(
                              slot.item.updatedAt
                            ).toLocaleDateString()}`
                          : "Belum ada foto"}
                      </span>
                    </div>

                    {isEditing ? (
                      <div className="space-y-3 mt-auto">
                        {slot.item && (
                          <div className="space-y-2">
                            <div className="space-y-1.5">
                              <Label htmlFor={`title-${slot.position}`}>
                                Judul hover
                              </Label>
                              <Input
                                id={`title-${slot.position}`}
                                placeholder="Contoh: Hunian modern"
                                value={metadata?.title ?? ""}
                                onChange={(event) =>
                                  handleMetadataDraftChange(
                                    slot.item!.id,
                                    "title",
                                    event.target.value
                                  )
                                }
                                disabled={busy}
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label htmlFor={`tag-${slot.position}`}>
                                Tag singkat
                              </Label>
                              <Input
                                id={`tag-${slot.position}`}
                                placeholder="Contoh: Premium"
                                value={metadata?.tag ?? ""}
                                onChange={(event) =>
                                  handleMetadataDraftChange(
                                    slot.item!.id,
                                    "tag",
                                    event.target.value
                                  )
                                }
                                disabled={busy}
                              />
                            </div>
                            <Button
                              size="sm"
                              className="w-full bg-[#73b4f5] hover:bg-[#5fa5f0] text-white disabled:opacity-60"
                              onClick={() =>
                                slot.item && void handleMetadataSave(slot.item)
                              }
                              disabled={busy || !hasMetadataChanges}
                            >
                              {busy ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              ) : (
                                <Save className="mr-2 h-4 w-4" />
                              )}
                              Simpan teks
                            </Button>
                          </div>
                        )}
                        <input
                          ref={(element) => {
                            slotUploadRefs.current[slot.position] = element;
                          }}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(event) =>
                            void handleSlotUpload(
                              slot.position,
                              event.target.files?.[0] ?? null
                            )
                          }
                        />
                        <Button
                          className="w-full"
                          variant="outline"
                          disabled={busy}
                          onClick={() =>
                            slotUploadRefs.current[slot.position]?.click()
                          }
                        >
                          {busy ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <Upload className="mr-2 h-4 w-4" />
                          )}
                          {slot.item ? "Ganti Foto" : "Unggah Foto"}
                        </Button>
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={busy || slot.position === 0 || !slot.item}
                            onClick={() =>
                              void handleMove(slot.position, "left")
                            }
                          >
                            <ArrowLeft className="mr-1 h-4 w-4" />
                            Kiri
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={
                              busy ||
                              slot.position === SLOT_COUNT - 1 ||
                              !slot.item
                            }
                            onClick={() =>
                              void handleMove(slot.position, "right")
                            }
                          >
                            <ArrowRight className="mr-1 h-4 w-4" />
                            Kanan
                          </Button>
                        </div>
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={busy || !slot.item}
                          onClick={() => void handleDelete(slot.position)}
                        >
                          {busy ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="mr-2 h-4 w-4" />
                          )}
                          Hapus
                        </Button>
                      </div>
                    ) : (
                      <div className="text-sm text-gray-600 leading-relaxed space-y-1">
                        {slot.item ? (
                          <>
                            {slot.item.title ? (
                              <p className="font-medium text-gray-900">
                                {slot.item.title}
                              </p>
                            ) : (
                              <p>Foto ini aktif di landing page.</p>
                            )}
                            {slot.item.tag && (
                              <p className="text-xs uppercase tracking-wide text-gray-400">
                                {slot.item.tag}
                              </p>
                            )}
                          </>
                        ) : (
                          <p>Slot kosong menunggu foto baru.</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
