"use client";
import AccountHeader from "@/components/account/AccountHeader";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  GraduationCap,
  LayoutDashboard,
  History,
  UserCircle,
} from "lucide-react";
import React from "react";

const navItems = [
  { href: "/account", label: "Overview", icon: LayoutDashboard },
  { href: "/account/online-class", label: "Kelas Online", icon: GraduationCap },
  { href: "/account/transactions", label: "Transaksi", icon: History },
  { href: "/account/profile", label: "Profil", icon: UserCircle },
];

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <>
      <AccountHeader />
      <main className="pt-20 min-h-screen bg-gradient-to-b from-white to-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 flex flex-col lg:flex-row gap-6 lg:gap-8 pb-24 lg:pb-10">
          {/* Sidebar */}
          <aside className="hidden lg:block lg:w-64 bg-white border border-gray-200 rounded-xl p-4 h-max sticky top-20 shadow-sm">
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors border ${
                      active
                        ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-transparent shadow"
                        : "text-gray-700 hover:bg-blue-50 border-transparent"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </aside>
          {/* Content */}
          <div className="flex-1 min-w-0">{children}</div>
        </div>
        {/* Mobile bottom navigation */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-gray-200 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70">
          <div className="max-w-7xl mx-auto px-2">
            <ul className="grid grid-cols-4 h-16 items-center">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <li key={item.href} className="h-full">
                    <Link
                      href={item.href}
                      className={`flex h-full flex-col items-center justify-center text-[11px] gap-1 ${
                        active
                          ? "text-blue-600"
                          : "text-gray-500 hover:text-gray-700"
                      }`}
                      aria-current={active ? "page" : undefined}
                    >
                      <Icon className="w-5 h-5" />
                      <span>{item.label.split(" ")[0]}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
          <div style={{ paddingBottom: "env(safe-area-inset-bottom)" }} />
        </nav>
      </main>
    </>
  );
}
