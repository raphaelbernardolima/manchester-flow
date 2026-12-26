import type { RiskLevel } from "@prisma/client";
import { AlertTriangle, Clock } from "lucide-react";
import { MANCHESTER_CONFIG, type SlaStatus } from "@/lib/manchester";

export function RiskBadge({ riskLevel }: { riskLevel: RiskLevel | null }) {
  if (!riskLevel) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
        <span className="h-2 w-2 rounded-full bg-slate-400" />
        Sem triagem
      </span>
    );
  }

  const cfg = MANCHESTER_CONFIG[riskLevel];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.badgeClass}`}
    >
      <span className={`h-2 w-2 rounded-full ${cfg.dotClass}`} />
      {cfg.label}
    </span>
  );
}

export function SlaIndicator({
  waitMinutes,
  maxWaitMinutes,
  slaPercentage,
  slaStatus,
  isEscalated,
}: {
  waitMinutes: number;
  maxWaitMinutes: number | null;
  slaPercentage: number;
  slaStatus: SlaStatus;
  isEscalated: boolean;
}) {
  if (maxWaitMinutes === null) return null;

  const clamped = Math.min(100, slaPercentage);
  const barColor =
    slaStatus === "BREACHED"
      ? "bg-red-600"
      : slaStatus === "WARNING"
      ? "bg-amber-500"
      : "bg-emerald-500";

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1 font-medium text-slate-600">
          <Clock className="h-3.5 w-3.5" />
          {waitMinutes} min / {maxWaitMinutes === 0 ? "Imediato" : `${maxWaitMinutes} min`}
        </span>
        {isEscalated && (
          <span className="inline-flex items-center gap-1 rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-bold text-red-700">
            <AlertTriangle className="h-3 w-3" />
            Prioridade Elevada
          </span>
        )}
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${Math.max(6, clamped)}%` }}
        />
      </div>
    </div>
  );
}
