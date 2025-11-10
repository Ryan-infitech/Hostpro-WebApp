"use client";

import Link from "next/link";
import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Mic,
  Mail,
  Phone,
  MapPin,
  Facebook,
  Instagram,
  Twitter,
  Youtube,
  GraduationCap,
  Calendar,
  Globe,
  MessageCircle,
} from "lucide-react";
import {
  customPageApi,
  type ContactMethod,
  type ContactSocialLink,
} from "@/lib/api/custom-page";

const SOCIAL_ICON_MAP: Record<string, typeof Instagram> = {
  instagram: Instagram,
  facebook: Facebook,
  youtube: Youtube,
  twitter: Twitter,
};

export default function Footer() {
  const [contactMethodsData, setContactMethodsData] = useState<ContactMethod[]>(
    []
  );
  const [socialLinksData, setSocialLinksData] = useState<ContactSocialLink[]>(
    []
  );

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        const [methods, socials] = await Promise.all([
          customPageApi.getContactMethods(),
          customPageApi.getContactSocialLinks(),
        ]);

        if (!isMounted) return;

        setContactMethodsData(methods);
        setSocialLinksData(socials);
      } catch (error) {
        console.error("Failed to load footer contact data:", error);
      }
    };

    void load();

    return () => {
      isMounted = false;
    };
  }, []);

  const emailMethod = useMemo(() => {
    return contactMethodsData.find((method) => {
      const key = (method.icon ?? method.title ?? "").trim().toLowerCase();
      return key === "mail" || key === "email";
    });
  }, [contactMethodsData]);

  const phoneMethod = useMemo(() => {
    return contactMethodsData.find((method) => {
      const key = (method.icon ?? method.title ?? "").trim().toLowerCase();
      return key === "phone" || key === "whatsapp";
    });
  }, [contactMethodsData]);

  const locationMethod = useMemo(() => {
    return contactMethodsData.find((method) => {
      const key = (method.icon ?? method.title ?? "").trim().toLowerCase();
      return key === "location" || key === "kantor" || key.includes("alamat");
    });
  }, [contactMethodsData]);

  const activeSocialLinks = useMemo(() => {
    return socialLinksData
      .filter((item) => Boolean(item.url?.trim()))
      .sort((a, b) => a.order - b.order)
      .map((item) => {
        const key = (item.icon ?? item.name ?? "").trim().toLowerCase();
        const IconComponent = SOCIAL_ICON_MAP[key] ?? Globe;
        return {
          key: item.id,
          IconComponent,
          name: item.name,
          url: item.url,
        };
      });
  }, [socialLinksData]);

  const primaryEmail = emailMethod?.contact?.trim() || "";
  const primaryPhone = phoneMethod?.contact?.trim() || "";
  const primaryLocation = locationMethod?.contact?.trim() || "";

  return (
    <footer className="bg-gradient-to-br from-[#fff0be] via-[#eb458c] to-[#474ed6] text-white relative overflow-hidden">
      {/* Background pattern overlay for better text contrast */}
      <div className="absolute inset-0 bg-gradient-to-br from-black/25 via-black/20 to-black/30"></div>
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company Info */}
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <img
                  src="/images/logo-white.png"
                  alt="HostPro Logo"
                  className="h-10 w-auto transform group-hover:scale-110 transition-transform duration-300"
                />
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-bold text-white drop-shadow-lg">
                  HostPro
                </span>
              </div>
            </div>
            <p className="text-white text-sm leading-relaxed font-medium drop-shadow-lg">
              Platform digital inovatif untuk kebutuhan jasa MC, Event
              Organizer, dan kelas public speaking yang dikembangkan dengan
              semangat kreatif mahasiswa UKKPK UNP.
            </p>
            {activeSocialLinks.length > 0 && (
              <div className="flex space-x-2">
                {activeSocialLinks.map((social) => {
                  const IconComponent = social.IconComponent;
                  return (
                    <Button
                      key={social.key}
                      size="icon"
                      variant="ghost"
                      className="hover:bg-white/25 text-white hover:text-white border border-white/40 hover:border-white/60 transition-all duration-300 shadow-lg hover:shadow-xl"
                      onClick={() =>
                        window.open(social.url, "_blank", "noopener,noreferrer")
                      }
                    >
                      <IconComponent className="w-4 h-4" />
                    </Button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Services */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-white drop-shadow-lg border-b border-white/40 pb-2">
              Layanan Kami
            </h3>
            <ul className="space-y-3">
              <li>
                <Link
                  href="/booking"
                  className="flex items-center space-x-3 text-white hover:text-white transition-colors duration-300 group p-2 rounded-lg hover:bg-white/20 font-medium drop-shadow-lg"
                >
                  <Mic className="w-5 h-5 group-hover:text-blue-300 text-white" />
                  <span className="font-medium">MC Profesional</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/booking"
                  className="flex items-center space-x-3 text-white hover:text-white transition-colors duration-300 group p-2 rounded-lg hover:bg-white/20 font-medium drop-shadow-lg"
                >
                  <Calendar className="w-5 h-5 group-hover:text-purple-300 text-white" />
                  <span className="font-medium">Event Organizer</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/online-class"
                  className="flex items-center space-x-3 text-white hover:text-white transition-colors duration-300 group p-2 rounded-lg hover:bg-white/20 font-medium drop-shadow-lg"
                >
                  <GraduationCap className="w-5 h-5 group-hover:text-green-300 text-white" />
                  <span className="font-medium">Kelas Public Speaking</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="flex items-center space-x-3 text-white hover:text-white transition-colors duration-300 group p-2 rounded-lg hover:bg-white/20 font-medium drop-shadow-lg"
                >
                  <Mail className="w-5 h-5 group-hover:text-orange-300 text-white" />
                  <span className="font-medium">Konsultasi</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-white drop-shadow-lg border-b border-white/40 pb-2">
              Menu Cepat
            </h3>
            <ul className="space-y-3">
              <li>
                <Link
                  href="/"
                  className="text-white hover:text-white transition-colors duration-300 font-medium p-2 block rounded-lg hover:bg-white/20 drop-shadow-lg"
                >
                  Beranda
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="text-white hover:text-white transition-colors duration-300 font-medium p-2 block rounded-lg hover:bg-white/20 drop-shadow-lg"
                >
                  Tentang Kami
                </Link>
              </li>
              <li>
                <Link
                  href="/portfolio"
                  className="text-white hover:text-white transition-colors duration-300 font-medium p-2 block rounded-lg hover:bg-white/20 drop-shadow-lg"
                >
                  Portfolio
                </Link>
              </li>
              <li>
                <Link
                  href="/testimonials"
                  className="text-white hover:text-white transition-colors duration-300 font-medium p-2 block rounded-lg hover:bg-white/20 drop-shadow-lg"
                >
                  Testimoni
                </Link>
              </li>
              <li>
                <Link
                  href="/faq"
                  className="text-white hover:text-white transition-colors duration-300 font-medium p-2 block rounded-lg hover:bg-white/20 drop-shadow-lg"
                >
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-white drop-shadow-lg border-b border-white/40 pb-2">
              Kontak
            </h3>
            <div className="space-y-4">
              {primaryEmail && (
                <div className="flex items-start space-x-3 p-3 rounded-lg bg-white/15 hover:bg-white/25 transition-colors duration-300">
                  <Mail className="w-5 h-5 text-blue-300 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm text-white font-bold drop-shadow-lg">
                      {emailMethod?.title || "Email"}
                    </p>
                    <a
                      href={
                        emailMethod?.actionUrl?.trim() ||
                        `mailto:${primaryEmail}`
                      }
                      className="text-white hover:text-blue-200 transition-colors duration-300 font-medium drop-shadow-lg"
                    >
                      {primaryEmail}
                    </a>
                  </div>
                </div>
              )}
              {primaryPhone && (
                <div className="flex items-start space-x-3 p-3 rounded-lg bg-white/15 hover:bg-white/25 transition-colors duration-300">
                  {phoneMethod?.icon?.toLowerCase() === "whatsapp" ? (
                    <MessageCircle className="w-5 h-5 text-green-300 flex-shrink-0 mt-0.5" />
                  ) : (
                    <Phone className="w-5 h-5 text-green-300 flex-shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="text-sm text-white font-bold drop-shadow-lg">
                      {phoneMethod?.title || "Telepon"}
                    </p>
                    <a
                      href={
                        phoneMethod?.actionUrl?.trim() ||
                        `tel:${primaryPhone.replace(/[^0-9+]/g, "")}`
                      }
                      className="text-white hover:text-green-200 transition-colors duration-300 font-medium drop-shadow-lg"
                    >
                      {primaryPhone}
                    </a>
                  </div>
                </div>
              )}
              {primaryLocation && (
                <div className="flex items-start space-x-3 p-3 rounded-lg bg-white/15 hover:bg-white/25 transition-colors duration-300">
                  <MapPin className="w-5 h-5 text-red-300 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm text-white font-bold drop-shadow-lg">
                      {locationMethod?.title || "Alamat"}
                    </p>
                    <p className="text-white text-sm font-medium drop-shadow-lg">
                      {primaryLocation}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <Separator className="my-8 bg-white/40" />

        {/* Bottom Section */}
        <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <div className="text-center md:text-left">
            <p className="text-white text-sm font-medium drop-shadow-lg">
              © 2025 HostPro. Semua hak dilindungi.
            </p>
          </div>
          <div className="flex space-x-6 text-sm">
            <Link
              href="/privacy-policy"
              className="text-white hover:text-white transition-colors duration-300 font-medium hover:underline drop-shadow-lg"
            >
              Kebijakan Privasi
            </Link>
            <Link
              href="/terms-of-service"
              className="text-white hover:text-white transition-colors duration-300 font-medium hover:underline drop-shadow-lg"
            >
              Syarat & Ketentuan
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
