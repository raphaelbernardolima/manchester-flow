"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Monitor,
  ShieldAlert,
  Stethoscope,
  Tablet,
  Tv,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { RiskBadge } from "@/components/RiskBadge";
import { useQueueStream } from "@/hooks/useQueueStream";
import { MANCHESTER_CONFIG, RISK_ORDER } from "@/lib/manchester";

const MODULES = [
  {
    href: "/totem",
    title: "Totem de Triagem",
    description:
      "Autoatendimento na recepção para emissão de senha e registro da queixa principal.",
    icon: Tablet,
    accent: "bg-sky-50 text-sky-600 border-sky-200",
    cta: "Abrir Totem",
  },
  {
    href: "/enfermagem",
    title: "Painel da Enfermagem",
    description:
      "Classificação de risco (Protocolo de Manchester), sinais vitais e alertas de SLA em tempo real.",
    icon: Stethoscope,
    accent: "bg-emerald-50 text-emerald-600 border-emerald-200",
    cta: "Abrir Enfermagem",
  },
  {
    href: "/medico",
    title: "Painel do Médico",
    description:
      "Fila ordenada dinamicamente por risco + tempo de espera, chamada por consultório e finalização.",
    icon: Monitor,
    accent: "bg-violet-50 text-violet-600 border-violet-200",
    cta: "Abrir Médico",
  },
  {
    href: "/tv",
    title: "TV Sala de Espera",
    description:
      "Painel de chamada em alto contraste com atualização instantânea via Server-Sent Events (SSE).",
    icon: Tv,
    accent: "bg-amber-50 text-amber-600 border-amber-200",
    cta: "Abrir TV",
  },
];

export default function HomePage() {
  const { snapshot, connected } = useQueueStream();

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar connected={connected} />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
        {/* Hero */}
        <section className="rounded-3xl bg-slate-900 p-8 text-white shadow-lg">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
                Protocolo de Manchester + Prioridade Dinâmica
              </span>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Manchester Flow
              </h1>
              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                Sistema de gestão de triagem e fila inteligente para pronto-socorro. Em vez de uma
                fila FIFO simples, o algoritmo monitora continuamente o tempo de espera em relação
                ao limite de cada cor, dispara alertas visuais e reordena automaticamente a chamada.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
              <StatCard
                label="Aguardando Triagem"
                value={snapshot?.stats.waitingTriageCount ?? "—"}
                icon={Users}
              />
              <StatCard
                label="Na Fila Médica"
                value={snapshot?.stats.waitingDoctorCount ?? "—"}
                icon={Clock}
              />
              <StatCard
                label="Em Atendimento"
                value={snapshot?.stats.inConsultationCount ?? "—"}
                icon={Monitor}
              />
              <StatCard
                label="Alertas de SLA"
                value={snapshot?.stats.escalatedCount ?? "—"}
                icon={ShieldAlert}
                highlight={(snapshot?.stats.escalatedCount ?? 0) > 0}
              />
            </div>
          </div>
        </section>

        {/* Live Escalation Alert */}
        {snapshot && snapshot.alerts.length > 0 && (
          <section className="rounded-2xl border border-red-200 bg-red-50 p-5 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-xl bg-red-100 p-2 text-red-600">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-red-900">
                    Reordenação Dinâmica Ativa ({snapshot.alerts.length}{" "}
                    {snapshot.alerts.length === 1 ? "paciente" : "pacientes"})
                  </h2>
                  <p className="mt-0.5 text-sm text-red-800">
                    {snapshot.alerts[0].ticketCode} —{" "}
                    <strong>{snapshot.alerts[0].patientName}</strong>:{" "}
                    {snapshot.alerts[0].escalationReason}
                  </p>
                </div>
              </div>
              <Link
                href="/enfermagem"
                className="inline-flex items-center gap-1.5 self-start rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700 sm:self-center"
              >
                Ver no Painel
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>
        )}

        {/* 4 Modules */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Módulos do Sistema</h2>
            <span className="text-xs text-slate-500">
              Abra em abas diferentes para testar o tempo real
            </span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.href}
                  href={mod.href}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                >
                  <div className="space-y-4">
                    <div
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${mod.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{mod.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                        {mod.description}
                      </p>
                    </div>
                  </div>
                  <div className="mt-6 flex items-center gap-1.5 text-sm font-semibold text-slate-900 group-hover:text-emerald-600">
                    <span>{mod.cta}</span>
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Manchester Protocol Reference */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">
            Referência do Protocolo de Manchester
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Quando um paciente atinge <strong>75%</strong> do tempo limite da sua cor, o motor de
            prioridade aplica um bônus de escalonamento e alerta a equipe de enfermagem.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-5">
            {RISK_ORDER.map((level) => {
              const cfg = MANCHESTER_CONFIG[level];
              return (
                <div
                  key={level}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <RiskBadge riskLevel={level} />
                  <p className="mt-2 text-xs font-medium text-slate-700">{cfg.description}</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Peso base: {cfg.baseWeight} pts
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  highlight = false,
}: {
  label: string;
  value: number | string;
  icon: React.ComponentType<{ className?: string }>;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-3.5 ${
        highlight
          ? "border-red-400/50 bg-red-500/20 text-white"
          : "border-white/10 bg-white/5 text-white"
      }`}
    >
      <div className="flex items-center justify-between">
        <Icon className={`h-4 w-4 ${highlight ? "text-red-300" : "text-slate-400"}`} />
        <span className="text-2xl font-bold">{value}</span>
      </div>
      <p className="mt-1.5 text-[11px] font-medium text-slate-300">{label}</p>
    </div>
  );
}
