"use client";

import { useCallback, useEffect, useState } from "react";
import type { QueueSnapshot } from "@/lib/queue";

export function useQueueStream() {
  const [snapshot, setSnapshot] = useState<QueueSnapshot | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/patients", { cache: "no-store" });
      if (!res.ok) throw new Error("Falha ao buscar fila");
      const data: QueueSnapshot = await res.json();
      setSnapshot(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro de conexão");
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadInitial() {
      try {
        const res = await fetch("/api/patients", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Falha ao buscar fila");
        const data: QueueSnapshot = await res.json();
        setSnapshot(data);
        setError(null);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Erro de conexão");
      }
    }

    void loadInitial();

    const eventSource = new EventSource("/api/stream");

    eventSource.onopen = () => {
      setConnected(true);
      setError(null);
    };

    eventSource.onmessage = (event) => {
      try {
        const data: QueueSnapshot = JSON.parse(event.data);
        setSnapshot(data);
        setConnected(true);
      } catch {
        // Ignore malformed payloads
      }
    };

    eventSource.onerror = () => {
      setConnected(false);
    };

    return () => {
      controller.abort();
      eventSource.close();
    };
  }, []);

  return { snapshot, connected, error, refresh };
}
