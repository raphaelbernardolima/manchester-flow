import { PrismaClient } from "@prisma/client";
import { buildDemoVisits } from "../src/lib/demo-data";

const prisma = new PrismaClient();

async function main() {
  console.log("Limpando dados anteriores...");
  await prisma.patientVisit.deleteMany();

  console.log("Inserindo pacientes de demonstração (Protocolo de Manchester)...");
  await prisma.patientVisit.createMany({
    data: buildDemoVisits(),
  });

  console.log("Seed concluído com sucesso!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
