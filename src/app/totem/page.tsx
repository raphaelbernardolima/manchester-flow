"use client";

import { useState } from "react";
import { CheckCircle2, ClipboardList, Printer, UserPlus } from "lucide-react";
import { Navbar } from "@/components/Navbar";

const QUICK_COMPLAINTS = [
  "Dor no peito / falta de ar",
  "Febre alta e calafrios",
  "Dor abdominal intensa",
  "Tontura ou pressão alta",
  "Corte / trauma / entorse",
  "Dor de garganta ou tosse",
];

interface CreatedTicket {
  ticketCode: string;
  patientName: string;
  chiefComplaint: string;
}

export default function TotemPage() {
  const [patientName, setPatientName] = useState("");
  const [document, setDocument] = useState("");
  const [chiefComplaint, setChiefComplaint] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdTicket, setCreatedTicket] = useState<CreatedTicket | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientName, document, chiefComplaint }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao emitir senha.");
      }

      setCreatedTicket({
        ticketCode: data.ticketCode,
        patientName: data.patientName,
        chiefComplaint: data.chiefComplaint,
      });
      setPatientName("");
      setDocument("");
      setChiefComplaint("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6 print:max-w-none print:p-0">
        <div className="mb-8 text-center print:hidden">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-600 text-white shadow-sm">
            <ClipboardList className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Totem de Autoatendimento
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Informe seus dados e o motivo da consulta para retirar sua senha de triagem.
          </p>
        </div>

        {createdTicket ? (
          <div className="rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm print:rounded-none print:border-0 print:p-4 print:shadow-none">
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500 print:hidden" />
            <h2 className="mt-4 text-xl font-bold text-slate-900 print:mt-0">
              Senha Emitida com Sucesso!
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Aguarde ser chamado no painel da triagem de enfermagem.
            </p>

            <div className="mx-auto my-6 max-w-xs rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 print:border-slate-900 print:bg-white">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Manchester Flow — Sua Senha
              </span>
              <p className="mt-1 text-5xl font-black tracking-tight text-slate-900">
                {createdTicket.ticketCode}
              </p>
              <p className="mt-3 text-sm font-semibold text-slate-800">
                {createdTicket.patientName}
              </p>
              <p className="mt-1 text-xs text-slate-500">{createdTicket.chiefComplaint}</p>
            </div>

            <div className="flex flex-wrap justify-center gap-3 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" />
                Imprimir Comprovante
              </button>
              <button
                type="button"
                onClick={() => setCreatedTicket(null)}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                <UserPlus className="h-4 w-4" />
                Novo Atendimento
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
          >
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-800">
                Nome Completo *
              </label>
              <input
                type="text"
                required
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Ex: Mariana Santos Silva"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-800">
                CPF ou Cartão SUS <span className="font-normal text-slate-400">(opcional)</span>
              </label>
              <input
                type="text"
                value={document}
                onChange={(e) => setDocument(e.target.value)}
                placeholder="000.000.000-00"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800">
                Queixa Principal / O que está sentindo? *
              </label>
              <div className="flex flex-wrap gap-2">
                {QUICK_COMPLAINTS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setChiefComplaint(item)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      chiefComplaint === item
                        ? "border-sky-600 bg-sky-50 text-sky-700"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <textarea
                required
                rows={3}
                value={chiefComplaint}
                onChange={(e) => setChiefComplaint(e.target.value)}
                placeholder="Descreva brevemente seus sintomas..."
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-sky-600 px-6 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-60"
            >
              {submitting ? "Emitindo Senha..." : "Retirar Senha de Triagem"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
