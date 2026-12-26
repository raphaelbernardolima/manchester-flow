import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { broadcastQueueUpdate } from "@/lib/realtime";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const room = String(body?.room ?? "Consultório 01").trim().slice(0, 60) || "Consultório 01";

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

    if (existing.status !== "WAITING_DOCTOR") {
      return NextResponse.json(
        { error: "Apenas pacientes na fila médica podem ser chamados." },
        { status: 409 }
      );
    }

    const updated = await prisma.patientVisit.update({
      where: { id },
      data: {
        status: "IN_CONSULTATION",
        room,
        calledAt: new Date(),
      },
    });

    broadcastQueueUpdate();

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/patients/[id]/call error:", error);
    return NextResponse.json(
      { error: "Erro ao chamar paciente para atendimento." },
      { status: 500 }
    );
  }
}
