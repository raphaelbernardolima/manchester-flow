import { NextResponse } from "next/server";
import { RiskLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { broadcastQueueUpdate } from "@/lib/realtime";

const VALID_RISKS = new Set<RiskLevel>(["RED", "ORANGE", "YELLOW", "GREEN", "BLUE"]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const riskLevel = body.riskLevel as RiskLevel;

    if (!VALID_RISKS.has(riskLevel)) {
      return NextResponse.json(
        { error: "Classificação de risco inválida." },
        { status: 400 }
      );
    }

    const updated = await prisma.patientVisit.update({
      where: { id },
      data: {
        riskLevel,
        status: "WAITING_DOCTOR",
        triagedAt: new Date(),
        heartRate: body.heartRate ? Number(body.heartRate) : null,
        bloodPressure: body.bloodPressure ? String(body.bloodPressure).trim() : null,
        temperature: body.temperature ? Number(body.temperature) : null,
        oxygenSat: body.oxygenSat ? Number(body.oxygenSat) : null,
        painScale:
          body.painScale !== undefined && body.painScale !== ""
            ? Number(body.painScale)
            : null,
        triageNotes: body.triageNotes ? String(body.triageNotes).trim() : null,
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
