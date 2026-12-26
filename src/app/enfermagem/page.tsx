"use client";

import { useState } from "react";
import type { RiskLevel } from "@prisma/client";
import {
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  HeartPulse,
  Thermometer,
  Wind,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { RiskBadge, SlaIndicator } from "@/components/RiskBadge";
import { useQueueStream } from "@/hooks/useQueueStream";
import {
  MANCHESTER_CONFIG,
  RISK_ORDER,
  type EnrichedPatient,
} from "@/lib/manchester";

export default function EnfermagemPage() {
  const { snapshot, connected } = useQueueStream();
  const [selected, setSelected] = useState<EnrichedPatient | null>(null);

  const [riskLevel, setRiskLevel] = useState<RiskLevel>("YELLOW");
  const [heartRate, setHeartRate] = useState("88");
  const [bloodPressure, setBloodPressure] = useState("120/80");
  const [temperature, setTemperature] = useState("36.8");
  const [oxygenSat, setOxygenSat] = useState("98");
  const [painScale, setPainScale] = useState("4");
  const [triageNotes, setTriageNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function handleSelectPatient(patient: EnrichedPatient) {
    setSelected(patient);
    setRiskLevel("YELLOW");
    setHeartRate("88");
    setBloodPressure("120/80");
    setTemperature("36.8");
    setOxygenSat("98");
    setPainScale("4");
    setTriageNotes("");
    setFormError(null);
  }

  async function handleSaveTriage(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setFormError(null);
    try {
      const res = await fetch(`/api/patients/${selected.id}/triage`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          riskLevel,
          heartRate,
          bloodPressure,
          temperature,
          oxygenSat,
          painScale,
          triageNotes,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setFormError(data?.error ?? "Erro ao salvar triagem do paciente.");
        return;
      }
      setSelected(null);
    } catch {
      setFormError("Erro de conexão ao salvar a triagem. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar connected={connected} />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Painel da Enfermagem — Classificação de Risco
            </h1>
            <p className="text-sm text-slate-600">
              Avalie sinais vitais, defina a cor de Manchester e monitore alertas de SLA da fila.
            </p>
          </div>
        </div>

        {/* Dynamic Priority Alert Banner */}
        {snapshot && snapshot.alerts.length > 0 && (
          <div className="rounded-2xl border-2 border-red-300 bg-red-50 p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-red-600 p-2 text-white">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="flex-1 space-y-1">
                <h2 className="text-sm font-bold text-red-900">
                  Alerta de Prioridade Dinâmica ({snapshot.alerts.length}{" "}
                  {snapshot.alerts.length === 1 ? "paciente" : "pacientes"})
                </h2>
                <div className="space-y-1">
                  {snapshot.alerts.map((p) => (
                    <p key={p.id} className="text-sm text-red-800">
                      <strong className="font-bold">{p.ticketCode}</strong> ({p.patientName}) —{" "}
                      {p.escalationReason}. Score elevado para{" "}
                      <strong>{p.dynamicScore} pts</strong>.
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Waiting Triage + Form */}
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Aguardando Triagem ({snapshot?.waitingTriage.length ?? 0})
                </h2>
                <span className="text-xs text-slate-500">Clique para classificar</span>
              </div>

              {!snapshot ? (
                <div className="space-y-2.5 animate-pulse">
                  {[0, 1].map((item) => (
                    <div key={item} className="h-16 rounded-xl bg-slate-100" />
                  ))}
                </div>
              ) : snapshot.waitingTriage.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">
                  Nenhum paciente aguardando triagem no momento.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {snapshot.waitingTriage.map((patient) => {
                    const isSelected = selected?.id === patient.id;
                    return (
                      <button
                        key={patient.id}
                        type="button"
                        onClick={() => handleSelectPatient(patient)}
                        className={`flex w-full items-start justify-between rounded-xl border p-4 text-left transition ${
                          isSelected
                            ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                            : "border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-slate-100"
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                                isSelected
                                  ? "bg-white/15 text-white"
                                  : "bg-slate-200 text-slate-800"
                              }`}
                            >
                              {patient.ticketCode}
                            </span>
                            <span className="font-semibold">{patient.patientName}</span>
                          </div>
                          <p
                            className={`mt-1 text-xs ${
                              isSelected ? "text-slate-300" : "text-slate-600"
                            }`}
                          >
                            {patient.chiefComplaint}
                          </p>
                        </div>
                        <span
                          className={`flex items-center gap-1 text-xs font-medium ${
                            isSelected ? "text-slate-300" : "text-slate-500"
                          }`}
                        >
                          <Clock className="h-3.5 w-3.5" />
                          {patient.waitMinutes} min
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Triage Form */}
            {selected && (
              <form
                onSubmit={handleSaveTriage}
                className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                      Triagem em Andamento
                    </span>
                    <h3 className="text-lg font-bold text-slate-900">
                      {selected.ticketCode} — {selected.patientName}
                    </h3>
                    <p className="text-xs text-slate-500">Queixa: {selected.chiefComplaint}</p>
                  </div>
                </div>

                {formError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                    {formError}
                  </div>
                )}

                {/* Manchester Color Selector */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-800">
                    Classificação de Risco (Protocolo de Manchester)
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {RISK_ORDER.map((level) => {
                      const cfg = MANCHESTER_CONFIG[level];
                      const active = riskLevel === level;
                      return (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setRiskLevel(level)}
                          className={`rounded-xl border-2 p-2.5 text-left transition ${
                            active
                              ? `${cfg.borderClass} bg-slate-900 text-white shadow-sm`
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <span className={`h-3 w-3 rounded-full ${cfg.dotClass}`} />
                            <span className="text-xs font-bold">{cfg.label}</span>
                          </div>
                          <span
                            className={`mt-1 block text-[10px] ${
                              active ? "text-slate-300" : "text-slate-500"
                            }`}
                          >
                            {cfg.maxWaitMinutes === 0
                              ? "Imediato"
                              : `Até ${cfg.maxWaitMinutes} min`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Vitals */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <VitalInput
                    label="FC (bpm)"
                    icon={HeartPulse}
                    value={heartRate}
                    onChange={setHeartRate}
                    type="number"
                  />
                  <VitalInput
                    label="PA (mmHg)"
                    icon={Activity}
                    value={bloodPressure}
                    onChange={setBloodPressure}
                  />
                  <VitalInput
                    label="Temp (°C)"
                    icon={Thermometer}
                    value={temperature}
                    onChange={setTemperature}
                    type="number"
                    step="0.1"
                  />
                  <VitalInput
                    label="SpO2 (%)"
                    icon={Wind}
                    value={oxygenSat}
                    onChange={setOxygenSat}
                    type="number"
                  />
                  <VitalInput
                    label="Dor (0-10)"
                    icon={AlertTriangle}
                    value={painScale}
                    onChange={setPainScale}
                    type="number"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-semibold text-slate-800">
                    Observações de Enfermagem
                  </label>
                  <textarea
                    rows={2}
                    value={triageNotes}
                    onChange={(e) => setTriageNotes(e.target.value)}
                    placeholder="Sinais de alerta, medicações prévias, alergias..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-slate-900"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <CheckCircle className="h-4 w-4" />
                    {saving ? "Salvando..." : "Enviar para Fila Inteligente"}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Right: Live Smart Queue Monitor */}
          <div className="lg:col-span-5">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Fila Inteligente ({snapshot?.waitingDoctor.length ?? 0})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Ordenada por score dinâmico (risco + SLA)
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {snapshot?.waitingDoctor.map((patient, index) => (
                  <div
                    key={patient.id}
                    className={`rounded-xl border p-4 transition ${
                      patient.isEscalated
                        ? "border-red-300 bg-red-50/60 ring-1 ring-red-200"
                        : "border-slate-200 bg-slate-50/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-slate-400">#{index + 1}</span>
                          <span className="font-bold text-slate-900">{patient.ticketCode}</span>
                          <RiskBadge riskLevel={patient.riskLevel} />
                        </div>
                        <p className="mt-1 text-sm font-semibold text-slate-800">
                          {patient.patientName}
                        </p>
                      </div>
                      <span className="rounded-lg bg-slate-900 px-2 py-1 text-xs font-bold text-white">
                        {patient.dynamicScore} pts
                      </span>
                    </div>

                    <div className="mt-3">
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
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

function VitalInput({
  label,
  icon: Icon,
  value,
  onChange,
  type = "text",
  step,
}: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  value: string;
  onChange: (val: string) => void;
  type?: string;
  step?: string;
}) {
  return (
    <div className="space-y-1">
      <label className="flex items-center gap-1 text-xs font-semibold text-slate-600">
        <Icon className="h-3.5 w-3.5 text-slate-400" />
        {label}
      </label>
      <input
        type={type}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm font-medium text-slate-900 outline-none focus:border-slate-900"
      />
    </div>
  );
}
