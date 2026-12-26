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
  const visits = await prisma.patientVisit.findMany({
    orderBy: { arrivedAt: "asc" },
    take: 100,
  });

  const now = Date.now();
  const enriched = visits.map((v) => evaluatePatientPriority(v, now));

  const waitingTriage = enriched.filter((v) => v.status === "WAITING_TRIAGE");
  const waitingDoctor = sortSmartQueue(
    enriched.filter((v) => v.status === "WAITING_DOCTOR")
  );
  const inConsultation = enriched
    .filter((v) => v.status === "IN_CONSULTATION")
    .sort((a, b) => {
      const aTime = a.calledAt ? new Date(a.calledAt).getTime() : 0;
      const bTime = b.calledAt ? new Date(b.calledAt).getTime() : 0;
      return bTime - aTime;
    });
  const completed = enriched
    .filter((v) => v.status === "COMPLETED")
    .sort((a, b) => {
      const aTime = a.completedAt ? new Date(a.completedAt).getTime() : 0;
      const bTime = b.completedAt ? new Date(b.completedAt).getTime() : 0;
      return bTime - aTime;
    })
    .slice(0, 10);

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

export async function generateNextTicketCode(): Promise<string> {
  const count = await prisma.patientVisit.count();
  const nextNumber = 101 + count;
  const candidate = `MF-${nextNumber}`;
  const existing = await prisma.patientVisit.findUnique({
    where: { ticketCode: candidate },
  });
  if (!existing) return candidate;
  return `MF-${nextNumber + Math.floor(Math.random() * 90 + 10)}`;
}
