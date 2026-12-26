import { NextResponse } from "next/server";
import { RiskLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { broadcastQueueUpdate } from "@/lib/realtime";

const VALID_RISKS = new Set<RiskLevel>(["RED", "ORANGE", "YELLOW", "GREEN", "BLUE"]);
const BLOOD_PRESSURE_REGEX = /^\d{2,3}\/\d{2,3}$/;

function parseOptionalNumber(
  value: unknown,
  label: string,
  min: number,
  max: number,
  integer = false
): { value: number | null; error?: string } {
  if (value === undefined || value === null || String(value).trim() === "") {
    return { value: null };
  }
  const num = Number(value);
  if (!Number.isFinite(num) || (integer && !Number.isInteger(num))) {
    return { value: null, error: `${label} inválido.` };
  }
  if (num < min || num > max) {
    return { value: null, error: `${label} deve estar entre ${min} e ${max}.` };
  }
  return { value: num };
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Corpo da requisição inválido." },
        { status: 400 }
      );
    }

    const riskLevel = body.riskLevel as RiskLevel;
    if (!VALID_RISKS.has(riskLevel)) {
      return NextResponse.json(
        { error: "Classificação de risco inválida." },
        { status: 400 }
      );
    }

    const hr = parseOptionalNumber(body.heartRate, "Frequência cardíaca", 20, 300, true);
    const temp = parseOptionalNumber(body.temperature, "Temperatura", 30, 45, false);
    const spo2 = parseOptionalNumber(body.oxygenSat, "Saturação (SpO₂)", 40, 100, true);
    const pain = parseOptionalNumber(body.painScale, "Escala de dor", 0, 10, true);

    const validationError = hr.error ?? temp.error ?? spo2.error ?? pain.error;
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const rawBp = body.bloodPressure ? String(body.bloodPressure).trim() : "";
    if (rawBp && !BLOOD_PRESSURE_REGEX.test(rawBp)) {
      return NextResponse.json(
        { error: "Pressão arterial inválida. Use o formato 120/80." },
        { status: 400 }
      );
    }

    const existing = await prisma.patientVisit.findUnique({
      where: { id },
      select: { status: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Paciente não encontrado." },
        { status: 404 }
      );
    }

    if (existing.status !== "WAITING_TRIAGE") {
      return NextResponse.json(
        { error: "Apenas pacientes aguardando triagem podem ser classificados." },
        { status: 409 }
      );
    }

    const updated = await prisma.patientVisit.update({
      where: { id },
      data: {
        riskLevel,
        status: "WAITING_DOCTOR",
        triagedAt: new Date(),
        heartRate: hr.value,
        bloodPressure: rawBp || null,
        temperature: temp.value,
        oxygenSat: spo2.value,
        painScale: pain.value,
        triageNotes: body.triageNotes ? String(body.triageNotes).trim().slice(0, 1000) : null,
      },
    });

    broadcastQueueUpdate();

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/patients/[id]/triage error:", error);
    return NextResponse.json(
      { error: "Erro ao salvar triagem do paciente." },
      { status: 500 }
    );
  }
}
