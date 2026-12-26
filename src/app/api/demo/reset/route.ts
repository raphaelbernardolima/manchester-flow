import { NextResponse } from "next/server";
import { PatientStatus, RiskLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { broadcastQueueUpdate } from "@/lib/realtime";

function minutesAgo(minutes: number): Date {
  return new Date(Date.now() - minutes * 60 * 1000);
}

export async function POST() {
  try {
    await prisma.patientVisit.deleteMany();

    await prisma.patientVisit.createMany({
      data: [
        {
          ticketCode: "MF-101",
          patientName: "Carlos Eduardo Silva",
          document: "123.456.789-00",
          chiefComplaint: "Dor torácica intensa com irradiação para braço esquerdo",
          status: PatientStatus.IN_CONSULTATION,
          riskLevel: RiskLevel.ORANGE,
          room: "Consultório 01",
          heartRate: 112,
          bloodPressure: "160/100",
          temperature: 36.8,
          oxygenSat: 95,
          painScale: 8,
          triageNotes: "ECG solicitado imediatamente. Paciente sudoreico.",
          arrivedAt: minutesAgo(18),
          triagedAt: minutesAgo(14),
          calledAt: minutesAgo(6),
        },
        {
          ticketCode: "MF-102",
          patientName: "Maria Aparecida Souza",
          document: "234.567.890-11",
          chiefComplaint: "Febre alta persistente (39.2°C) e cefaleia intensa",
          status: PatientStatus.WAITING_DOCTOR,
          riskLevel: RiskLevel.YELLOW,
          heartRate: 104,
          bloodPressure: "130/85",
          temperature: 39.2,
          oxygenSat: 97,
          painScale: 7,
          triageNotes:
            "Aguardando há quase 1h — próximo do limite do protocolo amarelo.",
          arrivedAt: minutesAgo(58),
          triagedAt: minutesAgo(52),
        },
        {
          ticketCode: "MF-103",
          patientName: "João Pedro Mendes",
          document: "345.678.901-22",
          chiefComplaint: "Falta de ar moderada após crise asmática",
          status: PatientStatus.WAITING_DOCTOR,
          riskLevel: RiskLevel.ORANGE,
          heartRate: 118,
          bloodPressure: "135/85",
          temperature: 36.6,
          oxygenSat: 92,
          painScale: 4,
          triageNotes: "Sibilância audível. Prioridade muito urgente.",
          arrivedAt: minutesAgo(8),
          triagedAt: minutesAgo(5),
        },
        {
          ticketCode: "MF-104",
          patientName: "Ana Beatriz Costa",
          document: "456.789.012-33",
          chiefComplaint: "Entorse no tornozelo direito com edema leve",
          status: PatientStatus.WAITING_DOCTOR,
          riskLevel: RiskLevel.GREEN,
          heartRate: 82,
          bloodPressure: "120/80",
          temperature: 36.5,
          oxygenSat: 99,
          painScale: 4,
          triageNotes: "Deambulando com dificuldade. Sem deformidade aparente.",
          arrivedAt: minutesAgo(35),
          triagedAt: minutesAgo(28),
        },
        {
          ticketCode: "MF-105",
          patientName: "Roberto Almeida",
          document: "567.890.123-44",
          chiefComplaint:
            "Renovação de receita de uso contínuo e dor leve na garganta",
          status: PatientStatus.WAITING_DOCTOR,
          riskLevel: RiskLevel.BLUE,
          heartRate: 74,
          bloodPressure: "118/76",
          temperature: 36.4,
          oxygenSat: 99,
          painScale: 2,
          triageNotes: "Estável, sem sinais de alarme.",
          arrivedAt: minutesAgo(45),
          triagedAt: minutesAgo(40),
        },
        {
          ticketCode: "MF-106",
          patientName: "Fernanda Oliveira",
          document: "678.901.234-55",
          chiefComplaint: "Dor abdominal em quadrante inferior direito há 6 horas",
          status: PatientStatus.WAITING_TRIAGE,
          arrivedAt: minutesAgo(4),
        },
        {
          ticketCode: "MF-107",
          patientName: "Lucas Henrique Rocha",
          document: "789.012.345-66",
          chiefComplaint: "Tontura e pressão alta aferida em casa",
          status: PatientStatus.WAITING_TRIAGE,
          arrivedAt: minutesAgo(2),
        },
      ],
    });

    broadcastQueueUpdate();

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/demo/reset error:", error);
    return NextResponse.json(
      { error: "Erro ao resetar dados de demonstração." },
      { status: 500 }
    );
  }
}
