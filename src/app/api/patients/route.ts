import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateNextTicketCode, getQueueSnapshot } from "@/lib/queue";
import { broadcastQueueUpdate } from "@/lib/realtime";

export async function GET() {
  try {
    const snapshot = await getQueueSnapshot();
    return NextResponse.json(snapshot);
  } catch (error) {
    console.error("GET /api/patients error:", error);
    return NextResponse.json(
      { error: "Erro ao carregar a fila de pacientes." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const patientName = String(body.patientName ?? "").trim();
    const chiefComplaint = String(body.chiefComplaint ?? "").trim();
    const document = body.document ? String(body.document).trim() : null;

    if (!patientName || !chiefComplaint) {
      return NextResponse.json(
        { error: "Nome do paciente e queixa principal são obrigatórios." },
        { status: 400 }
      );
    }

    const ticketCode = await generateNextTicketCode();

    const visit = await prisma.patientVisit.create({
      data: {
        ticketCode,
        patientName,
        document,
        chiefComplaint,
        status: "WAITING_TRIAGE",
      },
    });

    broadcastQueueUpdate();

    return NextResponse.json(visit, { status: 201 });
  } catch (error) {
    console.error("POST /api/patients error:", error);
    return NextResponse.json(
      { error: "Erro ao registrar senha no totem." },
      { status: 500 }
    );
  }
}
