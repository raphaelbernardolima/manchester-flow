import { NextResponse } from "next/server";
import { buildDemoVisits } from "@/lib/demo-data";
import { prisma } from "@/lib/prisma";
import { broadcastQueueUpdate } from "@/lib/realtime";

export async function POST() {
  try {
    await prisma.$transaction([
      prisma.patientVisit.deleteMany(),
      prisma.patientVisit.createMany({
        data: buildDemoVisits(),
      }),
    ]);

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
