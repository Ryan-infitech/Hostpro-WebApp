"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  Play,
  Star,
  StarHalf,
  Users,
  Award,
  Sparkles,
} from "lucide-react";
import {
  customPageApi,
  HeroSection as HeroSectionData,
  HeroSlide,
  HeroGalleryImage,
} from "@/lib/api/custom-page";

const floatingElements = [
  {
    icon: Star,
    color: "text-yellow-400",
    position: "top-20 right-10 md:right-20",
    delay: 0,
  },
  {
    icon: Users,
    color: "text-blue-400",
    position: "top-40 right-20 md:right-40 lg:right-80",
    delay: 1000,
  },
  {
    icon: Award,
    color: "text-purple-400",
    position: "bottom-40 right-10 md:right-40",
    delay: 2000,
  },
  {
    icon: Sparkles,
    color: "text-pink-400",
    position: "top-60 right-30 md:right-60",
    delay: 1500,
  },
];

interface GalleryPhoto {
  src: string;
  alt: string;
  category: string;
}

const FALLBACK_SUBTITLE =
  "Platform digital inovatif yang menghubungkan Anda dengan MC profesional, EO kreatif, dan kelas public speaking terbaik.";
const FALLBACK_RATING_COPY = "4.9/5";
const FALLBACK_RATING_LABEL = "Berdasarkan 200+ review";

export default function HeroSection() {
  const [heroData, setHeroData] = useState<HeroSectionData | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const fetchHeroSection = async () => {
      try {
        const data = await customPageApi.getHeroSection();
        if (!isMounted) {
          return;
        }
        setHeroData(data);
      } catch (error) {
        if (!isMounted) {
          return;
        }
        console.error("Failed to load hero section", error);
        setHeroData(null);
      }
    };

    void fetchHeroSection();

    return () => {
      isMounted = false;
    };
  }, []);

  const heroSlides = useMemo<HeroSlide[]>(() => {
    if (!heroData || !heroData.slides) {
      return [];
    }

    return heroData.slides
      .filter((slide) => slide.isActive ?? true)
      .sort((a, b) => a.order - b.order);
  }, [heroData]);

  const heroGallery = useMemo<HeroGalleryImage[]>(() => {
    if (!heroData || !heroData.gallery) {
      return [];
    }

    return heroData.gallery
      .filter((item) => item.isActive ?? true)
      .sort((a, b) => a.position - b.position);
  }, [heroData]);

  const backgroundImages = useMemo<string[]>(() => {
    return heroSlides
      .map((slide) => slide.imageUrl)
      .filter((imageUrl): imageUrl is string => Boolean(imageUrl));
  }, [heroSlides]);

  useEffect(() => {
    if (backgroundImages.length === 0) {
      setCurrentImageIndex(0);
      return;
    }

    setCurrentImageIndex(0);

    if (backgroundImages.length === 1) {
      return;
    }

    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % backgroundImages.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [backgroundImages]);

  const heroTitle = heroData?.title?.trim();
  const displaySubtitle = heroData?.subtitle?.trim() || FALLBACK_SUBTITLE;

  const ratingValue =
    heroData && heroData.rating !== null && heroData.rating !== undefined
      ? Number(heroData.rating).toFixed(1)
      : null;

  const ratingNumber = useMemo(() => {
    const fallbackNumber = parseFloat(FALLBACK_RATING_COPY);
    if (ratingValue === null) {
      return Number.isFinite(fallbackNumber) ? fallbackNumber : 0;
    }

    const parsed = Number(ratingValue);
    if (!Number.isFinite(parsed)) {
      return Number.isFinite(fallbackNumber) ? fallbackNumber : 0;
    }

    return Math.min(Math.max(parsed, 0), 5);
  }, [ratingValue]);

  const ratingCopy = useMemo(() => {
    const baseRating = ratingValue || FALLBACK_RATING_COPY;
    const label = heroData?.ratingLabel?.trim() || FALLBACK_RATING_LABEL;
    return `${baseRating} ${label}`;
  }, [heroData, ratingValue]);

  const starRatings = useMemo(() => {
    const totalStars = 5;
    return Array.from({ length: totalStars }, (_, index) => {
      const starPosition = index + 1;
      if (ratingNumber >= starPosition) {
        return "full" as const;
      }

      if (ratingNumber >= starPosition - 0.5) {
        return "half" as const;
      }

      return "empty" as const;
    });
  }, [ratingNumber]);

  const galleryPhotos = useMemo<GalleryPhoto[]>(() => {
    return heroGallery.map((item) => ({
      src: item.imageUrl,
      alt: item.title?.trim() ?? "",
      category: item.tag?.trim() ?? "",
    }));
  }, [heroGallery]);

  const [primaryPhoto, secondaryPhoto, thirdPhoto, fourthPhoto, fifthPhoto] =
    galleryPhotos;

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden py-20 lg:py-0">
      {/* Background Slideshow with optimized overlays */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Background images without transition animation */}
        <div className="absolute inset-0 z-[1]">
          {backgroundImages.map((imageUrl, index) => (
            <div
              key={index}
              className={`absolute inset-0 ${
                index === currentImageIndex ? "opacity-100" : "opacity-0"
              }`}
            >
              <img
                src={imageUrl}
                alt={`Background ${index + 1}`}
                className="w-full h-full object-cover"
                loading={index === 0 ? "eager" : "lazy"}
              />

              {/* Improved dark overlay for better text contrast */}
              <div className="absolute inset-0 bg-black/50"></div>
            </div>
          ))}
        </div>

        {/* Restored original gradient overlay */}
        <div className="absolute inset-0 z-[2] bg-gradient-to-br from-[#f5dcaf]/20 to-[#73b4f5]/40 pointer-events-none"></div>
      </div>

      {/* Floating Elements - Now visible on medium screens too */}
      <div className="absolute inset-0 pointer-events-none">
        {floatingElements.map((element, index) => {
          const IconComponent = element.icon;
          return (
            <div
              key={index}
              className={`absolute hidden md:block ${element.position}`}
              style={{
                animation: `float 6s ease-in-out infinite`,
                animationDelay: `${element.delay}ms`,
              }}
            >
              <div className="relative">
                <div className="w-12 h-12 md:w-16 md:h-16 bg-white/15 backdrop-blur-md rounded-full flex items-center justify-center shadow-lg">
                  <IconComponent
                    className={`w-6 h-6 md:w-8 md:h-8 ${element.color}`}
                  />
                </div>
                <div className="absolute inset-0 bg-white/30 rounded-full animate-ping opacity-70" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Content with improved structure */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          {/* Left Content - Enhanced for better visibility */}
          <div
            className={`text-center lg:text-left transform transition-all duration-1000 
            ${
              isVisible
                ? "translate-y-0 opacity-100"
                : "translate-y-10 opacity-0"
            }`}
          >
            {/* Enhanced Badge */}
            <div className="inline-block mb-6">
              <Badge
                variant="secondary"
                className="bg-white/20 text-white border-white/30 hover:bg-white/30 transition-colors 
                duration-300 text-sm whitespace-normal text-center px-3 py-2 backdrop-blur-md shadow-lg"
              >
                <Sparkles className="w-4 h-4 mr-2 flex-shrink-0 text-yellow-300" />
                <span>Platform #1 untuk MC & EO Profesional</span>
              </Badge>
            </div>

            {/* Improved Main Heading with better contrast */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight tracking-tight">
              {!heroTitle ? (
                <>
                  Platform MC &{" "}
                  <span className="text-gradient bg-gradient-to-r from-blue-300 via-purple-300 to-pink-300 bg-clip-text text-transparent">
                    EO
                  </span>
                  <div className="mt-2 text-gradient bg-gradient-to-r from-blue-300 via-purple-300 to-pink-300 bg-clip-text text-transparent">
                    Profesional
                  </div>
                  dari Sumatra Barat
                </>
              ) : (
                heroTitle
              )}
            </h1>

            {/* Enhanced Subtitle with better visibility */}
            <p className="text-base md:text-lg text-blue-100 mb-8 leading-relaxed max-w-xl mx-auto lg:mx-0 bg-black/10 backdrop-blur-sm p-4 rounded-xl">
              {displaySubtitle}
            </p>

            {/* Enhanced CTA Buttons - More prominent and accessible */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mb-8">
              <Button
                asChild
                size="lg"
                className="gradient-primary hover:opacity-90 transition-all duration-300 transform hover:scale-105 group w-full sm:w-auto text-base py-6 px-8 shadow-lg shadow-blue-600/20"
              >
                <Link
                  href="/booking"
                  className="flex items-center justify-center"
                >
                  <span className="mr-2 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                    Mulai Booking
                  </span>
                  <ArrowRight className="w-4 h-4 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] group-hover:translate-x-1 transition-transform duration-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]" />
                </Link>
              </Button>

              <Button
                asChild
                variant="outline"
                size="lg"
                className="bg-white/15 border-white/50 text-white font-medium hover:bg-white/25 hover:border-white transition-all duration-300 backdrop-blur-md group w-full sm:w-auto text-base py-6 px-8 shadow-lg"
              >
                <Link
                  href="/online-class"
                  className="flex items-center justify-center"
                >
                  <div className="bg-white/25 rounded-full p-1.5 mr-3">
                    <Play className="w-4 h-4 group-hover:scale-110 transition-transform duration-300" />
                  </div>
                  <span>Lihat Kelas</span>
                </Link>
              </Button>
            </div>

            {/* Enhanced Trust Indicators */}
            <div className="mt-4 p-3 inline-flex items-center justify-center bg-white/10 backdrop-blur-md rounded-full shadow-lg">
              <div className="flex items-center space-x-1">
                {starRatings.map((state, index) => {
                  if (state === "full") {
                    return (
                      <Star
                        key={index}
                        className="w-4 h-4 text-yellow-400 fill-current"
                      />
                    );
                  }

                  if (state === "half") {
                    return (
                      <StarHalf
                        key={index}
                        className="w-4 h-4 text-yellow-400 fill-current"
                      />
                    );
                  }

                  return (
                    <Star key={index} className="w-4 h-4 text-blue-100/50" />
                  );
                })}
              </div>
              <span className="ml-2 text-blue-100 text-sm font-medium">
                {ratingCopy}
              </span>
            </div>
          </div>

          {/* Right Content - Professional Photo Gallery - Reduced size and positioned lower */}
          <div
            className={`transform transition-all duration-1000 ${
              isVisible
                ? "translate-x-0 opacity-100"
                : "translate-x-10 opacity-0"
            }`}
          >
            {galleryPhotos.length > 0 && (
              <>
                <div className="relative mt-8 lg:mt-12">
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-purple-500/10 rounded-2xl backdrop-blur-sm"></div>

                  <div className="relative p-4 grid grid-cols-6 grid-rows-5 gap-2 h-[450px] lg:h-[500px]">
                    {primaryPhoto && (
                      <div className="col-span-4 row-span-3 rounded-xl overflow-hidden shadow-lg transform transition-all duration-500 hover:shadow-2xl group relative">
                        <img
                          src={primaryPhoto.src}
                          alt={primaryPhoto.alt || "Hero gallery image"}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-3">
                          {primaryPhoto.alt && (
                            <span className="text-white font-bold text-base">
                              {primaryPhoto.alt}
                            </span>
                          )}
                          {primaryPhoto.category && (
                            <Badge
                              variant="outline"
                              className="mt-1 bg-white/20 text-white border-white/30 backdrop-blur-sm w-fit text-xs"
                            >
                              {primaryPhoto.category}
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}

                    {secondaryPhoto && (
                      <div className="col-span-2 row-span-2 col-start-5 row-start-1 rounded-xl overflow-hidden shadow-lg transform transition-all duration-500 hover:shadow-2xl group relative">
                        <img
                          src={secondaryPhoto.src}
                          alt={secondaryPhoto.alt || "Hero gallery image"}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-2">
                          {secondaryPhoto.alt && (
                            <span className="text-white font-bold text-xs">
                              {secondaryPhoto.alt}
                            </span>
                          )}
                          {secondaryPhoto.category && (
                            <Badge
                              variant="outline"
                              className="mt-1 bg-white/20 text-white border-white/30 backdrop-blur-sm w-fit text-xs"
                            >
                              {secondaryPhoto.category}
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}

                    {thirdPhoto && (
                      <div className="col-span-2 row-span-1 col-start-5 row-start-3 rounded-xl overflow-hidden shadow-lg transform transition-all duration-500 hover:shadow-2xl group relative">
                        <img
                          src={thirdPhoto.src}
                          alt={thirdPhoto.alt || "Hero gallery image"}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-2">
                          {thirdPhoto.category && (
                            <Badge
                              variant="outline"
                              className="bg-white/20 text-white border-white/30 backdrop-blur-sm w-fit text-xs"
                            >
                              {thirdPhoto.category}
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}

                    {fourthPhoto && (
                      <div className="col-span-3 row-span-2 col-start-1 row-start-4 rounded-xl overflow-hidden shadow-lg transform transition-all duration-500 hover:shadow-2xl group relative">
                        <img
                          src={fourthPhoto.src}
                          alt={fourthPhoto.alt || "Hero gallery image"}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-2">
                          {fourthPhoto.alt && (
                            <span className="text-white font-bold text-xs">
                              {fourthPhoto.alt}
                            </span>
                          )}
                          {fourthPhoto.category && (
                            <Badge
                              variant="outline"
                              className="mt-1 bg-white/20 text-white border-white/30 backdrop-blur-sm w-fit text-xs"
                            >
                              {fourthPhoto.category}
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}

                    {fifthPhoto && (
                      <div className="col-span-3 row-span-2 col-start-4 row-start-4 rounded-xl overflow-hidden shadow-lg transform transition-all duration-500 hover:shadow-2xl group relative">
                        <img
                          src={fifthPhoto.src}
                          alt={fifthPhoto.alt || "Hero gallery image"}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-2">
                          {fifthPhoto.alt && (
                            <span className="text-white font-bold text-xs">
                              {fifthPhoto.alt}
                            </span>
                          )}
                          {fifthPhoto.category && (
                            <Badge
                              variant="outline"
                              className="mt-1 bg-white/20 text-white border-white/30 backdrop-blur-sm w-fit text-xs"
                            >
                              {fifthPhoto.category}
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="absolute -top-1 -left-1 w-6 h-6 border-l-3 border-t-3 border-white/50 rounded-tl-lg"></div>
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 border-r-3 border-b-3 border-white/50 rounded-br-lg"></div>
                  </div>
                </div>

                <div className="mt-4 text-center">
                  <div className="inline-flex items-center px-4 py-2 bg-white/10 backdrop-blur-md rounded-full shadow-lg">
                    <span className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse"></span>
                    <p className="text-white/90 text-sm font-medium">
                      Layanan MC & EO Profesional Tersedia
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
