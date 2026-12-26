"use client";

import { useState } from "react";
import {
  Activity,
  CheckCircle2,
  HeartPulse,
  Megaphone,
  Thermometer,
  Wind,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { RiskBadge, SlaIndicator } from "@/components/RiskBadge";
import { useQueueStream } from "@/hooks/useQueueStream";

const ROOMS = [
  "Consultório 01",
  "Consultório 02",
  "Consultório 03",
  "Sala Vermelha",
];

export default function MedicoPage() {
  const { snapshot, connected } = useQueueStream();
  const [selectedRoom, setSelectedRoom] = useState(ROOMS[0]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleCallPatient(id: string) {
    setBusyId(id);
    setActionError(null);
    try {
      const res = await fetch(`/api/patients/${id}/call`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ room: selectedRoom }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setActionError(data?.error ?? "Erro ao chamar paciente para atendimento.");
      }
    } catch {
      setActionError("Erro de conexão ao chamar paciente. Tente novamente.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleComplete(id: string) {
    setBusyId(id);
    setActionError(null);
    try {
      const res = await fetch(`/api/patients/${id}/complete`, {
        method: "PATCH",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setActionError(data?.error ?? "Erro ao finalizar atendimento.");
      }
    } catch {
      setActionError("Erro de conexão ao finalizar atendimento. Tente novamente.");
    } finally {
      setBusyId(null);
    }
  }

  const nextPatient = snapshot?.waitingDoctor[0] ?? null;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar connected={connected} />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Header + Room Selector */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Painel do Médico
            </h1>
            <p className="text-sm text-slate-600">
              Chame o próximo paciente pela fila inteligente e acompanhe os sinais vitais.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedRoom}
              onChange={(e) => setSelectedRoom(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-slate-900"
            >
              {ROOMS.map((room) => (
                <option key={room} value={room}>
                  {room}
                </option>
              ))}
            </select>

            {nextPatient && (
              <button
                type="button"
                disabled={busyId === nextPatient.id}
                onClick={() => handleCallPatient(nextPatient.id)}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
              >
                <Megaphone className="h-4 w-4 text-emerald-400" />
                Chamar Próximo ({nextPatient.ticketCode})
              </button>
            )}
          </div>
        </div>

        {actionError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {actionError}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* In Consultation */}
          <section className="space-y-4 lg:col-span-5">
            <h2 className="text-base font-bold text-slate-900">
              Em Atendimento ({snapshot?.inConsultation.length ?? 0})
            </h2>

            {!snapshot ? (
              <div className="h-44 animate-pulse rounded-2xl bg-white p-5 shadow-sm" />
            ) : snapshot.inConsultation.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                Nenhum paciente em consultório no momento.
              </div>
            ) : (
              snapshot.inConsultation.map((patient) => (
                <div
                  key={patient.id}
                  className="space-y-4 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block rounded-lg bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                        {patient.room ?? "Consultório"}
                      </span>
                      <h3 className="mt-2 text-lg font-bold text-slate-900">
                        {patient.ticketCode} — {patient.patientName}
                      </h3>
                      <p className="mt-1 text-sm text-slate-600">{patient.chiefComplaint}</p>
                    </div>
                    <RiskBadge riskLevel={patient.riskLevel} />
                  </div>

                  {/* Vitals */}
                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs sm:grid-cols-4">
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <HeartPulse className="h-3.5 w-3.5 text-rose-500" />
                      <span>{patient.heartRate ?? "—"} bpm</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <Activity className="h-3.5 w-3.5 text-sky-500" />
                      <span>{patient.bloodPressure ?? "—"}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <Thermometer className="h-3.5 w-3.5 text-amber-500" />
                      <span>{patient.temperature ?? "—"}°C</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <Wind className="h-3.5 w-3.5 text-emerald-500" />
                      <span>SpO2 {patient.oxygenSat ?? "—"}%</span>
                    </div>
                  </div>

                  {patient.triageNotes && (
                    <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      <strong>Enfermagem:</strong> {patient.triageNotes}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={busyId === patient.id}
                    onClick={() => handleComplete(patient.id)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Finalizar Atendimento
                  </button>
                </div>
              ))
            )}
          </section>

          {/* Smart Queue */}
          <section className="space-y-4 lg:col-span-7">
            <h2 className="text-base font-bold text-slate-900">
              Fila Inteligente por Prioridade Dinâmica ({snapshot?.waitingDoctor.length ?? 0})
            </h2>

            {!snapshot ? (
              <div className="space-y-3 animate-pulse">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="h-28 rounded-2xl bg-white p-5 shadow-sm" />
                ))}
              </div>
            ) : snapshot.waitingDoctor.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                Fila médica vazia.
              </div>
            ) : (
              <div className="space-y-3">
                {snapshot.waitingDoctor.map((patient, index) => (
                  <div
                    key={patient.id}
                    className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
                      patient.isEscalated
                        ? "border-red-300 ring-2 ring-red-100"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-black text-slate-400">#{index + 1}</span>
                          <span className="text-base font-bold text-slate-900">
                            {patient.ticketCode} — {patient.patientName}
                          </span>
                          <RiskBadge riskLevel={patient.riskLevel} />
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                            {patient.dynamicScore} pts
                          </span>
                        </div>
                        <p className="text-sm text-slate-600">{patient.chiefComplaint}</p>
                        {patient.triageNotes && (
                          <p className="text-xs text-slate-500">Obs: {patient.triageNotes}</p>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={busyId === patient.id}
                        onClick={() => handleCallPatient(patient.id)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
                      >
                        <Megaphone className="h-3.5 w-3.5 text-emerald-400" />
                        Chamar ({selectedRoom})
                      </button>
                    </div>

                    <div className="mt-4">
                      <SlaIndicator
                        waitMinutes={patient.waitMinutes}
                        maxWaitMinutes={patient.maxWaitMinutes}
                        slaPercentage={patient.slaPercentage}
                        slaStatus={patient.slaStatus}
                        isEscalated={patient.isEscalated}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
