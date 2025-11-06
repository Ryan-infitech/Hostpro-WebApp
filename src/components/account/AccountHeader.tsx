"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  LogOut,
  Settings,
  User,
  CreditCard,
  Home,
  BookOpen,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { NotificationBell } from "@/components/notifications";

export default function AccountHeader() {
  const { user, logout } = useAuth();
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);

  // Generate initials from name
  const getInitials = (name?: string) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const handleLogout = () => {
    setShowLogoutDialog(false);
    logout();
  };
  return (
    <header className="fixed top-0 inset-x-0 z-40 border-b border-gray-200 bg-white/80 backdrop-blur">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2 group">
            <Image
              src="/images/logo.png"
              width={28}
              height={28}
              alt="Logo"
              className="rounded"
            />
            <span className="text-sm font-semibold tracking-wide text-gray-900">
              Hostpro Account
            </span>
          </Link>
          <span className="hidden md:inline-block text-gray-300">|</span>
          <span className="hidden md:inline-block text-xs text-gray-600">
            Kelola profil, kelas, dan transaksi Anda
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/online-class"
            className="text-xs text-gray-600 hover:text-gray-900"
          >
            Jelajahi Kelas
          </Link>

          {/* Notification Bell */}
          <NotificationBell size="default" className="hover:bg-gray-100" />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-full"
                aria-label="User menu"
              >
                <Avatar className="h-9 w-9 border border-gray-200 shadow-sm">
                  <AvatarImage
                    src={user?.avatar || undefined}
                    alt={user?.name || "User"}
                    className="object-cover"
                  />
                  <AvatarFallback className="text-[10px] font-medium">
                    {getInitials(user?.name)}
                  </AvatarFallback>
                </Avatar>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel className="flex flex-col items-start gap-1">
                <span className="text-xs font-medium leading-tight">
                  {user?.name || "User"}
                </span>
                <span className="text-[10px] font-normal text-muted-foreground">
                  {user?.email || ""}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/" className="flex w-full items-center gap-2">
                  <Home className="h-4 w-4" />
                  <span>Kembali ke Beranda</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {/* Mentor Dashboard - Only for MENTOR role */}
              {user?.role === "MENTOR" && (
                <>
                  <DropdownMenuItem asChild>
                    <Link
                      href="/mentor"
                      className="flex w-full items-center gap-2 bg-gradient-to-r from-blue-50 to-amber-50 hover:from-blue-100 hover:to-amber-100"
                    >
                      <BookOpen className="h-4 w-4 text-blue-600" />
                      <span className="font-semibold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-amber-600">
                        Dashboard Mentor
                      </span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem asChild>
                <Link
                  href="/account/profile"
                  className="flex w-full items-center gap-2"
                >
                  <User className="h-4 w-4" />
                  <span>Profil</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link
                  href="/account/profile?tab=settings"
                  className="flex w-full items-center gap-2"
                >
                  <Settings className="h-4 w-4" />
                  <span>Pengaturan</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link
                  href="/account/transactions"
                  className="flex w-full items-center gap-2"
                >
                  <CreditCard className="h-4 w-4" />
                  <span>Transaksi</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-red-600 focus:text-red-600 focus:bg-red-50"
                onClick={() => setShowLogoutDialog(true)}
              >
                <LogOut className="h-4 w-4 mr-2" />
                <span>Logout</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Logout Confirmation Dialog */}
      <AlertDialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
        <AlertDialogContent className="max-w-[90%] mx-auto sm:max-w-lg rounded-2xl sm:rounded-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Konfirmasi Logout</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin keluar dari akun Anda? Anda perlu login
              kembali untuk mengakses akun Anda.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              Ya, Logout
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
}
