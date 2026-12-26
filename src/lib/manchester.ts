import type { PatientVisit, RiskLevel } from "@prisma/client";

export interface RiskConfig {
  level: RiskLevel;
  label: string;
  description: string;
  maxWaitMinutes: number;
  baseWeight: number;
  bgClass: string;
  textClass: string;
  borderClass: string;
  badgeClass: string;
  dotClass: string;
  hex: string;
}

export const MANCHESTER_CONFIG: Record<RiskLevel, RiskConfig> = {
  RED: {
    level: "RED",
    label: "Emergência",
    description: "Atendimento imediato (0 min)",
    maxWaitMinutes: 0,
    baseWeight: 1000,
    bgClass: "bg-red-600",
    textClass: "text-red-700",
    borderClass: "border-red-500",
    badgeClass: "bg-red-100 text-red-800 border-red-300",
    dotClass: "bg-red-600",
    hex: "#dc2626",
  },
  ORANGE: {
    level: "ORANGE",
    label: "Muito Urgente",
    description: "Atendimento em até 10 min",
    maxWaitMinutes: 10,
    baseWeight: 800,
    bgClass: "bg-orange-500",
    textClass: "text-orange-700",
    borderClass: "border-orange-500",
    badgeClass: "bg-orange-100 text-orange-800 border-orange-300",
    dotClass: "bg-orange-500",
    hex: "#f97316",
  },
  YELLOW: {
    level: "YELLOW",
    label: "Urgente",
    description: "Atendimento em até 60 min",
    maxWaitMinutes: 60,
    baseWeight: 600,
    bgClass: "bg-amber-400",
    textClass: "text-amber-800",
    borderClass: "border-amber-400",
    badgeClass: "bg-amber-100 text-amber-900 border-amber-300",
    dotClass: "bg-amber-400",
    hex: "#f59e0b",
  },
  GREEN: {
    level: "GREEN",
    label: "Pouco Urgente",
    description: "Atendimento em até 120 min",
    maxWaitMinutes: 120,
    baseWeight: 400,
    bgClass: "bg-emerald-500",
    textClass: "text-emerald-700",
    borderClass: "border-emerald-500",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300",
    dotClass: "bg-emerald-500",
    hex: "#10b981",
  },
  BLUE: {
    level: "BLUE",
    label: "Não Urgente",
    description: "Atendimento em até 240 min",
    maxWaitMinutes: 240,
    baseWeight: 200,
    bgClass: "bg-sky-500",
    textClass: "text-sky-700",
    borderClass: "border-sky-500",
    badgeClass: "bg-sky-100 text-sky-800 border-sky-300",
    dotClass: "bg-sky-500",
    hex: "#0ea5e9",
  },
};

export const RISK_ORDER: RiskLevel[] = ["RED", "ORANGE", "YELLOW", "GREEN", "BLUE"];

export type SlaStatus = "NORMAL" | "WARNING" | "BREACHED";

export interface EnrichedPatient extends PatientVisit {
  waitMinutes: number;
  maxWaitMinutes: number | null;
  slaPercentage: number;
  slaStatus: SlaStatus;
  dynamicScore: number;
  isEscalated: boolean;
  escalationReason: string | null;
}

/**
 * Algoritmo de Prioridade Dinâmica (Protocolo de Manchester)
 *
 * Em vez de uma fila FIFO simples, o algoritmo combina:
 * 1. Peso base da cor de Manchester (RED=1000, ORANGE=800, YELLOW=600, GREEN=400, BLUE=200)
 * 2. Fator de envelhecimento proporcional ao % do tempo limite (SLA) já consumido
 * 3. Bônus de escalonamento automático quando o paciente atinge >= 75% do limite (WARNING)
 *    ou ultrapassa 100% do limite (BREACHED), gerando alerta visual e reordenando a chamada.
 */
export function evaluatePatientPriority(
  visit: PatientVisit,
  nowMs: number = Date.now()
): EnrichedPatient {
  const referenceTime =
    visit.status === "WAITING_DOCTOR" && visit.triagedAt
      ? new Date(visit.triagedAt).getTime()
      : new Date(visit.arrivedAt).getTime();

  const waitMinutes = Math.max(0, Math.floor((nowMs - referenceTime) / 60000));

  if (!visit.riskLevel) {
    return {
      ...visit,
      waitMinutes,
      maxWaitMinutes: null,
      slaPercentage: 0,
      slaStatus: "NORMAL",
      dynamicScore: 0,
      isEscalated: false,
      escalationReason: null,
    };
  }

  const config = MANCHESTER_CONFIG[visit.riskLevel];
  const maxWaitMinutes = config.maxWaitMinutes;

  const slaRatio =
    maxWaitMinutes === 0 ? (waitMinutes > 0 ? 1.5 : 1) : waitMinutes / maxWaitMinutes;
  const slaPercentage = Math.round(slaRatio * 100);

  let slaStatus: SlaStatus = "NORMAL";
  let escalationBoost = 0;
  let escalationReason: string | null = null;

  if (maxWaitMinutes === 0) {
    slaStatus = "BREACHED";
    escalationBoost = 400;
    escalationReason = "Emergência imediata (Protocolo Vermelho)";
  } else if (slaRatio >= 1) {
    slaStatus = "BREACHED";
    escalationBoost = 320;
    escalationReason = `Limite de ${maxWaitMinutes} min excedido (${waitMinutes} min de espera)`;
  } else if (slaRatio >= 0.75) {
    slaStatus = "WARNING";
    escalationBoost = 230;
    escalationReason = `Próximo do limite (${slaPercentage}% de ${maxWaitMinutes} min) — prioridade elevada`;
  }

  const agingBoost = Math.min(120, Math.round(slaRatio * 120));
  const dynamicScore = config.baseWeight + agingBoost + escalationBoost;
  const isEscalated = visit.riskLevel !== "RED" && slaRatio >= 0.75;

  return {
    ...visit,
    waitMinutes,
    maxWaitMinutes,
    slaPercentage,
    slaStatus,
    dynamicScore,
    isEscalated,
    escalationReason,
  };
}

export function sortSmartQueue(patients: EnrichedPatient[]): EnrichedPatient[] {
  return [...patients].sort((a, b) => {
    if (b.dynamicScore !== a.dynamicScore) {
      return b.dynamicScore - a.dynamicScore;
    }
    return new Date(a.arrivedAt).getTime() - new Date(b.arrivedAt).getTime();
  });
}
