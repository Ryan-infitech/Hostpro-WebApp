"use client";

import React, { useEffect, useMemo, useState } from "react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import DynamicSEO from "@/components/seo/DynamicSEO";
import { generateLocalBusinessSchema } from "@/components/seo/StructuredData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { toast } from "@/hooks/use-toast";
import { contactApi } from "@/lib/api";
import {
  ContactMethod,
  ContactSocialLink,
  customPageApi,
} from "@/lib/api/custom-page";
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  MessageCircle,
  Send,
  CheckCircle,
  Instagram,
  Facebook,
  Youtube,
  Linkedin,
  Globe,
  Users,
  Award,
  HeartHandshake,
} from "lucide-react";

const faqItems = [
  {
    question: "Berapa biaya jasa MC untuk acara corporate?",
    answer:
      "Biaya MC untuk acara corporate mulai dari Rp 1.5 juta hingga Rp 5 juta tergantung durasi acara, kompleksitas, dan pengalaman MC. Kami akan berikan quotation detail setelah konsultasi.",
  },
  {
    question: "Apakah bisa booking mendadak untuk hari yang sama?",
    answer:
      "Kami akan berusaha memenuhi kebutuhan mendadak, namun ketersediaan tergantung jadwal tim. Untuk hasil terbaik, booking minimal H-7 sebelum acara.",
  },
  {
    question: "Bagaimana sistem pembayaran yang berlaku?",
    answer:
      "Sistem pembayaran: DP 50% saat konfirmasi booking, pelunasan 50% sebelum acara dimulai. Kami menerima transfer bank dan e-wallet.",
  },
  {
    question: "Apakah ada garansi jika tidak puas dengan layanan?",
    answer:
      "Ya, kami memberikan garansi kepuasan 100%. Jika tidak puas, kami akan ganti dengan MC/EO lain atau refund sesuai ketentuan.",
  },
];

const METHOD_ICON_MAP: Record<string, typeof Mail> = {
  mail: Mail,
  email: Mail,
  whatsapp: MessageCircle,
  phone: Phone,
};

const METHOD_COLOR_MAP: Record<string, string> = {
  mail: "gradient-accent-1",
  email: "gradient-accent-1",
  whatsapp: "bg-gradient-to-br from-green-400 to-green-600",
  phone: "gradient-accent-2",
};

const METHOD_DESCRIPTION_MAP: Record<string, string> = {
  mail: "Kirim email untuk pertanyaan detail",
  email: "Kirim email untuk pertanyaan detail",
  whatsapp: "Chat langsung untuk respons cepat",
  phone: "Hubungi kami untuk respons instan",
};

const METHOD_AVAILABILITY_MAP: Record<string, string> = {
  mail: "24/7",
  email: "24/7",
  whatsapp: "08:00 - 22:00",
  phone: "08:00 - 22:00",
};

type ContactFormState = {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  inquiryType: "booking" | "class" | "partnership" | "general" | "complaint";
};

const initialFormState: ContactFormState = {
  name: "",
  email: "",
  phone: "",
  subject: "",
  message: "",
  inquiryType: "general",
};

const SOCIAL_ICON_MAP: Record<string, typeof Instagram> = {
  instagram: Instagram,
  facebook: Facebook,
  youtube: Youtube,
  linkedin: Linkedin,
};

const SOCIAL_GRADIENT_MAP: Record<string, string> = {
  instagram: "from-pink-400 to-purple-500",
  facebook: "from-blue-500 to-blue-600",
  youtube: "from-red-500 to-red-600",
  linkedin: "from-blue-600 to-blue-700",
};

const formatHandle = (handle?: string | null, url?: string | null): string => {
  if (handle && handle.trim()) {
    const trimmed = handle.trim();
    return trimmed.startsWith("@") ? trimmed : `@${trimmed}`;
  }

  if (!url) {
    return "";
  }

  try {
    const parsed = new URL(url);
    const segments = parsed.pathname
      .split("/")
      .map((segment) => segment.trim())
      .filter(Boolean);

    if (segments.length > 0) {
      const last = segments[segments.length - 1];
      return last ? `@${last}` : parsed.hostname;
    }

    return parsed.hostname;
  } catch (error) {
    return url;
  }
};

export default function ContactPage() {
  const [contactMethodsData, setContactMethodsData] = useState<ContactMethod[]>(
    []
  );
  const [socialLinksData, setSocialLinksData] = useState<ContactSocialLink[]>(
    []
  );
  const [isLoadingContactData, setIsLoadingContactData] = useState(true);
  const [formData, setFormData] = useState<ContactFormState>(initialFormState);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      setIsLoadingContactData(true);
      try {
        const [methods, socials] = await Promise.all([
          customPageApi.getContactMethods(),
          customPageApi.getContactSocialLinks(),
        ]);

        if (!isMounted) {
          return;
        }

        setContactMethodsData(methods);
        setSocialLinksData(socials);
      } catch (error) {
        const description =
          error instanceof Error
            ? error.message
            : "Tidak dapat memuat informasi kontak";

        toast({
          variant: "destructive",
          title: "Gagal memuat data kontak",
          description,
        });
      } finally {
        if (isMounted) {
          setIsLoadingContactData(false);
        }
      }
    };

    void load();

    return () => {
      isMounted = false;
    };
  }, []);

  const contactCards = useMemo(() => {
    return contactMethodsData
      .filter((method) => Boolean(method.contact?.trim()))
      .sort((a, b) => a.order - b.order)
      .map((method) => {
        const key = (method.icon ?? method.title ?? "").trim().toLowerCase();
        const IconComponent = METHOD_ICON_MAP[key] ?? Globe;
        const color = METHOD_COLOR_MAP[key] ?? "gradient-accent-1";
        const description =
          method.description?.trim() ||
          METHOD_DESCRIPTION_MAP[key] ||
          "Hubungi kami untuk informasi lebih lanjut";
        const availability =
          method.availability?.trim() || METHOD_AVAILABILITY_MAP[key] || null;

        const trimmedContact = method.contact.trim();
        let actionUrl = method.actionUrl?.trim() || null;

        if (!actionUrl) {
          if (key === "mail" || key === "email") {
            actionUrl = `mailto:${trimmedContact}`;
          } else if (key === "phone") {
            actionUrl = `tel:${trimmedContact.replace(/[^0-9+]/g, "")}`;
          } else if (key === "whatsapp") {
            const digits = trimmedContact.replace(/[^0-9]/g, "");
            actionUrl = digits ? `https://wa.me/${digits}` : null;
          }
        }

        return {
          key: method.id,
          IconComponent,
          title: method.title,
          description,
          contact: trimmedContact,
          actionUrl,
          color,
          availability,
        };
      });
  }, [contactMethodsData]);

  const contactCardsWithLocation = useMemo(() => {
    const cards = [...contactCards];
    const hasLocationCard = cards.some((card) => {
      const title = card.title?.toLowerCase() ?? "";
      return title.includes("lokasi") || title.includes("kantor");
    });

    if (!hasLocationCard) {
      cards.push({
        key: "location",
        IconComponent: MapPin,
        title: "Kantor",
        description: "Kunjungi kantor kami di UNP",
        contact: "UKKPK UNP, Universitas Negeri Padang",
        actionUrl: "https://maps.app.goo.gl/4r66KV5BsUVgX1Wm9",
        color: "gradient-accent-2",
        availability: "Senin - Jumat",
      });
    }
    return cards;
  }, [contactCards]);

  const socialCards = useMemo(() => {
    return socialLinksData
      .filter((item) => Boolean(item.url?.trim()))
      .sort((a, b) => a.order - b.order)
      .map((item) => {
        const key = (item.icon ?? item.name ?? "").trim().toLowerCase();
        const IconComponent = SOCIAL_ICON_MAP[key] ?? Globe;
        const gradient =
          SOCIAL_GRADIENT_MAP[key] ?? "from-gray-400 to-gray-500";
        return {
          key: item.id,
          IconComponent,
          name: item.name,
          handle: formatHandle(item.handle, item.url),
          url: item.url,
          gradient,
        };
      });
  }, [socialLinksData]);

  const emailMethod = useMemo(() => {
    return contactMethodsData.find((method) => {
      const key = (method.icon ?? method.title ?? "").trim().toLowerCase();
      return key === "mail" || key === "email";
    });
  }, [contactMethodsData]);

  const whatsappMethod = useMemo(() => {
    return contactMethodsData.find((method) => {
      const key = (method.icon ?? method.title ?? "").trim().toLowerCase();
      return key === "whatsapp";
    });
  }, [contactMethodsData]);

  const phoneMethod = useMemo(() => {
    return contactMethodsData.find((method) => {
      const key = (method.icon ?? method.title ?? "").trim().toLowerCase();
      return key === "phone";
    });
  }, [contactMethodsData]);

  const primaryEmail = emailMethod?.contact?.trim() || "Hostpro@gmail.com";
  const primaryEmailLink =
    emailMethod?.actionUrl?.trim() || `mailto:${primaryEmail}`;

  const primaryPhoneMethod = whatsappMethod ?? phoneMethod ?? null;
  const rawPrimaryPhone = primaryPhoneMethod?.contact?.trim() || "";
  const primaryPhone = rawPrimaryPhone || "+62 831-8643-5277";
  const primaryPhoneLink =
    primaryPhoneMethod?.actionUrl?.trim() ||
    (primaryPhone ? `tel:${primaryPhone.replace(/[^0-9+]/g, "")}` : "");
  const phoneLabel =
    (primaryPhoneMethod?.title?.trim() || "WhatsApp") ?? "WhatsApp";
  const phoneColorClass =
    primaryPhoneMethod &&
    (primaryPhoneMethod.icon ?? "").trim().toLowerCase() === "whatsapp"
      ? "text-green-600"
      : "text-blue-600";
  const PhoneIconComponent =
    primaryPhoneMethod &&
    (primaryPhoneMethod.icon ?? "").trim().toLowerCase() === "whatsapp"
      ? MessageCircle
      : Phone;

  const contactSchema = useMemo(() => {
    const businessPhone =
      primaryPhone.replace(/[^0-9+]/g, "") || "+62-811-1234-567";
    const schemaPhone = businessPhone.startsWith("+")
      ? businessPhone
      : `+${businessPhone}`;

    return {
      "@context": "https://schema.org",
      "@graph": [
        generateLocalBusinessSchema({
          name: "HostPro - Platform MC & EO UKKPK UNP",
          description:
            "Hubungi kami untuk konsultasi gratis tentang kebutuhan MC, Event Organizer, dan pelatihan public speaking di Padang, Sumatera Barat.",
          telephone: schemaPhone,
          url: "https://hostpro.vercel.app/contact",
        }),
        {
          "@type": "ContactPage",
          "@id": "https://hostpro.vercel.app/contact#webpage",
          url: "https://hostpro.vercel.app/contact",
          name: "Hubungi HostPro - Konsultasi Gratis MC & EO Padang",
          description:
            "Hubungi tim HostPro untuk konsultasi gratis tentang kebutuhan MC, Event Organizer, dan pelatihan public speaking. Respon cepat 24 jam.",
          mainEntity: {
            "@type": "Organization",
            name: "HostPro - UKKPK UNP",
            contactPoint: [
              {
                "@type": "ContactPoint",
                telephone: schemaPhone,
                contactType: "customer service",
                availableLanguage: ["Indonesian", "English"],
                areaServed: "ID",
              },
              {
                "@type": "ContactPoint",
                email: primaryEmail,
                contactType: "customer service",
                availableLanguage: ["Indonesian", "English"],
                areaServed: "ID",
              },
            ],
          },
        },
      ],
    };
  }, [primaryEmail, primaryPhone]);

  const validateAndBuildPayload = () => {
    const name = formData.name.trim();
    if (name.length < 3) {
      return { error: "Nama minimal 3 karakter." };
    }

    const rawEmail = formData.email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(rawEmail)) {
      return { error: "Format email tidak valid." };
    }

    const phone = formData.phone.trim();
    if (phone.length > 0) {
      const phoneRegex = /^[0-9+()\s-]{8,20}$/;
      if (!phoneRegex.test(phone)) {
        return {
          error:
            "Nomor telepon harus 8-20 karakter dan hanya boleh berisi angka atau simbol + ( ) -.",
        };
      }
    }

    const subject = formData.subject.trim();
    const message = formData.message.trim();

    if (message.length < 10) {
      return { error: "Pesan minimal 10 karakter." };
    }

    if (message.length > 2000) {
      return { error: "Pesan maksimal 2000 karakter." };
    }

    return {
      payload: {
        name,
        email: rawEmail.toLowerCase(),
        phone: phone || undefined,
        subject: subject || undefined,
        message,
        inquiryType: formData.inquiryType,
      },
    };
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (isSubmitting) {
      return;
    }

    const { error, payload } = validateAndBuildPayload();

    if (error || !payload) {
      toast({
        variant: "destructive",
        title: "Validasi gagal",
        description: error ?? "Data tidak valid. Periksa kembali input Anda.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await contactApi.submit(payload);

      toast({
        title: "Pesan Berhasil Dikirim! ✅",
        description:
          response.message ||
          "Terima kasih atas pesan Anda. Tim kami akan merespons dalam 24 jam.",
      });

      setFormData(initialFormState);
    } catch (error) {
      const description =
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mengirim pesan. Coba lagi nanti.";

      toast({
        variant: "destructive",
        title: "Gagal mengirim pesan",
        description,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  return (
    <>
      <DynamicSEO
        title="Hubungi HostPro - Konsultasi Gratis MC & EO Padang | UKKPK UNP"
        description="📞 Hubungi tim HostPro untuk konsultasi GRATIS tentang kebutuhan MC, Event Organizer, dan pelatihan public speaking di Padang, Sumatera Barat. Tim berpengalaman, respon cepat 24 jam!"
        keywords={[
          "kontak hostpro padang",
          "konsultasi mc eo gratis",
          "hubungi event organizer padang",
          "customer service mc padang",
          "konsultasi public speaking sumbar",
          "contact hostpro unp",
          "layanan pelanggan mc eo",
          "konsultasi acara padang",
          "hubungi mc profesional",
          "contact center hostpro",
        ]}
        canonicalUrl="https://hostpro.vercel.app/contact"
        ogType="website"
        jsonLd={contactSchema}
      />

      <Header />
      <main className="pt-20">
        {/* Hero Section */}
        <section className="py-20 bg-gradient-to-br from-blue-900 via-purple-900 to-pink-900 text-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <Badge className="mb-6 bg-white/20 text-white border-white/30">
              <MessageCircle className="w-4 h-4 mr-2" />
              Hubungi Kami
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold mb-6">
              Mari Bicara Tentang
              <span className="block text-gradient bg-gradient-to-r from-blue-400 to-pink-400 bg-clip-text text-transparent">
                Acara Impian Anda
              </span>
            </h1>
            <p className="text-xl text-blue-100 max-w-3xl mx-auto">
              Tim professional kami siap membantu mewujudkan event yang
              memorable. Konsultasi gratis, respon cepat, dan solusi terpercaya
              untuk setiap kebutuhan Anda.
            </p>
          </div>
        </section>

        {/* Contact Methods */}
        <section className="py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                Beragam Cara untuk Terhubung
              </h2>
              <p className="text-xl text-gray-600">
                Pilih cara komunikasi yang paling nyaman untuk Anda
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {isLoadingContactData ? (
                <div className="col-span-full text-center text-gray-500">
                  Memuat informasi kontak...
                </div>
              ) : contactCardsWithLocation.length > 0 ? (
                contactCardsWithLocation.map((method) => {
                  const IconComponent = method.IconComponent;
                  const isClickable = Boolean(method.actionUrl);

                  const handleClick = () => {
                    if (!method.actionUrl) {
                      return;
                    }
                    const target = method.actionUrl.startsWith("mailto:")
                      ? "_self"
                      : method.actionUrl.startsWith("tel:")
                      ? "_self"
                      : "_blank";
                    window.open(
                      method.actionUrl,
                      target,
                      "noopener,noreferrer"
                    );
                  };

                  return (
                    <Card
                      key={method.key}
                      className={`border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform group ${
                        isClickable ? "hover:scale-105 cursor-pointer" : ""
                      }`}
                      onClick={handleClick}
                    >
                      <CardContent className="p-8 text-center">
                        <div
                          className={`w-16 h-16 ${method.color} rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300`}
                        >
                          <IconComponent className="w-8 h-8 text-white" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors duration-300">
                          {method.title}
                        </h3>
                        <p className="text-gray-600 mb-4">
                          {method.description}
                        </p>
                        <div className="space-y-2">
                          <p className="font-semibold text-gray-900">
                            {method.contact}
                          </p>
                          {method.availability ? (
                            <Badge
                              variant="outline"
                              className="text-green-600 border-green-200"
                            >
                              <Clock className="w-3 h-3 mr-1" />
                              {method.availability}
                            </Badge>
                          ) : null}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              ) : (
                <div className="col-span-full text-center text-gray-500">
                  Data kontak belum tersedia.
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Contact Form & Info */}
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
              {/* Contact Form */}
              <div>
                <Card className="border-0 shadow-xl">
                  <CardHeader>
                    <CardTitle className="text-2xl font-bold text-gray-900">
                      Kirim Pesan
                    </CardTitle>
                    <p className="text-gray-600">
                      Ceritakan kebutuhan Anda dan kami akan respons dengan
                      solusi terbaik
                    </p>
                  </CardHeader>

                  <CardContent className="space-y-6">
                    <form onSubmit={handleSubmit} className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="name">Nama Lengkap *</Label>
                          <Input
                            id="name"
                            placeholder="Masukkan nama lengkap"
                            value={formData.name}
                            onChange={(e) =>
                              handleInputChange("name", e.target.value)
                            }
                            disabled={isSubmitting}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="phone">No. Telepon</Label>
                          <Input
                            id="phone"
                            placeholder="08xxxxxxxxxx"
                            value={formData.phone}
                            onChange={(e) =>
                              handleInputChange("phone", e.target.value)
                            }
                            disabled={isSubmitting}
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="email">Email *</Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder="email@example.com"
                          value={formData.email}
                          onChange={(e) =>
                            handleInputChange("email", e.target.value)
                          }
                          disabled={isSubmitting}
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="inquiry-type">Jenis Pertanyaan</Label>
                        <Select
                          value={formData.inquiryType}
                          onValueChange={(value) =>
                            handleInputChange("inquiryType", value)
                          }
                          disabled={isSubmitting}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Pilih jenis pertanyaan" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="booking">
                              Booking MC/EO
                            </SelectItem>
                            <SelectItem value="class">
                              Kelas Public Speaking
                            </SelectItem>
                            <SelectItem value="partnership">
                              Kerjasama/Partnership
                            </SelectItem>
                            <SelectItem value="general">
                              Pertanyaan Umum
                            </SelectItem>
                            <SelectItem value="complaint">
                              Keluhan/Saran
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="subject">Subject</Label>
                        <Input
                          id="subject"
                          placeholder="Ringkasan topik pesan Anda"
                          value={formData.subject}
                          onChange={(e) =>
                            handleInputChange("subject", e.target.value)
                          }
                          disabled={isSubmitting}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="message">Pesan *</Label>
                        <Textarea
                          id="message"
                          placeholder="Jelaskan kebutuhan atau pertanyaan Anda secara detail..."
                          rows={6}
                          minLength={10}
                          value={formData.message}
                          onChange={(e) =>
                            handleInputChange("message", e.target.value)
                          }
                          disabled={isSubmitting}
                          required
                        />
                        <p className="text-xs text-gray-500">
                          Minimal 10 karakter agar tim kami memahami kebutuhan
                          Anda.
                        </p>
                      </div>

                      <Button
                        type="submit"
                        className="w-full gradient-primary hover:opacity-90 transition-all duration-300 transform hover:scale-105"
                        size="lg"
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? (
                          <>
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                            Mengirim...
                          </>
                        ) : (
                          <>
                            <Send className="w-5 h-5 mr-2" />
                            Kirim Pesan
                          </>
                        )}
                      </Button>

                      <p className="text-center text-sm text-gray-500">
                        Dengan mengirim pesan, Anda menyetujui untuk dihubungi
                        oleh tim kami via email atau telepon.
                      </p>
                    </form>
                  </CardContent>
                </Card>
              </div>

              {/* Contact Info & Additional */}
              <div className="space-y-8">
                {/* Quick Info */}
                <Card className="border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-xl font-bold text-gray-900">
                      Informasi Kontak
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <Mail className="w-5 h-5 text-blue-600" />
                      <div>
                        <p className="font-semibold">Email</p>
                        {primaryEmail ? (
                          <a
                            href={primaryEmailLink}
                            className="text-blue-600 hover:underline break-all"
                          >
                            {primaryEmail}
                          </a>
                        ) : (
                          <p className="text-gray-600">Belum tersedia</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <PhoneIconComponent
                        className={`w-5 h-5 ${phoneColorClass}`}
                      />
                      <div>
                        <p className="font-semibold">{phoneLabel}</p>
                        {primaryPhoneLink ? (
                          <a
                            href={primaryPhoneLink}
                            className={`${phoneColorClass} hover:underline`}
                          >
                            {primaryPhone}
                          </a>
                        ) : (
                          <p className="text-gray-600">{primaryPhone}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <MapPin className="w-5 h-5 text-red-600" />
                      <div>
                        <p className="font-semibold">Alamat</p>
                        <p className="text-gray-600">
                          UKKPK UNP
                          <br />
                          Universitas Negeri Padang
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Office Hours */}
                <Card className="border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-xl font-bold text-gray-900">
                      Jam Operasional
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Senin - Jumat</span>
                        <span className="font-semibold">08:00 - 17:00 WIB</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Sabtu</span>
                        <span className="font-semibold">08:00 - 14:00 WIB</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Minggu</span>
                        <span className="text-red-600">Tutup</span>
                      </div>
                      <hr className="my-3" />
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">WhatsApp Support</span>
                        <Badge className="gradient-accent-1 text-white border-0">
                          24/7
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Social Media */}
                <Card className="border-0 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-xl font-bold text-gray-900">
                      Follow Us
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      {isLoadingContactData ? (
                        <div className="col-span-full text-center text-gray-500">
                          Memuat sosial media...
                        </div>
                      ) : socialCards.length > 0 ? (
                        socialCards.map((social) => {
                          const IconComponent = social.IconComponent;
                          return (
                            <a
                              key={social.key}
                              href={social.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center space-x-3 p-3 rounded-lg border border-gray-200 hover:shadow-md transition-all duration-300 transform hover:scale-105 group"
                            >
                              <div
                                className={`w-10 h-10 bg-gradient-to-br ${social.gradient} rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}
                              >
                                <IconComponent className="w-5 h-5 text-white" />
                              </div>
                              <div>
                                <p className="font-semibold text-sm text-gray-900">
                                  {social.name}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {social.handle}
                                </p>
                              </div>
                            </a>
                          );
                        })
                      ) : (
                        <div className="col-span-full text-center text-gray-500">
                          Kanal sosial belum tersedia.
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Stats */}
                <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-purple-50">
                  <CardContent className="p-6">
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <Users className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                        <div className="text-2xl font-bold text-gray-900">
                          2.5K+
                        </div>
                        <div className="text-sm text-gray-600">
                          Happy Clients
                        </div>
                      </div>
                      <div>
                        <Award className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                        <div className="text-2xl font-bold text-gray-900">
                          500+
                        </div>
                        <div className="text-sm text-gray-600">Events Done</div>
                      </div>
                      <div>
                        <HeartHandshake className="w-8 h-8 text-pink-600 mx-auto mb-2" />
                        <div className="text-2xl font-bold text-gray-900">
                          4.9/5
                        </div>
                        <div className="text-sm text-gray-600">Rating</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-16 bg-gray-50">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                Frequently Asked Questions
              </h2>
              <p className="text-xl text-gray-600">
                Pertanyaan yang sering diajukan seputar layanan HostPro
              </p>
            </div>

            <div className="space-y-6">
              {faqItems.map((item, index) => (
                <Card
                  key={index}
                  className="border-0 shadow-md hover:shadow-lg transition-shadow duration-300"
                >
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-4">
                      <div className="w-8 h-8 gradient-primary rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
                        <span className="text-white font-bold text-sm">Q</span>
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900 mb-2">
                          {item.question}
                        </h4>
                        <p className="text-gray-600 leading-relaxed">
                          {item.answer}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="text-center mt-8">
              <p className="text-gray-600 mb-4">
                Masih ada pertanyaan lain? Jangan ragu untuk menghubungi kami!
              </p>
              <Button className="gradient-accent-1 hover:opacity-90 transition-opacity duration-300">
                <MessageCircle className="w-4 h-4 mr-2" />
                Chat dengan CS
              </Button>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
