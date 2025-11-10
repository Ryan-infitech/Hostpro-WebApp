"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import {
  ArrowDown,
  ArrowUp,
  Image as ImageIcon,
  Loader2,
  Plus,
  RefreshCcw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  TeamMember,
  TeamMemberCreatePayload,
  TeamMemberUpdatePayload,
  customPageApi,
} from "@/lib/api/custom-page";

interface TeamTabProps {
  isEditing: boolean;
}

interface TeamFormState {
  name: string;
  position: string;
  expertise: string;
  bio: string;
  totalEvents: string;
  order: string;
  isActive: boolean;
  contactEmail: string;
  contactPhone: string;
  contactLinkedin: string;
  contactInstagram: string;
  specialties: string[];
  achievements: string[];
}

const defaultFormState = (orderHint = 0): TeamFormState => ({
  name: "",
  position: "",
  expertise: "",
  bio: "",
  totalEvents: "",
  order: String(orderHint),
  isActive: true,
  contactEmail: "",
  contactPhone: "",
  contactLinkedin: "",
  contactInstagram: "",
  specialties: [],
  achievements: [],
});

const normalizeOptional = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
};

const parseInteger = (value: string): number | null => {
  if (!value.trim()) {
    return null;
  }

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    return NaN;
  }

  return parsed;
};

const hasArrayDifference = (a: string[], b: string[]): boolean => {
  if (a.length !== b.length) {
    return true;
  }

  return a.some((item, index) => item !== b[index]);
};

export default function TeamTab({ isEditing }: TeamTabProps) {
  const { toast } = useToast();

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [forms, setForms] = useState<Record<string, TeamFormState>>({});
  const [photos, setPhotos] = useState<Record<string, File | null>>({});
  const [newMember, setNewMember] = useState<TeamFormState>(() =>
    defaultFormState()
  );
  const [newPhoto, setNewPhoto] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [hasOrderChanges, setHasOrderChanges] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [listDrafts, setListDrafts] = useState<
    Record<string, { specialty: string; achievement: string }>
  >({});
  const [newSpecialtyInput, setNewSpecialtyInput] = useState("");
  const [newAchievementInput, setNewAchievementInput] = useState("");
  const [photoPreviews, setPhotoPreviews] = useState<Record<string, string>>(
    {}
  );
  const [newPhotoPreview, setNewPhotoPreview] = useState<string | null>(null);

  const revokePreview = (url: string | null | undefined) => {
    if (url) {
      URL.revokeObjectURL(url);
    }
  };

  const markBusy = (id: string, value: boolean) => {
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (value) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  };

  const applyMembers = useCallback((items: TeamMember[]) => {
    const sorted = [...items].sort((a, b) => a.order - b.order);

    setMembers(sorted);
    setPhotoPreviews((prev) => {
      Object.values(prev).forEach(revokePreview);
      return {};
    });
    setForms(
      sorted.reduce<Record<string, TeamFormState>>((acc, member, index) => {
        acc[member.id] = {
          name: member.name,
          position: member.position,
          expertise: member.expertise ?? "",
          bio: member.bio ?? "",
          totalEvents:
            member.totalEvents !== null ? String(member.totalEvents) : "",
          order: String(member.order ?? index),
          isActive: member.isActive,
          contactEmail: member.contactEmail ?? "",
          contactPhone: member.contactPhone ?? "",
          contactLinkedin: member.contactLinkedin ?? "",
          contactInstagram: member.contactInstagram ?? "",
          specialties: [...(member.specialties ?? [])],
          achievements: [...(member.achievements ?? [])],
        };
        return acc;
      }, {})
    );
    setPhotos({});
    setNewMember(defaultFormState(sorted.length));
    setNewPhoto(null);
    setNewPhotoPreview((prev) => {
      revokePreview(prev);
      return null;
    });
    setListDrafts(
      sorted.reduce<Record<string, { specialty: string; achievement: string }>>(
        (acc, member) => {
          acc[member.id] = { specialty: "", achievement: "" };
          return acc;
        },
        {}
      )
    );
    setNewSpecialtyInput("");
    setNewAchievementInput("");
    setHasOrderChanges(false);
    setErrorMessage(null);
  }, []);

  const loadMembers = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await customPageApi.getTeamMembers({
        includeInactive: true,
      });
      applyMembers(data);
    } catch (error) {
      const description =
        error instanceof Error ? error.message : "Gagal memuat data tim ahli";
      setErrorMessage(description);
      toast({
        variant: "destructive",
        title: "Tidak dapat memuat data",
        description,
      });
    } finally {
      setIsLoading(false);
    }
  }, [applyMembers, toast]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  useEffect(() => {
    return () => {
      Object.values(photoPreviews).forEach(revokePreview);
      revokePreview(newPhotoPreview);
    };
  }, [photoPreviews, newPhotoPreview]);

  const activeMembers = useMemo(
    () => members.filter((member) => member.isActive),
    [members]
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const data = await customPageApi.getTeamMembers({
        includeInactive: true,
      });
      applyMembers(data);
      toast({
        title: "Data diperbarui",
        description: "Tim ahli terbaru berhasil dimuat",
      });
    } catch (error) {
      const description =
        error instanceof Error
          ? error.message
          : "Tidak dapat memuat ulang data";
      toast({
        variant: "destructive",
        title: "Gagal memuat ulang",
        description,
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleFormChange = (
    memberId: string,
    field: keyof TeamFormState,
    value: string | boolean
  ) => {
    if (field === "specialties" || field === "achievements") {
      return;
    }
    setForms((prev) => {
      const existing = prev[memberId];
      if (!existing) {
        return prev;
      }

      return {
        ...prev,
        [memberId]: {
          ...existing,
          [field]: value,
        },
      };
    });
  };

  type MemberListField = "specialties" | "achievements";
  type DraftField = "specialty" | "achievement";

  const updateMemberListField = (
    memberId: string,
    field: MemberListField,
    items: string[]
  ) => {
    setForms((prev) => {
      const existing = prev[memberId];
      if (!existing) {
        return prev;
      }

      return {
        ...prev,
        [memberId]: {
          ...existing,
          [field]: items,
        },
      };
    });
  };

  const getDraft = (
    memberId: string
  ): { specialty: string; achievement: string } =>
    listDrafts[memberId] ?? { specialty: "", achievement: "" };

  const handleMemberListDraftChange = (
    memberId: string,
    field: DraftField,
    value: string
  ) => {
    setListDrafts((prev) => ({
      ...prev,
      [memberId]: {
        ...getDraft(memberId),
        [field]: value,
      },
    }));
  };

  const handleMemberListAdd = (memberId: string, field: MemberListField) => {
    const draftField: DraftField =
      field === "specialties" ? "specialty" : "achievement";
    const draftValue = getDraft(memberId)[draftField].trim();

    if (!draftValue) {
      return;
    }

    const current = forms[memberId]?.[field] ?? [];
    const exists = current.some(
      (item) => item.toLowerCase() === draftValue.toLowerCase()
    );

    if (exists) {
      toast({
        variant: "default",
        title: "Item sudah ada",
        description: `${draftValue} telah dimasukkan sebelumnya.`,
      });
      return;
    }

    updateMemberListField(memberId, field, [...current, draftValue]);
    setListDrafts((prev) => ({
      ...prev,
      [memberId]: {
        ...getDraft(memberId),
        [draftField]: "",
      },
    }));
  };

  const handleMemberListRemove = (
    memberId: string,
    field: MemberListField,
    value: string
  ) => {
    const current = forms[memberId]?.[field] ?? [];
    updateMemberListField(
      memberId,
      field,
      current.filter((item) => item !== value)
    );
  };

  const handlePhotoChange = (memberId: string, file: File | null) => {
    const nextPreview = file ? URL.createObjectURL(file) : null;
    setPhotos((prev) => ({
      ...prev,
      [memberId]: file,
    }));
    setPhotoPreviews((prev) => {
      const existing = prev[memberId];
      if (existing) {
        revokePreview(existing);
      }
      if (!file) {
        const { [memberId]: _removed, ...rest } = prev;
        return rest;
      }
      return {
        ...prev,
        [memberId]: nextPreview!,
      };
    });
  };

  const handleNewMemberChange = (
    field: keyof TeamFormState,
    value: string | boolean
  ) => {
    setNewMember((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleNewPhotoChange = (file: File | null) => {
    setNewPhoto(file);
    setNewPhotoPreview((prev) => {
      revokePreview(prev);
      return file ? URL.createObjectURL(file) : null;
    });
  };

  const handleNewMemberListAdd = (field: MemberListField) => {
    const draftValue = (
      field === "specialties" ? newSpecialtyInput : newAchievementInput
    ).trim();

    if (!draftValue) {
      return;
    }

    const current = newMember[field];
    const exists = current.some(
      (item) => item.toLowerCase() === draftValue.toLowerCase()
    );

    if (exists) {
      toast({
        variant: "default",
        title: "Item sudah ada",
        description: `${draftValue} telah dimasukkan sebelumnya.`,
      });
      return;
    }

    setNewMember((prev) => ({
      ...prev,
      [field]: [...prev[field], draftValue],
    }));

    if (field === "specialties") {
      setNewSpecialtyInput("");
    } else {
      setNewAchievementInput("");
    }
  };

  const handleNewMemberListRemove = (field: MemberListField, value: string) => {
    setNewMember((prev) => ({
      ...prev,
      [field]: prev[field].filter((item) => item !== value),
    }));
  };

  const buildCreatePayload = (): TeamMemberCreatePayload | null => {
    if (!newMember.name.trim() || !newMember.position.trim()) {
      toast({
        variant: "destructive",
        title: "Nama dan posisi wajib diisi",
        description: "Masukkan minimal nama dan posisi anggota tim.",
      });
      return null;
    }

    if (!newPhoto) {
      toast({
        variant: "destructive",
        title: "Foto wajib diunggah",
        description: "Pilih foto tim sebelum menyimpan.",
      });
      return null;
    }

    const totalEvents = parseInteger(newMember.totalEvents);
    if (totalEvents !== null && Number.isNaN(totalEvents)) {
      toast({
        variant: "destructive",
        title: "Total acara tidak valid",
        description: "Gunakan angka bulat 0 atau lebih besar.",
      });
      return null;
    }

    return {
      name: newMember.name.trim(),
      position: newMember.position.trim(),
      expertise: normalizeOptional(newMember.expertise),
      bio: normalizeOptional(newMember.bio),
      totalEvents: totalEvents === null ? undefined : totalEvents,
      order: newMember.order.trim() ? Number(newMember.order) : undefined,
      isActive: newMember.isActive,
      specialties: newMember.specialties,
      achievements: newMember.achievements,
      contactEmail: normalizeOptional(newMember.contactEmail),
      contactPhone: normalizeOptional(newMember.contactPhone),
      contactLinkedin: normalizeOptional(newMember.contactLinkedin),
      contactInstagram: normalizeOptional(newMember.contactInstagram),
      photo: newPhoto,
    };
  };

  const handleCreate = async () => {
    const payload = buildCreatePayload();
    if (!payload) {
      return;
    }

    setIsCreating(true);
    try {
      const data = await customPageApi.createTeamMember(payload);
      applyMembers(data);
      toast({
        title: "Anggota tim ditambahkan",
        description: `${payload.name} berhasil disimpan.`,
      });
    } catch (error) {
      const description =
        error instanceof Error ? error.message : "Tidak dapat menyimpan";
      toast({
        variant: "destructive",
        title: "Gagal menambahkan anggota",
        description,
      });
    } finally {
      setIsCreating(false);
    }
  };

  const buildUpdatePayload = (
    member: TeamMember,
    form: TeamFormState,
    photo: File | null
  ): TeamMemberUpdatePayload | null => {
    const payload: TeamMemberUpdatePayload = {};
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      toast({
        variant: "destructive",
        title: "Nama wajib diisi",
        description: "Masukkan nama sebelum menyimpan perubahan.",
      });
      return null;
    }

    if (trimmedName !== member.name) {
      payload.name = trimmedName;
    }

    const trimmedPosition = form.position.trim();
    if (!trimmedPosition) {
      toast({
        variant: "destructive",
        title: "Posisi wajib diisi",
        description: "Masukkan posisi sebelum menyimpan.",
      });
      return null;
    }

    if (trimmedPosition !== member.position) {
      payload.position = trimmedPosition;
    }

    const normalizedExpertise = normalizeOptional(form.expertise);
    const originalExpertise = member.expertise ?? null;
    if (normalizedExpertise !== originalExpertise) {
      payload.expertise = normalizedExpertise;
    }

    const normalizedBio = normalizeOptional(form.bio);
    const originalBio = member.bio ?? null;
    if (normalizedBio !== originalBio) {
      payload.bio = normalizedBio;
    }

    const totalEvents = parseInteger(form.totalEvents);
    if (totalEvents !== null && Number.isNaN(totalEvents)) {
      toast({
        variant: "destructive",
        title: "Total acara tidak valid",
        description: "Gunakan bilangan bulat positif.",
      });
      return null;
    }

    if (totalEvents !== null && totalEvents !== member.totalEvents) {
      payload.totalEvents = totalEvents;
    }

    if (form.order.trim()) {
      const parsedOrder = Number(form.order);
      if (!Number.isInteger(parsedOrder) || parsedOrder < 0) {
        toast({
          variant: "destructive",
          title: "Urutan tidak valid",
          description: "Gunakan angka bulat 0 atau lebih besar.",
        });
        return null;
      }

      if (parsedOrder !== member.order) {
        payload.order = parsedOrder;
      }
    }

    if (form.isActive !== member.isActive) {
      payload.isActive = form.isActive;
    }

    if (hasArrayDifference(form.specialties, member.specialties ?? [])) {
      payload.specialties = form.specialties;
    }

    if (hasArrayDifference(form.achievements, member.achievements ?? [])) {
      payload.achievements = form.achievements;
    }

    const normalizedEmail = normalizeOptional(form.contactEmail);
    if (normalizedEmail !== (member.contactEmail ?? null)) {
      payload.contactEmail = normalizedEmail;
    }

    const normalizedPhone = normalizeOptional(form.contactPhone);
    if (normalizedPhone !== (member.contactPhone ?? null)) {
      payload.contactPhone = normalizedPhone;
    }

    const normalizedLinkedin = normalizeOptional(form.contactLinkedin);
    if (normalizedLinkedin !== (member.contactLinkedin ?? null)) {
      payload.contactLinkedin = normalizedLinkedin;
    }

    const normalizedInstagram = normalizeOptional(form.contactInstagram);
    if (normalizedInstagram !== (member.contactInstagram ?? null)) {
      payload.contactInstagram = normalizedInstagram;
    }

    if (photo) {
      payload.photo = photo;
    }

    if (Object.keys(payload).length === 0) {
      toast({
        title: "Tidak ada perubahan",
        description: "Perbarui data sebelum menyimpan.",
      });
      return null;
    }

    return payload;
  };

  const handleSave = async (member: TeamMember) => {
    const form = forms[member.id];
    if (!form) {
      return;
    }

    const payload = buildUpdatePayload(member, form, photos[member.id] ?? null);

    if (!payload) {
      return;
    }

    markBusy(member.id, true);
    try {
      const data = await customPageApi.updateTeamMember(member.id, payload);
      applyMembers(data);
      toast({
        title: "Anggota diperbarui",
        description: `${member.name} berhasil disimpan.`,
      });
    } catch (error) {
      const description =
        error instanceof Error ? error.message : "Tidak dapat menyimpan";
      toast({
        variant: "destructive",
        title: "Gagal memperbarui anggota",
        description,
      });
    } finally {
      markBusy(member.id, false);
    }
  };

  const handleDelete = async (member: TeamMember) => {
    markBusy(member.id, true);
    try {
      const data = await customPageApi.deleteTeamMember(member.id);
      applyMembers(data);
      toast({
        title: "Anggota dihapus",
        description: `${member.name} tidak lagi ditampilkan.`,
      });
    } catch (error) {
      const description =
        error instanceof Error ? error.message : "Tidak dapat menghapus";
      toast({
        variant: "destructive",
        title: "Gagal menghapus anggota",
        description,
      });
    } finally {
      markBusy(member.id, false);
    }
  };

  const moveMember = (memberId: string, direction: "up" | "down") => {
    setMembers((prev) => {
      const index = prev.findIndex((item) => item.id === memberId);
      if (index === -1) {
        return prev;
      }

      const targetIndex = direction === "up" ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= prev.length) {
        return prev;
      }

      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(targetIndex, 0, item);
      setHasOrderChanges(true);
      return next.map((member, orderIndex) => ({
        ...member,
        order: orderIndex,
      }));
    });
  };

  const handleCommitReorder = async () => {
    if (!hasOrderChanges) {
      toast({
        title: "Tidak ada perubahan urutan",
        description: "Atur ulang anggota sebelum menyimpan urutan.",
      });
      return;
    }

    setIsRefreshing(true);
    try {
      const data = await customPageApi.reorderTeamMembers(
        members.map((member, index) => ({
          id: member.id,
          order: index,
        }))
      );
      applyMembers(data);
      toast({
        title: "Urutan disimpan",
        description: "Penempatan tim ahli berhasil diperbarui.",
      });
    } catch (error) {
      const description =
        error instanceof Error ? error.message : "Tidak dapat menyimpan urutan";
      toast({
        variant: "destructive",
        title: "Gagal memperbarui urutan",
        description,
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-md border-0 bg-gradient-to-r from-purple-50 to-pink-50">
        <CardHeader className="pb-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle className="flex items-center text-xl font-bold text-gray-900">
                <div className="p-2 bg-purple-100 rounded-lg mr-3">
                  <ImageIcon className="w-5 h-5 text-purple-600" />
                </div>
                Tim Ahli Landing Page
              </CardTitle>
              <p className="text-sm text-gray-600 mt-2">
                Kelola profil profesional yang akan ditampilkan pada halaman
                utama.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="secondary"
                className="bg-white/60 text-purple-700"
              >
                {activeMembers.length} aktif dari {members.length} anggota
              </Badge>
              <Button
                size="sm"
                variant="outline"
                onClick={handleRefresh}
                disabled={isRefreshing || isLoading}
                className="flex items-center"
              >
                {isRefreshing ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCcw className="w-4 h-4 mr-2" />
                )}
                Muat Ulang
              </Button>
              <Button
                size="sm"
                onClick={handleCommitReorder}
                disabled={isRefreshing || !hasOrderChanges}
                className="flex items-center"
              >
                <Save className="w-4 h-4 mr-2" />
                Simpan Urutan
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {errorMessage && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4">
          {errorMessage}
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 mr-2 animate-spin text-purple-600" />
          Memuat data tim ahli...
        </div>
      ) : (
        <div className="space-y-6">
          {members.map((member, index) => {
            const form = forms[member.id];
            const draft = getDraft(member.id);
            const previewUrl = photoPreviews[member.id] ?? member.imageUrl;
            const isUsingTempPhoto = Boolean(photoPreviews[member.id]);
            return (
              <Card
                key={member.id}
                className="shadow-sm border border-gray-100"
              >
                <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <CardTitle className="text-lg font-semibold text-gray-900">
                      {form?.name || member.name}
                    </CardTitle>
                    <p className="text-sm text-gray-500">
                      Urutan tampil: {index + 1}
                    </p>
                  </div>
                  {isEditing && (
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => moveMember(member.id, "up")}
                        disabled={index === 0}
                      >
                        <ArrowUp className="w-4 h-4 mr-1" />
                        Naik
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => moveMember(member.id, "down")}
                        disabled={index === members.length - 1}
                      >
                        <ArrowDown className="w-4 h-4 mr-1" />
                        Turun
                      </Button>
                    </div>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-2">
                        <Label>Nama</Label>
                        <Input
                          value={form?.name ?? ""}
                          onChange={(event) =>
                            handleFormChange(
                              member.id,
                              "name",
                              event.target.value
                            )
                          }
                          disabled={!isEditing || busyIds.has(member.id)}
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        <Label>Posisi</Label>
                        <Input
                          value={form?.position ?? ""}
                          onChange={(event) =>
                            handleFormChange(
                              member.id,
                              "position",
                              event.target.value
                            )
                          }
                          disabled={!isEditing || busyIds.has(member.id)}
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        <Label>Keahlian</Label>
                        <Input
                          value={form?.expertise ?? ""}
                          onChange={(event) =>
                            handleFormChange(
                              member.id,
                              "expertise",
                              event.target.value
                            )
                          }
                          disabled={!isEditing || busyIds.has(member.id)}
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        <Label>Ringkasan Bio</Label>
                        <Textarea
                          value={form?.bio ?? ""}
                          onChange={(event) =>
                            handleFormChange(
                              member.id,
                              "bio",
                              event.target.value
                            )
                          }
                          rows={4}
                          disabled={!isEditing || busyIds.has(member.id)}
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        <Label>Foto</Label>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                          <Input
                            type="file"
                            accept="image/*"
                            onChange={(event) =>
                              handlePhotoChange(
                                member.id,
                                event.target.files?.[0] ?? null
                              )
                            }
                            disabled={!isEditing || busyIds.has(member.id)}
                            className="sm:w-64"
                          />
                          {previewUrl && (
                            <div className="relative">
                              <img
                                src={previewUrl}
                                alt={`Foto ${form?.name || member.name}`}
                                className="h-24 w-24 rounded-lg object-cover border"
                              />
                              {isUsingTempPhoto && (
                                <span className="absolute -top-2 -right-2 text-xs bg-blue-500 text-white px-2 py-0.5 rounded-full">
                                  Baru
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                        {isUsingTempPhoto && (
                          <p className="text-xs text-gray-500">
                            Unggahan baru akan tersimpan setelah Anda klik
                            "Simpan Perubahan".
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-2">
                        <Label>Total Event</Label>
                        <Input
                          value={form?.totalEvents ?? ""}
                          onChange={(event) =>
                            handleFormChange(
                              member.id,
                              "totalEvents",
                              event.target.value
                            )
                          }
                          disabled={!isEditing || busyIds.has(member.id)}
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        <Label>Urutan Manual</Label>
                        <Input
                          value={form?.order ?? ""}
                          onChange={(event) =>
                            handleFormChange(
                              member.id,
                              "order",
                              event.target.value
                            )
                          }
                          disabled={!isEditing || busyIds.has(member.id)}
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        <Label>Email</Label>
                        <Input
                          value={form?.contactEmail ?? ""}
                          onChange={(event) =>
                            handleFormChange(
                              member.id,
                              "contactEmail",
                              event.target.value
                            )
                          }
                          disabled={!isEditing || busyIds.has(member.id)}
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        <Label>Telepon</Label>
                        <Input
                          value={form?.contactPhone ?? ""}
                          onChange={(event) =>
                            handleFormChange(
                              member.id,
                              "contactPhone",
                              event.target.value
                            )
                          }
                          disabled={!isEditing || busyIds.has(member.id)}
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        <Label>LinkedIn</Label>
                        <Input
                          value={form?.contactLinkedin ?? ""}
                          onChange={(event) =>
                            handleFormChange(
                              member.id,
                              "contactLinkedin",
                              event.target.value
                            )
                          }
                          disabled={!isEditing || busyIds.has(member.id)}
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        <Label>Instagram</Label>
                        <Input
                          value={form?.contactInstagram ?? ""}
                          onChange={(event) =>
                            handleFormChange(
                              member.id,
                              "contactInstagram",
                              event.target.value
                            )
                          }
                          disabled={!isEditing || busyIds.has(member.id)}
                        />
                      </div>
                      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <Label className="text-sm font-medium">
                            Tampilkan Publik
                          </Label>
                          <p className="text-xs text-gray-500">
                            Nonaktifkan sementara jika belum siap ditampilkan.
                          </p>
                        </div>
                        <Switch
                          checked={form?.isActive ?? true}
                          onCheckedChange={(checked) =>
                            handleFormChange(member.id, "isActive", checked)
                          }
                          disabled={!isEditing || busyIds.has(member.id)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Spesialisasi</Label>
                      <div className="flex w-full gap-2">
                        <Input
                          value={draft.specialty}
                          onChange={(event) =>
                            handleMemberListDraftChange(
                              member.id,
                              "specialty",
                              event.target.value
                            )
                          }
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              handleMemberListAdd(member.id, "specialties");
                            }
                          }}
                          placeholder="Tambah spesialisasi baru"
                          disabled={!isEditing || busyIds.has(member.id)}
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() =>
                            handleMemberListAdd(member.id, "specialties")
                          }
                          disabled={!isEditing || busyIds.has(member.id)}
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(form?.specialties ?? []).length === 0 && (
                          <span className="text-sm text-gray-400">
                            Belum ada data spesialisasi
                          </span>
                        )}
                        {(form?.specialties ?? []).map((item) => (
                          <Badge
                            key={item}
                            variant="secondary"
                            className="flex items-center gap-1 bg-blue-50 text-blue-700"
                          >
                            {item}
                            {isEditing && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleMemberListRemove(
                                    member.id,
                                    "specialties",
                                    item
                                  )
                                }
                                className="hover:text-red-500"
                                disabled={busyIds.has(member.id)}
                              >
                                ×
                              </button>
                            )}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Pencapaian</Label>
                      <div className="flex w-full gap-2">
                        <Input
                          value={draft.achievement}
                          onChange={(event) =>
                            handleMemberListDraftChange(
                              member.id,
                              "achievement",
                              event.target.value
                            )
                          }
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              handleMemberListAdd(member.id, "achievements");
                            }
                          }}
                          placeholder="Tambah pencapaian baru"
                          disabled={!isEditing || busyIds.has(member.id)}
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() =>
                            handleMemberListAdd(member.id, "achievements")
                          }
                          disabled={!isEditing || busyIds.has(member.id)}
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(form?.achievements ?? []).length === 0 && (
                          <span className="text-sm text-gray-400">
                            Belum ada data pencapaian
                          </span>
                        )}
                        {(form?.achievements ?? []).map((item) => (
                          <Badge
                            key={item}
                            variant="secondary"
                            className="flex items-center gap-1 bg-purple-50 text-purple-700"
                          >
                            {item}
                            {isEditing && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleMemberListRemove(
                                    member.id,
                                    "achievements",
                                    item
                                  )
                                }
                                className="hover:text-red-500"
                                disabled={busyIds.has(member.id)}
                              >
                                ×
                              </button>
                            )}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>

                  {isEditing && (
                    <div className="flex flex-wrap items-center gap-3">
                      <Button
                        onClick={() => handleSave(member)}
                        disabled={busyIds.has(member.id)}
                        className="flex items-center bg-[#73b4f5] hover:bg-[#5fa3e6] text-white disabled:opacity-60"
                      >
                        {busyIds.has(member.id) ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Save className="w-4 h-4 mr-2" />
                        )}
                        Simpan Perubahan
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            type="button"
                            variant="destructive"
                            disabled={busyIds.has(member.id)}
                            className="flex items-center"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Hapus
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              Hapus {form?.name || member.name}?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              Tindakan ini akan menghapus profil tim ahli dari
                              halaman publik. Anda dapat menambahkannya kembali
                              kapan saja.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Batal</AlertDialogCancel>
                            <AlertDialogAction asChild>
                              <Button
                                type="button"
                                onClick={() => handleDelete(member)}
                                disabled={busyIds.has(member.id)}
                                className="bg-red-600 hover:bg-red-700 text-white"
                              >
                                Hapus
                              </Button>
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {isEditing && (
        <Card className="border-dashed border-2 border-purple-200">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-gray-900">
              Tambah Anggota Baru
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid grid-cols-1 gap-2">
                <Label>Nama</Label>
                <Input
                  value={newMember.name}
                  onChange={(event) =>
                    handleNewMemberChange("name", event.target.value)
                  }
                  disabled={isCreating}
                />
              </div>
              <div className="grid grid-cols-1 gap-2">
                <Label>Posisi</Label>
                <Input
                  value={newMember.position}
                  onChange={(event) =>
                    handleNewMemberChange("position", event.target.value)
                  }
                  disabled={isCreating}
                />
              </div>
              <div className="grid grid-cols-1 gap-2">
                <Label>Keahlian</Label>
                <Input
                  value={newMember.expertise}
                  onChange={(event) =>
                    handleNewMemberChange("expertise", event.target.value)
                  }
                  disabled={isCreating}
                />
              </div>
              <div className="grid grid-cols-1 gap-2">
                <Label>Ringkasan Bio</Label>
                <Textarea
                  value={newMember.bio}
                  onChange={(event) =>
                    handleNewMemberChange("bio", event.target.value)
                  }
                  rows={4}
                  disabled={isCreating}
                />
              </div>
              <div className="grid grid-cols-1 gap-2">
                <Label>Total Event</Label>
                <Input
                  value={newMember.totalEvents}
                  onChange={(event) =>
                    handleNewMemberChange("totalEvents", event.target.value)
                  }
                  disabled={isCreating}
                />
              </div>
              <div className="grid grid-cols-1 gap-2">
                <Label>Foto</Label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={(event) =>
                      handleNewPhotoChange(event.target.files?.[0] ?? null)
                    }
                    disabled={isCreating}
                    className="sm:w-64"
                  />
                  {newPhotoPreview && (
                    <img
                      src={newPhotoPreview}
                      alt="Pratinjau foto anggota baru"
                      className="h-24 w-24 rounded-lg object-cover border"
                    />
                  )}
                </div>
                {newPhoto && (
                  <Badge
                    variant="secondary"
                    className="bg-purple-100 text-purple-700 w-fit"
                  >
                    {newPhoto.name}
                  </Badge>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Spesialisasi</Label>
                <div className="flex w-full gap-2">
                  <Input
                    value={newSpecialtyInput}
                    onChange={(event) =>
                      setNewSpecialtyInput(event.target.value)
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        handleNewMemberListAdd("specialties");
                      }
                    }}
                    placeholder="Tambah spesialisasi baru"
                    disabled={isCreating}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => handleNewMemberListAdd("specialties")}
                    disabled={isCreating}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {newMember.specialties.length === 0 && (
                    <span className="text-sm text-gray-400">
                      Belum ada data spesialisasi
                    </span>
                  )}
                  {newMember.specialties.map((item) => (
                    <Badge
                      key={item}
                      variant="secondary"
                      className="flex items-center gap-1 bg-blue-50 text-blue-700"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() =>
                          handleNewMemberListRemove("specialties", item)
                        }
                        className="hover:text-red-500"
                        disabled={isCreating}
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Pencapaian</Label>
                <div className="flex w-full gap-2">
                  <Input
                    value={newAchievementInput}
                    onChange={(event) =>
                      setNewAchievementInput(event.target.value)
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        handleNewMemberListAdd("achievements");
                      }
                    }}
                    placeholder="Tambah pencapaian baru"
                    disabled={isCreating}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => handleNewMemberListAdd("achievements")}
                    disabled={isCreating}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {newMember.achievements.length === 0 && (
                    <span className="text-sm text-gray-400">
                      Belum ada data pencapaian
                    </span>
                  )}
                  {newMember.achievements.map((item) => (
                    <Badge
                      key={item}
                      variant="secondary"
                      className="flex items-center gap-1 bg-purple-50 text-purple-700"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() =>
                          handleNewMemberListRemove("achievements", item)
                        }
                        className="hover:text-red-500"
                        disabled={isCreating}
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid grid-cols-1 gap-2">
                <Label>Email</Label>
                <Input
                  value={newMember.contactEmail}
                  onChange={(event) =>
                    handleNewMemberChange("contactEmail", event.target.value)
                  }
                  disabled={isCreating}
                />
              </div>
              <div className="grid grid-cols-1 gap-2">
                <Label>Telepon</Label>
                <Input
                  value={newMember.contactPhone}
                  onChange={(event) =>
                    handleNewMemberChange("contactPhone", event.target.value)
                  }
                  disabled={isCreating}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid grid-cols-1 gap-2">
                <Label>LinkedIn</Label>
                <Input
                  value={newMember.contactLinkedin}
                  onChange={(event) =>
                    handleNewMemberChange("contactLinkedin", event.target.value)
                  }
                  disabled={isCreating}
                />
              </div>
              <div className="grid grid-cols-1 gap-2">
                <Label>Instagram</Label>
                <Input
                  value={newMember.contactInstagram}
                  onChange={(event) =>
                    handleNewMemberChange(
                      "contactInstagram",
                      event.target.value
                    )
                  }
                  disabled={isCreating}
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Switch
                checked={newMember.isActive}
                onCheckedChange={(checked) =>
                  handleNewMemberChange("isActive", checked)
                }
                disabled={isCreating}
              />
              <span className="text-sm text-gray-600">
                Tampilkan anggota ini di halaman publik
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                onClick={handleCreate}
                disabled={isCreating}
                className="flex items-center bg-[#73b4f5] hover:bg-[#5fa3e6] text-white disabled:opacity-60"
              >
                {isCreating ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4 mr-2" />
                )}
                Tambah Anggota
              </Button>
              {newPhoto && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleNewPhotoChange(null)}
                  disabled={isCreating}
                  className="flex items-center"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Ganti Foto
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
