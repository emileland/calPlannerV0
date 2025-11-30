"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

interface Props {
  userName: string;
  onLogout?: () => Promise<void>;
}

const links = [
  { href: "/dashboard", label: "Calendrier" },
  { href: "/dashboard", label: "Entraînements" },
  { href: "/admin", label: "Administration" }
];

export function TopNav({ userName, onLogout }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <header className="glass rounded-2xl px-4 py-3 flex items-center justify-between border border-white/5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-300 to-emerald-300 text-slate-900 font-bold flex items-center justify-center">
          SP
        </div>
        <div>
          <div className="text-lg font-semibold">SportPlanner</div>
          <div className="text-xs text-white/60">Collectifs kayak</div>
        </div>
        <nav className="hidden md:flex items-center gap-2 ml-6">
          {links.map((link) => (
            <Link
              key={link.href + link.label}
              href={link.href}
              className={`px-3 py-2 rounded-lg text-sm ${
                pathname === link.href ? "bg-white text-slate-900" : "text-white/70"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.push("/account")}
          className="hidden md:inline px-3 py-2 rounded-lg bg-white/10 text-sm border border-white/10"
        >
          {userName}
        </button>
        <button
          onClick={onLogout}
          className="px-3 py-2 rounded-lg bg-gradient-to-r from-cyan-300 to-emerald-300 text-slate-900 text-sm font-semibold"
        >
          Déconnexion
        </button>
      </div>
    </header>
  );
}
