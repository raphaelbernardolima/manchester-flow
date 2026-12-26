# 🏥 Manchester Flow — Triagem & Fila Inteligente

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![Neon](https://img.shields.io/badge/Neon-PostgreSQL-00E599?style=for-the-badge&logo=postgresql&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-Live_Demo-000000?style=for-the-badge&logo=vercel&logoColor=white)

Sistema full-stack de gestão de triagem e fila inteligente para pronto-socorro e clínicas, baseado no **Protocolo de Manchester** com **algoritmo de prioridade dinâmica** e atualização em **tempo real (SSE)**.

🔗 **Demo ao vivo:** [https://manchester-flow-six.vercel.app](https://manchester-flow-six.vercel.app)

---

## ✨ Diferencial Técnico: Prioridade Dinâmica

Em vez de uma fila FIFO simples, o motor de priorização (`src/lib/manchester.ts`) avalia continuamente cada paciente combinando:

1. **Peso base do Protocolo de Manchester**:
   - 🔴 **Vermelho (Emergência):** `0 min` — `1000 pts`
   - 🟠 **Laranja (Muito Urgente):** `10 min` — `800 pts`
   - 🟡 **Amarelo (Urgente):** `60 min` — `600 pts`
   - 🟢 **Verde (Pouco Urgente):** `120 min` — `400 pts`
   - 🔵 **Azul (Não Urgente):** `240 min` — `200 pts`
2. **Envelhecimento proporcional ao SLA** (`agingBoost`): quanto maior a porcentagem do tempo limite já consumida, maior a pontuação dentro da fila.
3. **Escalonamento automático e alerta visual**: quando um paciente atinge **≥ 75%** do tempo limite da sua cor (ex.: um paciente **Amarelo** aguardando há 52 min), o sistema dispara um alerta visual no painel da enfermagem e eleva sua pontuação automaticamente para reordenar a chamada médica.

---

## 🖥️ Módulos da Aplicação

| Módulo | Rota | Descrição |
| --- | --- | --- |
| **Visão Geral** | `/` | Hub central com indicadores em tempo real, alertas de SLA ativos e acesso rápido aos módulos. |
| **Totem de Triagem** | `/totem` | Autoatendimento para emissão de senha, registro da queixa principal e impressão limpa de comprovante. |
| **Painel da Enfermagem** | `/enfermagem` | Classificação de risco por cores, coleta de sinais vitais (FC, PA, Temp, SpO₂, Dor) e monitor de SLA. |
| **Painel do Médico** | `/medico` | Fila ordenada dinamicamente, seleção de consultório, chamada de pacientes e finalização. |
| **TV Sala de Espera** | `/tv` | Painel de chamada em alto contraste com alerta sonoro, anúncio por voz e atualização via **SSE**. |

---

## 🚀 Como Rodar Localmente

### 1. Clone o repositório e instale as dependências

```bash
git clone https://github.com/raphaelbernardolima/manchester-flow.git
cd manchester-flow
npm install
```

### 2. Configure o banco de dados (Neon PostgreSQL)

Copie o arquivo `.env.example` para `.env` e adicione sua connection string do Neon:

```bash
cp .env.example .env
```

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require&channel_binding=require"
```

### 3. Sincronize o schema e popule os dados de demonstração

```bash
npx prisma db push
npx tsx prisma/seed.ts
```

### 4. Inicie o servidor

```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000). Dica: abra `/totem`, `/enfermagem`, `/medico` e `/tv` em abas lado a lado para acompanhar as atualizações em tempo real!

---

## 🧱 Arquitetura

```text
prisma/
  schema.prisma          # Modelo PatientVisit + enums RiskLevel e PatientStatus
  seed.ts                # Pacientes de demonstração (inclui paciente Amarelo perto do limite)
src/
  lib/
    manchester.ts        # Algoritmo de prioridade dinâmica e cálculo de SLA
    queue.ts             # Snapshot enriquecido da fila e geração sequencial de senhas
    demo-data.ts         # Dados de demonstração compartilhados entre seed e reset
    realtime.ts          # Event bus em memória para broadcast SSE
    prisma.ts            # Singleton do Prisma Client
  app/
    api/
      stream/route.ts    # Endpoint SSE (tempo real)
      patients/          # CRUD do fluxo (totem, triagem, chamada, finalização)
      demo/reset/        # Reset rápido dos dados de demonstração
    totem/               # Módulo Totem
    enfermagem/          # Módulo Enfermagem
    medico/              # Módulo Médico
    tv/                  # Módulo TV Sala de Espera
```

---

## 📄 Licença

Este projeto está sob a licença MIT — veja o arquivo [LICENSE](./LICENSE) para detalhes.
