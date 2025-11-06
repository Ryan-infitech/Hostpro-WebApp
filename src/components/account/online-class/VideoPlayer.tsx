"use client";
import { FC, useState, useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { PlayCircle, Clock, Shield, AlertCircle, Loader2 } from "lucide-react";
import { tokenManager } from "@/lib/api";

interface VideoPlayerProps {
  title: string;
  publicId: string; // Cloudinary video public ID
  description?: string;
  duration?: string;
}

export const VideoPlayer: FC<VideoPlayerProps> = ({
  title,
  publicId,
  description,
  duration,
}) => {
  const [signedUrl, setSignedUrl] = useState<string>("");
  const [streamingUrl, setStreamingUrl] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    console.log("VideoPlayer mounted with publicId:", publicId);
    if (publicId) {
      fetchSignedUrl();
    } else {
      console.warn("⚠️ VideoPlayer: No publicId provided!");
      setLoading(false);
      setError("Video ID tidak ditemukan. Harap upload video terlebih dahulu.");
    }
  }, [publicId]);

  // Fetch signed URL from backend
  const fetchSignedUrl = async () => {
    try {
      setLoading(true);
      setError("");

      const token = tokenManager.getAccessToken();

      if (!token) {
        throw new Error("No access token found. Please login again.");
      }

      console.log("🎬 Fetching signed URL for:", {
        publicId,
        tokenExists: !!token,
        apiUrl: process.env.NEXT_PUBLIC_API_URL,
      });

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/videos/signed-url`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            publicId,
            expiresIn: 7200, // 2 hours
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("❌ Failed to fetch video URL:", {
          status: response.status,
          error: errorData,
        });
        throw new Error(errorData.error || "Failed to fetch video URL");
      }

      const data = await response.json();
      console.log("✅ Got signed URLs");

      setSignedUrl(data.signedUrl);
      setStreamingUrl(data.streamingUrl);
      setLoading(false);
    } catch (err: any) {
      console.error("❌ Failed to fetch video URL:", err);
      setError(err.message || "Gagal memuat video. Silakan refresh halaman.");
      setLoading(false);
    }
  };

  // Prevent video download and right-click
  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.addEventListener("contextmenu", (e) => e.preventDefault());
    }

    return () => {
      if (video) {
        video.removeEventListener("contextmenu", (e) => e.preventDefault());
      }
    };
  }, [signedUrl]);

  return (
    <>
      {/* Disable text selection and prevent copy */}
      <style jsx global>{`
        .video-container {
          -webkit-user-select: none;
          -moz-user-select: none;
          -ms-user-select: none;
          user-select: none;
        }

        .video-container video {
          pointer-events: auto;
        }

        /* Disable screenshot on some browsers */
        video::-webkit-media-controls-download-button {
          display: none !important;
        }

        video::-webkit-media-controls-enclosure {
          overflow: hidden !important;
        }

        video::-webkit-media-controls-panel {
          width: calc(100% + 30px) !important;
        }
      `}</style>

      <Card className="border rounded-xl bg-white shadow-sm">
        <CardContent className="p-0">
          {/* Video Player */}
          <div className="relative aspect-video bg-gray-900 overflow-hidden video-container">
            {loading ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                <Loader2 className="w-12 h-12 animate-spin mb-4" />
                <p className="text-sm">Memuat video...</p>
              </div>
            ) : error ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white bg-red-900/20">
                <AlertCircle className="w-12 h-12 mb-4 text-red-400" />
                <p className="text-sm text-red-400">{error}</p>
                <button
                  onClick={fetchSignedUrl}
                  className="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-sm transition-colors"
                >
                  Coba Lagi
                </button>
              </div>
            ) : signedUrl ? (
              <video
                ref={videoRef}
                className="w-full h-full"
                controls
                controlsList="nodownload"
                disablePictureInPicture
                playsInline
                preload="metadata"
                onContextMenu={(e) => e.preventDefault()}
                style={{
                  objectFit: "contain",
                }}
              >
                {/* HLS streaming for better quality and performance */}
                {streamingUrl && (
                  <source src={streamingUrl} type="application/x-mpegURL" />
                )}
                {/* Fallback to MP4 */}
                <source src={signedUrl} type="video/mp4" />
                Browser Anda tidak mendukung video HTML5.
              </video>
            ) : null}

            {/* Security Overlay - Prevent screen recording indicators */}
            <div className="absolute top-0 right-0 p-2 bg-black/50 backdrop-blur-sm rounded-bl-lg">
              <div className="flex items-center gap-1 text-xs text-white/70">
                <Shield className="w-3 h-3" />
                <span>Protected</span>
              </div>
            </div>
          </div>

          {/* Video Info */}
          <div className="p-6 space-y-4">
            {/* Title & Duration */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  {title}
                </h3>
                {description && (
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {description}
                  </p>
                )}
              </div>
              {duration && (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 rounded-lg shrink-0">
                  <Clock className="w-4 h-4 text-blue-600" />
                  <span className="text-sm font-medium text-blue-700">
                    {duration}
                  </span>
                </div>
              )}
            </div>

            {/* Security Notice */}
            <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <Shield className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-amber-900 mb-1">
                  Video Dilindungi
                </p>
                <p className="text-xs text-amber-700 leading-relaxed">
                  Video ini dilindungi dan hanya dapat ditonton di platform ini.
                  Download, screenshot, dan screen recording tidak diizinkan.
                </p>
              </div>
            </div>

            {/* Learning Tips */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <PlayCircle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-900 mb-0.5">
                    Tonton dengan Fokus
                  </p>
                  <p className="text-xs text-gray-600">
                    Pastikan koneksi stabil untuk pengalaman terbaik
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <Clock className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-900 mb-0.5">
                    Belajar Bertahap
                  </p>
                  <p className="text-xs text-gray-600">
                    Pause dan ulangi bagian yang sulit
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  );
};
