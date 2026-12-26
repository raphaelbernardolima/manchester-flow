import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { broadcastQueueUpdate } from "@/lib/realtime";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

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

    if (existing.status !== "IN_CONSULTATION") {
      return NextResponse.json(
        { error: "Apenas pacientes em atendimento podem ser finalizados." },
        { status: 409 }
      );
    }

    const updated = await prisma.patientVisit.update({
      where: { id },
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
      },
    });

    broadcastQueueUpdate();

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/patients/[id]/complete error:", error);
    return NextResponse.json(
      { error: "Erro ao finalizar atendimento." },
      { status: 500 }
    );
  }
}
