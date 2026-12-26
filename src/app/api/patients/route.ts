import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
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
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Corpo da requisição inválido." },
        { status: 400 }
      );
    }

    const patientName = String(body.patientName ?? "").trim();
    const chiefComplaint = String(body.chiefComplaint ?? "").trim();
    const document = body.document ? String(body.document).trim() : null;

    if (!patientName || !chiefComplaint) {
      return NextResponse.json(
        { error: "Nome do paciente e queixa principal são obrigatórios." },
        { status: 400 }
      );
    }

    if (patientName.length > 150 || chiefComplaint.length > 500 || (document && document.length > 40)) {
      return NextResponse.json(
        { error: "Um ou mais campos excedem o tamanho máximo permitido." },
        { status: 400 }
      );
    }

    let visit = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const ticketCode = await generateNextTicketCode(attempt);
      try {
        visit = await prisma.patientVisit.create({
          data: {
            ticketCode,
            patientName,
            document,
            chiefComplaint,
            status: "WAITING_TRIAGE",
          },
        });
        break;
      } catch (err) {
        const isUniqueViolation =
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === "P2002";
        if (!isUniqueViolation || attempt === 4) {
          throw err;
        }
      }
    }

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
