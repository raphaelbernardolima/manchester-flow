"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  Monitor,
  RotateCcw,
  Stethoscope,
  Tablet,
  Tv,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Visão Geral", icon: Activity },
  { href: "/totem", label: "Totem", icon: Tablet },
  { href: "/enfermagem", label: "Enfermagem", icon: Stethoscope },
  { href: "/medico", label: "Médico", icon: Monitor },
  { href: "/tv", label: "TV Sala de Espera", icon: Tv },
];

export function Navbar({ connected }: { connected?: boolean }) {
  const pathname = usePathname();
  const [resetting, setResetting] = useState(false);

  async function handleResetDemo() {
    setResetting(true);
    try {
      await fetch("/api/demo/reset", { method: "POST" });
    } finally {
      setResetting(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
            <Activity className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-slate-900">
              Manchester Flow
            </span>
            <span className="block text-[11px] font-medium text-slate-500">
              Triagem &amp; Fila Inteligente
            </span>
          </div>
        </Link>

        <nav className="flex flex-wrap items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          {connected !== undefined && (
            <div
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                connected
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  connected ? "animate-pulse bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {connected ? "Tempo real" : "Reconectando..."}
            </div>
          )}

          <button
            type="button"
            onClick={handleResetDemo}
            disabled={resetting}
            title="Restaurar dados de demonstração"
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
          >
            <RotateCcw className={`h-3.5 w-3.5 ${resetting ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Reset Demo</span>
          </button>
        </div>
      </div>
    </header>
  );
}
