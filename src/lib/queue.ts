import { prisma } from "@/lib/prisma";
import {
  evaluatePatientPriority,
  sortSmartQueue,
  type EnrichedPatient,
} from "@/lib/manchester";

export interface QueueSnapshot {
  timestamp: string;
  waitingTriage: EnrichedPatient[];
  waitingDoctor: EnrichedPatient[];
  inConsultation: EnrichedPatient[];
  completed: EnrichedPatient[];
  alerts: EnrichedPatient[];
  stats: {
    totalActive: number;
    waitingTriageCount: number;
    waitingDoctorCount: number;
    inConsultationCount: number;
    escalatedCount: number;
  };
}

export async function getQueueSnapshot(): Promise<QueueSnapshot> {
  const [activeVisits, completedVisits] = await Promise.all([
    prisma.patientVisit.findMany({
      where: {
        status: {
          in: ["WAITING_TRIAGE", "WAITING_DOCTOR", "IN_CONSULTATION"],
        },
      },
      orderBy: { arrivedAt: "asc" },
    }),
    prisma.patientVisit.findMany({
      where: { status: "COMPLETED" },
      orderBy: { completedAt: "desc" },
      take: 10,
    }),
  ]);

  const now = Date.now();
  const enrichedActive = activeVisits.map((v) => evaluatePatientPriority(v, now));

  const waitingTriage = enrichedActive.filter((v) => v.status === "WAITING_TRIAGE");
  const waitingDoctor = sortSmartQueue(
    enrichedActive.filter((v) => v.status === "WAITING_DOCTOR")
  );
  const inConsultation = enrichedActive
    .filter((v) => v.status === "IN_CONSULTATION")
    .sort((a, b) => {
      const aTime = a.calledAt ? new Date(a.calledAt).getTime() : 0;
      const bTime = b.calledAt ? new Date(b.calledAt).getTime() : 0;
      return bTime - aTime;
    });
  const completed = completedVisits.map((v) => evaluatePatientPriority(v, now));

  const alerts = waitingDoctor.filter(
    (v) => v.slaStatus === "WARNING" || v.slaStatus === "BREACHED"
  );

  return {
    timestamp: new Date(now).toISOString(),
    waitingTriage,
    waitingDoctor,
    inConsultation,
    completed,
    alerts,
    stats: {
      totalActive:
        waitingTriage.length + waitingDoctor.length + inConsultation.length,
      waitingTriageCount: waitingTriage.length,
      waitingDoctorCount: waitingDoctor.length,
      inConsultationCount: inConsultation.length,
      escalatedCount: alerts.length,
    },
  };
}

export async function generateNextTicketCode(offset = 0): Promise<string> {
  const visits = await prisma.patientVisit.findMany({
    select: { ticketCode: true },
  });

  let maxNumber = 100;
  for (const visit of visits) {
    const match = /^MF-(\d+)$/.exec(visit.ticketCode);
    if (!match) continue;
    const num = Number.parseInt(match[1], 10);
    if (Number.isFinite(num) && num > maxNumber) {
      maxNumber = num;
    }
  }

  return `MF-${maxNumber + 1 + offset}`;
}
