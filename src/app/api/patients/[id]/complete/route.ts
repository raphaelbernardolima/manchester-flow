import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { broadcastQueueUpdate } from "@/lib/realtime";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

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
