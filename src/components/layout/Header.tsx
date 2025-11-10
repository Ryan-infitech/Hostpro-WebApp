"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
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
  Menu,
  Mic,
  Calendar,
  GraduationCap,
  Mail,
  User,
  LogOut,
  Settings,
  CreditCard,
  BookOpen,
  Shield,
  Crown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { NotificationBell } from "@/components/notifications";

const navigation = [
  { name: "Beranda", href: "/" },
  { name: "Online Class", href: "/online-class" },
  { name: "Booking MC & EO", href: "/booking" },
  { name: "Kontak", href: "/contact" },
];

interface HeaderProps {
  hiddenUntilScroll?: boolean;
}

export default function Header({ hiddenUntilScroll = false }: HeaderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const pathname = usePathname();
  const { user, isAuthenticated, logout } = useAuth();

  // Hide header for admin pages
  const isAdminPage = pathname.startsWith("/admin");
  if (isAdminPage) return null;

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

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Sebelumnya: exact match array -> const forceBackgroundPages = ["/online-class", "/booking"];
  // Ganti dengan prefix agar semua turunan (/booking/mc/..., /booking/portfolio/eo, dll) ikut solid
  // Tambahkan "/contact" agar navbar pada halaman kontak memakai background solid
  // Tambahkan "/articles" agar navbar pada halaman artikel selalu visible
  const forceBackgroundPrefixes = [
    "/online-class",
    "/booking",
    "/contact",
    "/articles",
  ];
  const shouldShowBackground =
    isScrolled || forceBackgroundPrefixes.some((p) => pathname.startsWith(p));

  const initiallyHidden = hiddenUntilScroll && !isScrolled;

  return (
    <header
      className={cn(
        "fixed top-0 w-full z-50 transition-all duration-500 will-change-transform",
        shouldShowBackground
          ? "bg-white/95 backdrop-blur-md shadow-lg"
          : "bg-transparent",
        initiallyHidden && "opacity-0 -translate-y-4 pointer-events-none"
      )}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-4">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2 group">
            <div className="relative">
              <img
                src="/images/logo.png"
                alt="HostPro Logo"
                className="h-10 w-auto transform group-hover:scale-110 transition-transform duration-300"
              />
            </div>
            <div className="flex flex-col">
              <span
                className={cn(
                  "text-xl font-bold",
                  shouldShowBackground ? "text-gradient" : "text-white"
                )}
              >
                HostPro
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "relative text-sm font-medium transition-colors duration-300",
                  shouldShowBackground
                    ? pathname === item.href
                      ? "text-blue-600"
                      : "text-gray-700 hover:text-blue-600"
                    : pathname === item.href
                    ? "text-white font-semibold"
                    : "text-blue-100 hover:text-white"
                )}
              >
                {item.name}
                {pathname === item.href && (
                  <span
                    className={cn(
                      "absolute -bottom-1 left-0 w-full h-0.5 rounded-full",
                      shouldShowBackground ? "gradient-primary" : "bg-white"
                    )}
                  />
                )}
              </Link>
            ))}
          </div>

          {/* CTA & Login */}
          <div className="hidden md:flex items-center space-x-4">
            <Button
              asChild
              className={cn(
                "transition-all duration-300",
                shouldShowBackground
                  ? "gradient-primary hover:opacity-90"
                  : "bg-white text-blue-600 hover:bg-white/90"
              )}
            >
              <Link href="/booking">
                <Calendar className="w-4 h-4 mr-2" />
                Booking Now
              </Link>
            </Button>

            {/* Notification Bell - Show only for authenticated users */}
            {isAuthenticated && user && (
              <NotificationBell
                size="default"
                className={cn(
                  "transition-all duration-300",
                  shouldShowBackground
                    ? "hover:bg-gray-100"
                    : "hover:bg-white/10 text-white"
                )}
              />
            )}

            {/* Conditional: Login Button or User Avatar */}
            {isAuthenticated && user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-full"
                    aria-label="User menu"
                  >
                    <Avatar
                      className={cn(
                        "h-9 w-9 border-2 shadow-lg transition-all duration-300",
                        shouldShowBackground
                          ? "border-blue-200"
                          : "border-white/50"
                      )}
                    >
                      <AvatarImage
                        src={user?.avatar || undefined}
                        alt={user?.name || "User"}
                        className="object-cover"
                      />
                      <AvatarFallback
                        className={cn(
                          "text-xs font-semibold",
                          shouldShowBackground
                            ? "bg-gradient-to-br from-blue-500 to-purple-600 text-white"
                            : "bg-white text-blue-600"
                        )}
                      >
                        {getInitials(user?.name)}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuLabel className="flex flex-col items-start gap-1 py-3">
                    <span className="text-sm font-semibold leading-tight">
                      {user?.name || "User"}
                    </span>
                    <span className="text-xs font-normal text-muted-foreground">
                      {user?.email || ""}
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {/* Admin Dashboard - Only for ADMIN and SUPER_ADMIN */}
                  {(user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") && (
                    <>
                      <DropdownMenuItem asChild>
                        <Link
                          href="/admin/dashboard"
                          className="flex w-full items-center gap-3 py-2 bg-gradient-to-r from-blue-50 to-purple-50 hover:from-blue-100 hover:to-purple-100"
                        >
                          {user?.role === "SUPER_ADMIN" ? (
                            <Crown className="h-4 w-4 text-purple-600" />
                          ) : (
                            <Shield className="h-4 w-4 text-blue-600" />
                          )}
                          <span className="font-semibold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">
                            Admin Dashboard
                          </span>
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  )}
                  {/* Mentor Dashboard - Only for MENTOR role */}
                  {user?.role === "MENTOR" && (
                    <>
                      <DropdownMenuItem asChild>
                        <Link
                          href="/mentor"
                          className="flex w-full items-center gap-3 py-2 bg-gradient-to-r from-blue-50 to-amber-50 hover:from-blue-100 hover:to-amber-100"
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
                      href="/account"
                      className="flex w-full items-center gap-3 py-2"
                    >
                      <User className="h-4 w-4" />
                      <span>Dashboard</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link
                      href="/account/notifications"
                      className="flex w-full items-center gap-3 py-2"
                    >
                      <Mail className="h-4 w-4" />
                      <span>Notifications</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link
                      href="/account/online-class"
                      className="flex w-full items-center gap-3 py-2"
                    >
                      <BookOpen className="h-4 w-4" />
                      <span>Kelas Saya</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link
                      href="/account/transactions"
                      className="flex w-full items-center gap-3 py-2"
                    >
                      <CreditCard className="h-4 w-4" />
                      <span>Transaksi</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link
                      href="/account/profile"
                      className="flex w-full items-center gap-3 py-2"
                    >
                      <Settings className="h-4 w-4" />
                      <span>Pengaturan</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-red-600 focus:text-red-600 focus:bg-red-50 py-2"
                    onClick={() => setShowLogoutDialog(true)}
                  >
                    <LogOut className="h-4 w-4 mr-3" />
                    <span>Logout</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                asChild
                className={cn(
                  "transition-all duration-300",
                  shouldShowBackground
                    ? "bg-white border-2 border-blue-600 text-blue-600 hover:bg-blue-50"
                    : "bg-white/90 backdrop-blur-sm text-blue-600 hover:bg-white border-2 border-white"
                )}
              >
                <Link href="/auth/login">
                  <User className="w-4 h-4 mr-2" />
                  Login
                </Link>
              </Button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button
                variant={shouldShowBackground ? "outline" : "ghost"}
                size="icon"
                className={cn(
                  "transition-all duration-300",
                  shouldShowBackground
                    ? "border-gray-300 hover:border-blue-400 bg-white"
                    : "border-white/30 text-white bg-black/30 hover:bg-black/50"
                )}
              >
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80 bg-white">
              <div className="flex flex-col space-y-6 mt-6">
                {/* Mobile Logo (updated) */}
                <div className="flex items-center space-x-3 px-4">
                  <div className="relative w-12 h-12">
                    <img
                      src="/images/logo.png"
                      alt="HostPro Logo"
                      className="w-12 h-12 object-contain rounded-xl bg-white shadow-sm ring-1 ring-blue-200 p-1"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xl font-bold bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                      HostPro
                    </span>
                  </div>
                </div>

                {/* Mobile Navigation */}
                <nav className="flex flex-col space-y-1">
                  {navigation.map((item) => (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setIsOpen(false)}
                      className={cn(
                        "flex items-center space-x-3 px-4 py-3 text-base font-medium rounded-lg transition-colors duration-300",
                        pathname === item.href
                          ? "bg-blue-50 text-blue-600"
                          : "text-gray-700 hover:bg-gray-50 hover:text-blue-600"
                      )}
                    >
                      {item.name === "Beranda" && <Mic className="w-5 h-5" />}
                      {item.name === "Online Class" && (
                        <GraduationCap className="w-5 h-5" />
                      )}
                      {item.name === "Booking MC & EO" && (
                        <Calendar className="w-5 h-5" />
                      )}
                      {item.name === "Kontak" && <Mail className="w-5 h-5" />}
                      <span>{item.name}</span>
                    </Link>
                  ))}
                </nav>

                {/* Mobile CTA & Login */}
                <div className="px-4 space-y-3 mt-6">
                  <Button
                    asChild
                    className="w-full gradient-primary hover:opacity-90 transition-opacity duration-300"
                    onClick={() => setIsOpen(false)}
                  >
                    <Link href="/booking">
                      <Calendar className="w-4 h-4 mr-2" />
                      Booking Now
                    </Link>
                  </Button>

                  {isAuthenticated && user ? (
                    <>
                      <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-100">
                        <Avatar className="h-10 w-10 border-2 border-blue-200 shadow-sm">
                          <AvatarImage
                            src={user?.avatar || undefined}
                            alt={user?.name || "User"}
                            className="object-cover"
                          />
                          <AvatarFallback className="text-xs font-semibold bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                            {getInitials(user?.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col flex-1">
                          <span className="text-sm font-semibold text-gray-900">
                            {user?.name || "User"}
                          </span>
                          <span className="text-xs text-gray-600">
                            {user?.email || ""}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        {/* Admin Dashboard - Only for ADMIN and SUPER_ADMIN */}
                        {(user?.role === "ADMIN" ||
                          user?.role === "SUPER_ADMIN") && (
                          <Button
                            asChild
                            className="w-full justify-start bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-200 hover:from-blue-100 hover:to-purple-100 text-blue-600 hover:text-purple-600 font-semibold shadow-sm"
                            onClick={() => setIsOpen(false)}
                          >
                            <Link href="/admin/dashboard">
                              {user?.role === "SUPER_ADMIN" ? (
                                <Crown className="w-4 h-4 mr-2 text-purple-600" />
                              ) : (
                                <Shield className="w-4 h-4 mr-2 text-blue-600" />
                              )}
                              Admin Dashboard
                            </Link>
                          </Button>
                        )}
                        <Button
                          asChild
                          variant="outline"
                          className="w-full justify-start"
                          onClick={() => setIsOpen(false)}
                        >
                          <Link href="/account">
                            <User className="w-4 h-4 mr-2" />
                            Dashboard
                          </Link>
                        </Button>
                        <Button
                          asChild
                          variant="outline"
                          className="w-full justify-start"
                          onClick={() => setIsOpen(false)}
                        >
                          <Link href="/account/online-class">
                            <BookOpen className="w-4 h-4 mr-2" />
                            Kelas Saya
                          </Link>
                        </Button>
                        <Button
                          asChild
                          variant="outline"
                          className="w-full justify-start"
                          onClick={() => setIsOpen(false)}
                        >
                          <Link href="/account/transactions">
                            <CreditCard className="w-4 h-4 mr-2" />
                            Transaksi
                          </Link>
                        </Button>
                        <Button
                          asChild
                          variant="outline"
                          className="w-full justify-start"
                          onClick={() => setIsOpen(false)}
                        >
                          <Link href="/account/profile">
                            <Settings className="w-4 h-4 mr-2" />
                            Pengaturan
                          </Link>
                        </Button>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                          onClick={() => {
                            setIsOpen(false);
                            setShowLogoutDialog(true);
                          }}
                        >
                          <LogOut className="w-4 h-4 mr-2" />
                          Logout
                        </Button>
                      </div>
                    </>
                  ) : (
                    <Button
                      asChild
                      variant="outline"
                      className="w-full border-2 border-blue-600 text-blue-600 hover:bg-blue-50"
                      onClick={() => setIsOpen(false)}
                    >
                      <Link href="/auth/login">
                        <User className="w-4 h-4 mr-2" />
                        Login
                      </Link>
                    </Button>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>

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
