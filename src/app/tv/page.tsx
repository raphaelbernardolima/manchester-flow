"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Activity, ArrowLeft, Clock, Volume2, VolumeX } from "lucide-react";
import { useQueueStream } from "@/hooks/useQueueStream";
import { MANCHESTER_CONFIG } from "@/lib/manchester";

function playCallChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, start: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.2, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration);
    };

    playTone(587.33, now, 0.25); // D5
    playTone(880, now + 0.22, 0.45); // A5
  } catch {
    // Ignore autoplay restrictions before user interaction
  }
}

function announceCall(ticketCode: string, room: string) {
  try {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const spokenCode = ticketCode.replace("-", " ");
    const utterance = new SpeechSynthesisUtterance(
      `Senha ${spokenCode}. Por favor, dirija-se ao ${room}.`
    );
    utterance.lang = "pt-BR";
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors
  }
}

export default function TvPage() {
  const { snapshot, connected } = useQueueStream();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const lastAnnouncedIdRef = useRef<string | null>(null);
  const initializedRef = useRef(false);

  const currentCall = snapshot?.inConsultation[0] ?? null;
  const previousCalls = snapshot?.inConsultation.slice(1, 5) ?? [];
  const nextInQueue = snapshot?.waitingDoctor.slice(0, 5) ?? [];

  const currentRisk = currentCall?.riskLevel
    ? MANCHESTER_CONFIG[currentCall.riskLevel]
    : null;

  useEffect(() => {
    if (!snapshot) return;

    const callId = currentCall?.id ?? null;
    if (!initializedRef.current) {
      initializedRef.current = true;
      lastAnnouncedIdRef.current = callId;
      return;
    }

    if (callId && callId !== lastAnnouncedIdRef.current) {
      lastAnnouncedIdRef.current = callId;
      if (soundEnabled && currentCall) {
        playCallChime();
        announceCall(
          currentCall.ticketCode,
          currentCall.room ?? "Consultório 01"
        );
      }
    }
  }, [snapshot, currentCall, soundEnabled]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-white">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
            <Activity className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Manchester Flow</h1>
            <p className="text-xs text-slate-400">Painel de Chamada — Sala de Espera</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playCallChime();
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              soundEnabled
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                : "border-slate-800 bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white"
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            {soundEnabled ? "Som ativo" : "Som silenciado"}
          </button>

          <div className="flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                connected ? "animate-pulse bg-emerald-400" : "bg-amber-400"
              }`}
            />
            {connected ? "Atualização em tempo real" : "Reconectando..."}
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar
          </Link>
        </div>
      </header>

      {/* Main TV Display */}
      <main className="grid flex-1 gap-6 p-6 lg:grid-cols-12">
        {/* Current Call */}
        <section className="flex flex-col justify-between rounded-3xl border border-slate-800 bg-slate-900 p-8 lg:col-span-8">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-4 py-1.5 text-sm font-bold uppercase tracking-wider text-emerald-300">
              <Volume2 className="h-4 w-4" />
              Chamada Atual
            </span>
            {currentRisk && (
              <span
                className="rounded-full px-4 py-1.5 text-sm font-bold text-white"
                style={{ backgroundColor: currentRisk.hex }}
              >
                {currentRisk.label}
              </span>
            )}
          </div>

          {!snapshot ? (
            <div className="my-10 space-y-5 animate-pulse">
              <div className="h-20 w-64 rounded-2xl bg-slate-800" />
              <div className="h-10 w-80 rounded-xl bg-slate-800" />
              <div className="h-16 w-72 rounded-2xl bg-slate-800" />
            </div>
          ) : currentCall ? (
            <div className="my-10 space-y-6">
              <div>
                <span className="text-sm font-semibold uppercase tracking-widest text-slate-400">
                  Senha
                </span>
                <p className="mt-1 text-7xl font-black tracking-tight text-white sm:text-8xl">
                  {currentCall.ticketCode}
                </p>
              </div>

              <div>
                <span className="text-sm font-semibold uppercase tracking-widest text-slate-400">
                  Paciente
                </span>
                <p className="mt-1 text-3xl font-bold text-slate-100 sm:text-4xl">
                  {currentCall.patientName}
                </p>
              </div>

              <div className="inline-flex items-center gap-3 rounded-2xl bg-emerald-500 px-6 py-4 text-slate-950 shadow-lg">
                <span className="text-sm font-bold uppercase tracking-wider">Dirija-se ao</span>
                <span className="text-2xl font-black sm:text-3xl">
                  {currentCall.room ?? "Consultório 01"}
                </span>
              </div>
            </div>
          ) : (
            <div className="my-16 text-center text-slate-400">
              <p className="text-2xl font-semibold">Aguardando próxima chamada...</p>
            </div>
          )}

          {previousCalls.length > 0 && (
            <div className="border-t border-slate-800 pt-5">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                Outros em Atendimento
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {previousCalls.map((call) => (
                  <div
                    key={call.id}
                    className="flex items-center justify-between rounded-2xl bg-slate-800/70 px-4 py-3"
                  >
                    <div>
                      <p className="text-lg font-bold text-white">{call.ticketCode}</p>
                      <p className="text-xs text-slate-300">{call.patientName}</p>
                    </div>
                    <span className="rounded-lg bg-slate-700 px-3 py-1 text-xs font-bold text-emerald-300">
                      {call.room}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Next in Smart Queue */}
        <aside className="flex flex-col rounded-3xl border border-slate-800 bg-slate-900 p-6 lg:col-span-4">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Próximas Chamadas</h2>
            <Clock className="h-5 w-5 text-slate-400" />
          </div>

          <div className="flex-1 space-y-3">
            {!snapshot ? (
              <div className="space-y-3 animate-pulse">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="h-20 rounded-2xl bg-slate-800/70" />
                ))}
              </div>
            ) : nextInQueue.length === 0 ? (
              <p className="text-sm text-slate-400">Nenhum paciente na fila médica.</p>
            ) : (
              nextInQueue.map((patient, idx) => {
                const risk = patient.riskLevel
                  ? MANCHESTER_CONFIG[patient.riskLevel]
                  : null;
                return (
                  <div
                    key={patient.id}
                    className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="h-10 w-2 rounded-full"
                        style={{ backgroundColor: risk?.hex ?? "#64748b" }}
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-500">#{idx + 1}</span>
                          <span className="text-lg font-bold text-white">
                            {patient.ticketCode}
                          </span>
                        </div>
                        <p className="text-sm text-slate-300">{patient.patientName}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="block text-xs font-semibold text-slate-400">
                        {risk?.label}
                      </span>
                      {patient.isEscalated && (
                        <span className="mt-1 inline-block rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold text-red-300">
                          PRIORIDADE
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}
