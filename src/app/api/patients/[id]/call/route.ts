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
    const room = String(body.room ?? "Consultório 01").trim() || "Consultório 01";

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
