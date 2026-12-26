import { getQueueSnapshot } from "@/lib/queue";
import { subscribeQueueUpdates } from "@/lib/realtime";

export async function GET(request: Request) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;

      const sendSnapshot = async () => {
        if (closed) return;
        try {
          const snapshot = await getQueueSnapshot();
          const payload = `data: ${JSON.stringify(snapshot)}\n\n`;
          controller.enqueue(encoder.encode(payload));
        } catch (err) {
          console.error("SSE snapshot error:", err);
        }
      };

      await sendSnapshot();

      const unsubscribe = subscribeQueueUpdates(() => {
        void sendSnapshot();
      });

      // Atualiza a cada 15s para manter os contadores de SLA e prioridade dinâmica vivos
      const interval = setInterval(() => {
        void sendSnapshot();
      }, 15000);

      const cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(interval);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // Stream already closed
        }
      };

      request.signal.addEventListener("abort", cleanup);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
