"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "🏠 Inicio", emoji: "🏠" },
  { href: "/inventory", label: "📦 Inventario", emoji: "📦" },
  { href: "/menu", label: "🗓️ Menú", emoji: "🗓️" },
  { href: "/shopping-list", label: "🛒 Compras", emoji: "🛒" },
  { href: "/cooking-session", label: "👩‍🍳 Sesión", emoji: "👩‍🍳" },
  { href: "/expenses", label: "💰 Gastos", emoji: "💰" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <nav className="border-b border-zinc-800 bg-[#0a0a0a] sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl">🍳</span>
            <span className="font-bold text-xl text-amber-500">CrownChef</span>
          </Link>
          <div className="flex items-center gap-1">
            {links.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-amber-500/10 text-amber-500"
                      : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}
