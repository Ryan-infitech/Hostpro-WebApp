"use client";
import { FC, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageCircle, ExternalLink, Users, CheckCircle2 } from "lucide-react";

interface WhatsAppGroupCardProps {
  title: string;
  description?: string;
  groupUrl: string;
}

export const WhatsAppGroupCard: FC<WhatsAppGroupCardProps> = ({
  title,
  description,
  groupUrl,
}) => {
  const [hasJoined, setHasJoined] = useState(false);

  const handleJoinGroup = () => {
    if (groupUrl) {
      window.open(groupUrl, "_blank");
      setHasJoined(true);
    }
  };

  return (
    <Card className="border rounded-xl bg-white shadow-sm">
      <CardContent className="p-6 space-y-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="p-3 rounded-lg bg-green-50">
            <MessageCircle className="w-6 h-6 text-green-600" />
          </div>
          <div className="flex-1">
            <h2 className="font-semibold text-gray-900 text-base mb-1">
              {title}
            </h2>
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <Users className="w-3 h-3" />
              Grup WhatsApp Kelas
            </p>
          </div>
        </div>

        {/* Description */}
        <div className="bg-green-50 rounded-lg p-4">
          <p className="text-sm text-gray-700 leading-relaxed">
            {description ||
              "Bergabunglah dengan grup WhatsApp untuk diskusi dan berbagi pengalaman dengan peserta lainnya. Anda dapat bertanya, berbagi tips, dan mendapatkan update terbaru dari mentor."}
          </p>
        </div>

        {/* Features */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-gray-700 mb-2">
            Yang bisa Anda lakukan di grup:
          </p>
          <div className="grid gap-2">
            {[
              "💬 Diskusi dengan sesama peserta",
              "🤝 Networking dan kolaborasi",
              "📢 Update materi dan jadwal",
              "❓ Tanya jawab dengan mentor",
            ].map((feature, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 text-xs text-gray-600"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-green-600 flex-shrink-0" />
                <span>{feature}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Join Button */}
        <div className="pt-2">
          <Button
            size="lg"
            className={`w-full ${
              hasJoined
                ? "bg-green-100 hover:bg-green-200 text-green-700 border border-green-300"
                : "bg-green-600 hover:bg-green-700 text-white"
            }`}
            onClick={handleJoinGroup}
          >
            <MessageCircle className="w-5 h-5 mr-2" />
            {hasJoined ? "Buka Grup WhatsApp Lagi" : "Gabung Grup WhatsApp"}
            <ExternalLink className="w-4 h-4 ml-2" />
          </Button>
          {hasJoined && (
            <p className="text-xs text-green-600 text-center mt-2 flex items-center justify-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Link telah dibuka di tab baru
            </p>
          )}
        </div>

        {/* Info */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <p className="text-xs text-blue-800 leading-relaxed">
            <span className="font-medium">💡 Tips:</span> Pastikan WhatsApp
            sudah terinstall di perangkat Anda. Link akan membuka aplikasi
            WhatsApp secara otomatis.
          </p>
        </div>

        {/* Rules */}
        <div className="pt-2 border-t">
          <p className="text-xs font-medium text-gray-700 mb-2">Aturan Grup:</p>
          <ul className="text-xs text-gray-600 space-y-1 ml-4 list-disc">
            <li>Gunakan bahasa yang sopan dan santun</li>
            <li>Jaga privasi sesama anggota</li>
            <li>Diskusi harus relevan dengan materi kelas</li>
            <li>Dilarang spam atau promosi tanpa izin</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};
