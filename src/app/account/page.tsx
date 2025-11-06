"use client";

import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  GraduationCap,
  BookOpen,
  History,
  ShieldCheck,
  CheckCircle,
  XCircle,
  Loader2,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { accountStatsAPI, AccountStats } from "@/lib/api/accountStats";

export default function AccountOverviewPage() {
  const { user, isLoading } = useAuth();
  const [stats, setStats] = useState<AccountStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // Fetch account stats
  useEffect(() => {
    const fetchStats = async () => {
      try {
        setStatsLoading(true);
        const data = await accountStatsAPI.getUserAccountStats();
        setStats(data);
      } catch (error) {
        console.error("Error fetching account stats:", error);
      } finally {
        setStatsLoading(false);
      }
    };

    if (user) {
      fetchStats();
    }
  }, [user]);

  // Format date to Indonesian locale
  const formatDate = (dateString?: string) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // Calculate days since account creation
  const getDaysSinceCreation = (dateString?: string) => {
    if (!dateString) return 0;
    const created = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - created.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  if (isLoading) {
    return (
      <div className="w-full flex items-center justify-center py-20">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Memuat data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Akun Saya</h1>
        <p className="text-gray-600 text-sm">
          Ringkasan singkat aktivitas Anda.
        </p>
      </div>
      {/* KPI Cards - Mobile (staggered tiles) */}
      <div className="md:hidden grid grid-cols-2 gap-3 mb-8">
        {/* Kelas Aktif */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm text-gray-700">
            <GraduationCap className="w-4 h-4 text-blue-600" />
            <span>Kelas Aktif</span>
          </div>
          <div className="mt-2 text-3xl font-bold leading-none">
            {statsLoading ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              stats?.enrollments.active || 0
            )}
          </div>
          <div className="text-[11px] text-gray-500 mt-1">
            {stats?.enrollments.active
              ? `${stats.enrollments.active} kelas aktif`
              : "Belum ada kelas"}
          </div>
        </div>

        {/* Transaksi */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm text-gray-700">
            <History className="w-4 h-4 text-sky-600" />
            <span>Transaksi</span>
          </div>
          <div className="mt-2 text-3xl font-bold leading-none">
            {statsLoading ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              stats?.transactions.total || 0
            )}
          </div>
          <div className="text-[11px] text-gray-500 mt-1">
            {stats?.transactions.total
              ? `${stats.transactions.paid} berhasil`
              : "Belum ada transaksi"}
          </div>
        </div>

        {/* Status - wide */}
        <div className="col-span-2 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm text-gray-700">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Status Akun</span>
          </div>
          <div className="mt-2">
            {user?.isVerified ? (
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs text-emerald-700">
                <CheckCircle className="w-4 h-4" />
                Terverifikasi
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-2 py-1 text-xs text-amber-700">
                <XCircle className="w-4 h-4" />
                Belum Terverifikasi
              </div>
            )}
          </div>
          <div className="text-[11px] text-gray-500 mt-2">
            {user?.isVerified
              ? "Akun Anda sudah diverifikasi"
              : "Silakan verifikasi email Anda"}
          </div>
        </div>
      </div>

      {/* KPI Cards - Desktop grid */}
      <div className="hidden md:grid md:grid-cols-3 gap-6 mb-8">
        <Card className="shadow-sm transition hover:shadow-md">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <GraduationCap className="w-4 h-4" />
              Kelas Aktif
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            ) : (
              <>
                <p className="text-3xl font-bold">
                  {stats?.enrollments.active || 0}
                </p>
                <p className="text-xs text-gray-500">
                  {stats?.enrollments.active
                    ? `${stats.enrollments.active} kelas aktif`
                    : "Belum ada kelas"}
                </p>
              </>
            )}
          </CardContent>
        </Card>
        <Card className="shadow-sm transition hover:shadow-md">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <History className="w-4 h-4" />
              Transaksi
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            ) : (
              <>
                <p className="text-3xl font-bold">
                  {stats?.transactions.total || 0}
                </p>
                <p className="text-xs text-gray-500">
                  {stats?.transactions.total
                    ? `${stats.transactions.paid} berhasil`
                    : "Belum ada transaksi"}
                </p>
              </>
            )}
          </CardContent>
        </Card>
        <Card className="shadow-sm transition hover:shadow-md">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              Status Akun
            </CardTitle>
          </CardHeader>
          <CardContent>
            {user?.isVerified ? (
              <>
                <p className="text-sm">
                  <span className="inline-flex items-center rounded-full bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 text-xs gap-1">
                    <CheckCircle className="w-3 h-3" />
                    Terverifikasi
                  </span>
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  Akun Anda sudah diverifikasi
                </p>
              </>
            ) : (
              <>
                <p className="text-sm">
                  <span className="inline-flex items-center rounded-full bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 text-xs gap-1">
                    <XCircle className="w-3 h-3" />
                    Belum Terverifikasi
                  </span>
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  Silakan verifikasi email Anda
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Content grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Welcome / User Info */}
        <Card className="lg:col-span-2 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">
              Selamat Datang, {user?.name || "User"}! 👋
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-gray-700 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-600">Email</span>
                <span className="font-medium">{user?.email || "-"}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-600">Bergabung sejak</span>
                <span className="font-medium">
                  {formatDate(user?.createdAt)}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-600">Status Verifikasi</span>
                <span className="font-medium">
                  {user?.isVerified ? (
                    <span className="text-green-600 flex items-center gap-1">
                      <CheckCircle className="w-4 h-4" />
                      Terverifikasi
                    </span>
                  ) : (
                    <span className="text-amber-600 flex items-center gap-1">
                      <XCircle className="w-4 h-4" />
                      Belum Terverifikasi
                    </span>
                  )}
                </span>
              </div>
            </div>
            <div className="border-t pt-4">
              <p className="text-gray-600 mb-2">💡 Tips untuk memulai:</p>
              <ul className="list-disc pl-5 space-y-1 text-gray-600">
                <li>Lengkapi profil untuk mempermudah pembuatan sertifikat</li>
                <li>Jelajahi kelas online yang tersedia</li>
                <li>Hubungi kami jika membutuhkan bantuan</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* Account Statistics */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Statistik Akun</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-gray-700 space-y-3">
            {statsLoading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
              </div>
            ) : (
              <>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Hari bergabung</span>
                  <span className="font-semibold text-blue-600">
                    {getDaysSinceCreation(user?.createdAt)} hari
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Kelas diambil</span>
                  <span className="font-semibold">
                    {stats?.enrollments.total || 0} kelas
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Total transaksi</span>
                  <span className="font-semibold">
                    {stats?.transactions.total || 0}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Total pembayaran</span>
                  <span className="font-semibold text-green-600">
                    Rp{" "}
                    {(stats?.transactions.totalAmount || 0).toLocaleString(
                      "id-ID"
                    )}
                  </span>
                </div>
                <div className="border-t pt-3 mt-3">
                  <p className="text-xs text-gray-500">
                    {stats?.enrollments.total
                      ? "Terus tingkatkan skill Anda!"
                      : "Mulai jelajahi kelas untuk meningkatkan skill Anda!"}
                  </p>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
