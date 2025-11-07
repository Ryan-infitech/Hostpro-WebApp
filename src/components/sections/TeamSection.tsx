"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Users,
  Award,
  Mail,
  Phone,
  Linkedin,
  Instagram,
  ExternalLink,
} from "lucide-react";
import {
  customPageApi,
  TeamMember as TeamMemberRecord,
} from "@/lib/api/custom-page";

type TeamMember = TeamMemberRecord;

export default function TeamSection() {
  const [isVisible, setIsVisible] = useState(false);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    const section = document.getElementById("team-section");
    if (section) observer.observe(section);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let isMounted = true;

    const fetchTeamMembers = async () => {
      try {
        setIsLoading(true);
        setLoadError(null);
        const members = await customPageApi.getTeamMembers();
        if (!isMounted) {
          return;
        }
        const activeMembers = members.filter((member) => member.isActive);
        setTeamMembers(activeMembers);
      } catch (error) {
        if (!isMounted) {
          return;
        }
        const message =
          error instanceof Error
            ? error.message
            : "Gagal memuat data tim profesional";
        setLoadError(message);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void fetchTeamMembers();

    return () => {
      isMounted = false;
    };
  }, []);

  const orderedMembers = useMemo(
    () => [...teamMembers].sort((a, b) => a.order - b.order),
    [teamMembers]
  );

  const openModal = (member: TeamMember) => {
    setSelectedMember(member);
    setIsModalOpen(true);
  };

  const handleDialogChange = (open: boolean) => {
    setIsModalOpen(open);
    if (!open) {
      setSelectedMember(null);
    }
  };

  const buildWhatsAppLink = (
    phone: string | null | undefined
  ): string | null => {
    if (!phone) {
      return null;
    }

    const normalized = phone.replace(/[^0-9+]/g, "");
    if (!normalized) {
      return null;
    }

    let digits = normalized;
    if (digits.startsWith("+")) {
      digits = digits.slice(1);
    }
    if (digits.startsWith("0")) {
      digits = `62${digits.slice(1)}`;
    }

    return `https://wa.me/${digits}`;
  };

  return (
    <section
      id="team-section"
      className="py-24 bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className={`text-center mb-16 transform transition-all duration-1000 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"
          }`}
        >
          <Badge
            variant="secondary"
            className="mb-4 bg-purple-100 text-purple-700 hover:bg-purple-200 transition-colors duration-300"
          >
            <Users className="w-3 h-3 mr-1" />
            Tim Profesional
          </Badge>
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Bertemu dengan <span className="text-gradient">Tim Ahli</span> Kami
          </h2>
          <p className="text-xl text-gray-600 max-w-4xl mx-auto leading-relaxed">
            Tim HostPro terdiri dari para profesional berpengalaman yang
            berdedikasi memberikan layanan terbaik dalam bidang MC, Event
            Organizer, dan Public Speaking.
          </p>
        </div>

        <div
          className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 transform transition-all duration-1000 delay-200 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"
          }`}
        >
          {isLoading && (
            <div className="col-span-full text-center text-gray-500">
              Memuat tim profesional...
            </div>
          )}
          {loadError && !isLoading && (
            <div className="col-span-full text-center text-red-600">
              {loadError}
            </div>
          )}
          {!isLoading && !loadError && orderedMembers.length === 0 && (
            <div className="col-span-full text-center text-gray-500">
              Tim profesional belum tersedia untuk ditampilkan.
            </div>
          )}

          {orderedMembers.map((member, index) => {
            const eventsCount = member.totalEvents ?? 0;
            return (
              <Card
                key={member.id}
                className="group overflow-hidden border-0 shadow-lg hover:shadow-2xl transition-all duration-500 transform hover:scale-105 cursor-pointer"
                onClick={() => openModal(member)}
                style={{ animationDelay: `${index * 150}ms` }}
              >
                <div className="relative aspect-square overflow-hidden">
                  <img
                    src={member.imageUrl}
                    alt={member.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                  <div className="absolute inset-0 flex flex-col justify-end p-6 opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-white">
                    <div className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
                      <p className="text-sm mb-2">Klik untuk detail lengkap</p>
                      <div className="flex items-center space-x-2 text-sm">
                        <Award className="w-4 h-4 text-yellow-300" />
                        <span>{eventsCount}+ events sukses</span>
                      </div>
                    </div>
                  </div>

                  <div className="absolute top-4 right-4">
                    <Badge className="gradient-primary text-white border-0">
                      {eventsCount}+ events
                    </Badge>
                  </div>
                </div>

                <CardContent className="p-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors duration-300">
                    {member.name}
                  </h3>
                  <p className="text-blue-600 font-medium mb-1">
                    {member.position}
                  </p>
                  <p className="text-gray-600 text-sm mb-4">
                    {member.expertise || "Profesional HostPro"}
                  </p>

                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <div className="flex items-center space-x-1">
                      <Award className="w-4 h-4" />
                      <span>{eventsCount}+ Events</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <ExternalLink className="w-4 h-4" />
                      <span>View Profile</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div
          className={`text-center mt-16 transform transition-all duration-1000 delay-700 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"
          }`}
        >
          <div className="bg-white/60 backdrop-blur-md rounded-2xl p-8 max-w-2xl mx-auto">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">
              Siap Berkolaborasi dengan Tim Terbaik?
            </h3>
            <p className="text-gray-600 mb-6">
              Hubungi kami sekarang dan wujudkan event impian Anda bersama tim
              profesional HostPro.
            </p>
            <Button
              size="lg"
              className="gradient-primary hover:opacity-90 transition-all duration-300 transform hover:scale-105"
              asChild
            >
              <Link href="/contact">
                <Mail className="w-5 h-5 mr-2" />
                Konsultasi Gratis
              </Link>
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={isModalOpen} onOpenChange={handleDialogChange}>
        <DialogContent className="max-w-4xl w-[95%] sm:w-[90%] md:w-auto max-h-[95vh] md:max-h-[90vh] rounded-2xl border-0 shadow-2xl p-0 overflow-hidden">
          <div className="modal-scrollbar overflow-y-auto overflow-x-hidden h-full max-h-[95vh] md:max-h-[90vh]">
            <div className="p-4 sm:p-6">
              {selectedMember && (
                <>
                  <DialogHeader className="pb-4">
                    <DialogTitle className="text-2xl font-bold text-gray-900">
                      {selectedMember.name}
                    </DialogTitle>
                    <DialogDescription className="text-lg text-blue-600 font-medium">
                      {selectedMember.position}
                      {selectedMember.expertise
                        ? ` • ${selectedMember.expertise}`
                        : ""}
                    </DialogDescription>
                  </DialogHeader>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-6">
                    <div className="space-y-6">
                      <div className="relative">
                        <img
                          src={selectedMember.imageUrl}
                          alt={selectedMember.name}
                          className="w-full aspect-square object-cover rounded-2xl shadow-lg"
                        />
                        <div className="absolute -bottom-4 left-4">
                          <div className="bg-white rounded-xl p-3 shadow-lg flex items-center space-x-2">
                            <Award className="w-5 h-5 text-blue-500" />
                            <span className="font-bold text-gray-900">
                              {`${
                                selectedMember.totalEvents ?? 0
                              }+ events berhasil`}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                        <h4 className="font-semibold text-gray-900 mb-3">
                          Kontak
                        </h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center space-x-2">
                            <Mail className="w-4 h-4 text-gray-500" />
                            {selectedMember.contactEmail ? (
                              <a
                                href={`mailto:${selectedMember.contactEmail}`}
                                className="text-blue-600 hover:underline"
                              >
                                {selectedMember.contactEmail}
                              </a>
                            ) : (
                              <span className="text-gray-500">
                                Tidak tersedia
                              </span>
                            )}
                          </div>
                          <div className="flex items-center space-x-2">
                            <Phone className="w-4 h-4 text-gray-500" />
                            {selectedMember.contactPhone ? (
                              <a
                                href={`tel:${selectedMember.contactPhone}`}
                                className="text-blue-600 hover:underline"
                              >
                                {selectedMember.contactPhone}
                              </a>
                            ) : (
                              <span className="text-gray-500">
                                Tidak tersedia
                              </span>
                            )}
                          </div>
                          <div className="flex items-center space-x-2">
                            <Linkedin className="w-4 h-4 text-gray-500" />
                            <span className="text-gray-700">
                              {selectedMember.contactLinkedin ??
                                "Tidak tersedia"}
                            </span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Instagram className="w-4 h-4 text-gray-500" />
                            <span className="text-gray-700">
                              {selectedMember.contactInstagram ??
                                "Tidak tersedia"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-3">
                          Tentang
                        </h4>
                        <p className="text-gray-600 leading-relaxed">
                          {selectedMember.bio ||
                            "Profil profesional akan segera tersedia."}
                        </p>
                      </div>

                      <div>
                        <h4 className="font-semibold text-gray-900 mb-3">
                          Keahlian
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {selectedMember.specialties.length > 0 ? (
                            selectedMember.specialties.map(
                              (specialty, index) => (
                                <Badge
                                  key={`${selectedMember.id}-specialty-${index}`}
                                  variant="outline"
                                  className="text-blue-600 border-blue-200 hover:bg-blue-50"
                                >
                                  {specialty}
                                </Badge>
                              )
                            )
                          ) : (
                            <span className="text-gray-500 text-sm">
                              Data keahlian belum tersedia.
                            </span>
                          )}
                        </div>
                      </div>

                      <div>
                        <h4 className="font-semibold text-gray-900 mb-3">
                          Pencapaian
                        </h4>
                        {selectedMember.achievements.length > 0 ? (
                          <ul className="space-y-2">
                            {selectedMember.achievements.map(
                              (achievement, index) => (
                                <li
                                  key={`${selectedMember.id}-achievement-${index}`}
                                  className="flex items-center space-x-2"
                                >
                                  <Award className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                                  <span className="text-gray-600">
                                    {achievement}
                                  </span>
                                </li>
                              )
                            )}
                          </ul>
                        ) : (
                          <p className="text-gray-500 text-sm">
                            Pencapaian belum tersedia.
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-4">
                        <div className="bg-blue-50 rounded-xl p-4 text-center">
                          <div className="text-2xl font-bold text-blue-600">
                            {selectedMember.totalEvents ?? 0}+
                          </div>
                          <div className="text-sm text-gray-600">
                            Events Handled
                          </div>
                        </div>
                      </div>

                      {(() => {
                        const whatsappLink = buildWhatsAppLink(
                          selectedMember.contactPhone
                        );
                        const firstName = selectedMember.name.split(" ")[0];

                        if (!whatsappLink) {
                          return (
                            <Button
                              className="w-full gradient-primary hover:opacity-90 transition-opacity duration-300"
                              disabled
                            >
                              <Phone className="w-4 h-4 mr-2" />
                              Kontak tidak tersedia
                            </Button>
                          );
                        }

                        return (
                          <Button
                            className="w-full gradient-primary hover:opacity-90 transition-opacity duration-300"
                            asChild
                          >
                            <a
                              href={whatsappLink}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Phone className="w-4 h-4 mr-2" />
                              Hubungi {firstName} via WhatsApp
                            </a>
                          </Button>
                        );
                      })()}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
