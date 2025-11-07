"use client";

import { useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Target,
  Eye,
  Heart,
  Award,
  Users,
  TrendingUp,
  CheckCircle,
} from "lucide-react";
import { customPageApi } from "@/lib/api/custom-page";

interface DisplayStatistic {
  id: string;
  number: number;
  suffix: string | null;
  label: string;
  icon: string | null;
}

interface DisplayAchievement {
  id: string;
  title: string;
}

const COLOR_CLASSES = [
  "text-blue-600",
  "text-purple-600",
  "text-green-600",
  "text-orange-600",
  "text-rose-600",
  "text-teal-600",
];

const values = [
  {
    icon: Award,
    title: "Profesional",
    description:
      "Mengutamakan kualitas dan standar profesional tinggi dalam setiap layanan yang kami berikan.",
    color: "gradient-accent-1",
  },
  {
    icon: Heart,
    title: "Edukatif",
    description:
      "Memberikan nilai pembelajaran dan pengembangan skill melalui program dan layanan kami.",
    color: "gradient-accent-2",
  },
  {
    icon: TrendingUp,
    title: "Inspiratif",
    description:
      "Menginspirasi setiap individu untuk berkembang dan meraih potensi terbaik mereka.",
    color: "bg-gradient-to-br from-orange-400 to-pink-500",
  },
];

export default function AboutSection() {
  const [isVisible, setIsVisible] = useState(false);
  const [statistics, setStatistics] = useState<DisplayStatistic[]>([]);
  const [animatedStats, setAnimatedStats] = useState<number[]>([]);
  const [achievements, setAchievements] = useState<DisplayAchievement[]>([]);
  const [hasAnimated, setHasAnimated] = useState(false);
  const animationStartedRef = useRef(false);

  useEffect(() => {
    let isMounted = true;

    const loadStatistics = async () => {
      try {
        const data = await customPageApi.getAboutStatistics();
        if (!isMounted) {
          return;
        }

        const activeStats = data
          .filter((stat) => stat.isActive)
          .sort((a, b) => a.order - b.order);

        if (activeStats.length > 0) {
          setStatistics(
            activeStats.map((stat) => ({
              id: stat.id,
              number: stat.number,
              suffix: stat.suffix,
              label: stat.label,
              icon: stat.icon,
            }))
          );
        }
      } catch (error) {
        console.error("Failed to load about statistics", error);
      }
    };

    const loadAchievements = async () => {
      try {
        const data = await customPageApi.getAboutAchievements();
        if (!isMounted) {
          return;
        }

        const activeAchievements = data
          .filter((item) => item.isActive)
          .sort((a, b) => a.order - b.order);

        if (activeAchievements.length > 0) {
          setAchievements(
            activeAchievements.map((item) => ({
              id: item.id,
              title: item.title,
            }))
          );
        }
      } catch (error) {
        console.error("Failed to load about achievements", error);
      }
    };

    void Promise.all([loadStatistics(), loadAchievements()]);

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    setAnimatedStats(statistics.map(() => 0));
    animationStartedRef.current = false;
    setHasAnimated(false);
  }, [statistics]);

  useEffect(() => {
    const section = document.getElementById("about-section");
    if (!section) {
      return;
    }

    const timers: number[] = [];
    const startAnimation = () => {
      setIsVisible(true);

      if (animationStartedRef.current) {
        return;
      }

      animationStartedRef.current = true;
      setHasAnimated(true);

      statistics.forEach((stat, index) => {
        if (stat.number === 0) {
          setAnimatedStats((prev) => {
            const next = [...prev];
            next[index] = 0;
            return next;
          });
          return;
        }

        const increment = stat.number / 50;
        let current = 0;

        const timer = window.setInterval(() => {
          current += increment;
          if (current >= stat.number) {
            current = stat.number;
            window.clearInterval(timer);
          }

          setAnimatedStats((prev) => {
            const next = [...prev];
            next[index] = Math.round(current);
            return next;
          });
        }, 30);

        timers.push(timer);
      });
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          return;
        }

        startAnimation();
      },
      { threshold: 0.1 }
    );

    observer.observe(section);

    const rect = section.getBoundingClientRect();
    const isInViewport = rect.top < window.innerHeight && rect.bottom >= 0;

    if (isInViewport) {
      startAnimation();
    }

    return () => {
      observer.disconnect();
      timers.forEach((timer) => window.clearInterval(timer));
    };
  }, [statistics]);

  return (
    <section id="about-section" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div
          className={`text-center mb-16 transform transition-all duration-1000 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"
          }`}
        >
          <Badge
            variant="secondary"
            className="mb-4 bg-purple-100 text-purple-700 hover:bg-purple-200 transition-colors duration-300"
          >
            <Heart className="w-3 h-3 mr-1" />
            Tentang HostPro
          </Badge>
          <p className="text-xl text-gray-600 max-w-4xl mx-auto leading-relaxed">
            HostPro lahir dari semangat kreatif mahasiswa UKKPK UNP untuk
            mendigitalisasi dunia MC, Event Organizer, dan Public Speaking
            dengan standar profesional tinggi.
          </p>
        </div>

        {/* Stats Section */}
        <div
          className={`grid grid-cols-2 lg:grid-cols-4 gap-6 mb-20 transform transition-all duration-1000 delay-200 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"
          }`}
        >
          {statistics.map((stat, index) => (
            <Card
              key={stat.id}
              className="text-center p-6 border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 group"
            >
              <CardContent className="p-0">
                {stat.icon && (
                  <div className="text-3xl mb-2" aria-hidden>
                    {stat.icon}
                  </div>
                )}
                <div
                  className={`text-4xl md:text-5xl font-bold ${
                    COLOR_CLASSES[index % COLOR_CLASSES.length]
                  } mb-2 group-hover:scale-110 transition-transform duration-300`}
                >
                  {animatedStats[index] ?? 0}
                  {stat.suffix ?? ""}
                </div>
                <div className="text-gray-600 font-medium">{stat.label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center mb-20">
          {/* Left Content */}
          <div
            className={`space-y-8 transform transition-all duration-1000 delay-300 ${
              isVisible
                ? "translate-x-0 opacity-100"
                : "-translate-x-10 opacity-0"
            }`}
          >
            {/* Vision */}
            <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl p-8">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-12 h-12 gradient-primary rounded-xl flex items-center justify-center">
                  <Eye className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900">Visi Kami</h3>
              </div>
              <p className="text-gray-700 leading-relaxed">
                Menjadi platform digital terdepan yang menghubungkan talenta
                komunikasi terbaik dengan kebutuhan industri event dan public
                speaking di Indonesia, sambil memberdayakan generasi muda untuk
                berkembang di bidang kreatif.
              </p>
            </div>

            {/* Mission */}
            <div className="bg-gradient-to-br from-green-50 to-blue-50 rounded-2xl p-8">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-12 h-12 gradient-accent-1 rounded-xl flex items-center justify-center">
                  <Target className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900">Misi Kami</h3>
              </div>
              <ul className="space-y-3 text-gray-700">
                <li className="flex items-start space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>
                    Menyediakan platform booking yang mudah dan terpercaya
                  </span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>
                    Mengembangkan talenta muda melalui pelatihan berkualitas
                  </span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>Membangun ekosistem kreatif yang saling mendukung</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Right Content - Image & Background */}
          <div
            className={`relative transform transition-all duration-1000 delay-500 ${
              isVisible
                ? "translate-x-0 opacity-100"
                : "translate-x-10 opacity-0"
            }`}
          >
            <div className="relative">
              <img
                src="https://images.pexels.com/photos/3184465/pexels-photo-3184465.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop"
                alt="HostPro Team"
                className="w-full h-[500px] object-cover rounded-2xl shadow-2xl"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-blue-900/40 via-transparent to-transparent rounded-2xl" />

              {/* Floating Badge */}
              <div className="absolute -top-6 -left-6 bg-white rounded-2xl p-4 shadow-xl transform rotate-6 hover:rotate-0 transition-transform duration-300">
                <div className="text-center">
                  <div className="text-sm text-gray-600">UNP</div>
                </div>
              </div>

              {/* Floating Achievement */}
              <div className="absolute -bottom-6 -right-6 bg-white rounded-2xl p-4 shadow-xl transform -rotate-6 hover:rotate-0 transition-transform duration-300">
                <div className="flex items-center space-x-2">
                  <Award className="w-8 h-8 text-yellow-500" />
                  <div>
                    <div className="font-bold text-gray-900">
                      Best Initiative
                    </div>
                    <div className="text-sm text-gray-600">2025</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Background Elements */}
            <div className="absolute -z-10 top-10 right-10 w-32 h-32 gradient-accent-2 rounded-full opacity-20 blur-2xl animate-pulse" />
            <div
              className="absolute -z-10 bottom-10 left-10 w-24 h-24 gradient-primary rounded-full opacity-20 blur-2xl animate-pulse"
              style={{ animationDelay: "1s" }}
            />
          </div>
        </div>

        {/* Values Section */}
        <div
          className={`transform transition-all duration-1000 delay-700 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"
          }`}
        >
          <h3 className="text-3xl font-bold text-center text-gray-900 mb-12">
            Nilai-Nilai yang Kami Junjung
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {values.map((value, index) => {
              const IconComponent = value.icon;
              return (
                <Card
                  key={index}
                  className="group overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                  style={{ animationDelay: `${index * 200}ms` }}
                >
                  <CardContent className="p-8 text-center">
                    <div
                      className={`w-16 h-16 ${value.color} rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300`}
                    >
                      <IconComponent className="w-8 h-8 text-white" />
                    </div>
                    <h4 className="text-xl font-bold text-gray-900 mb-4">
                      {value.title}
                    </h4>
                    <p className="text-gray-600 leading-relaxed">
                      {value.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Achievements Section */}
        <div
          className={`mt-20 bg-gradient-to-br from-gray-50 to-blue-50 rounded-3xl p-8 md:p-12 transform transition-all duration-1000 delay-900 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"
          }`}
        >
          <div className="text-center mb-8">
            <h3 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
              Pencapaian Kami
            </h3>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Beberapa milestone penting yang telah kami capai dalam perjalanan
              membangun ekosistem kreatif di Indonesia.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {achievements.map((achievement, index) => (
              <div
                key={achievement.id}
                className="flex items-center space-x-3 p-4 bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-300 group"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="w-8 h-8 gradient-primary rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <CheckCircle className="w-5 h-5 text-white" />
                </div>
                <span className="text-gray-700 font-medium">
                  {achievement.title}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
