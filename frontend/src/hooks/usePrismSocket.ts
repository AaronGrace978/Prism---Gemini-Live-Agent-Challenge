"use client";

import { useCallback, useEffect, useRef } from "react";
import { WS_BASE } from "@/lib/utils";
import { useCaseStore } from "@/stores/caseStore";
import type { Case } from "@/types";

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

interface AudioChunkCallback {
  (base64Pcm: string): void;
}

export function usePrismSocket(
  userId: string,
  sessionId: string,
  onAudioChunk?: AudioChunkCallback,
) {
  const wsRef = useRef<WebSocket | null>(null);
  const onAudioChunkRef = useRef(onAudioChunk);
  onAudioChunkRef.current = onAudioChunk;

  const {
    setConnected,
    addTranscript,
    updateCase,
    setProcessing,
    addToast,
  } = useCaseStore();

  const selectedModelRef = useRef(useCaseStore.getState().selectedModel);
  useEffect(() => {
    return useCaseStore.subscribe((s) => {
      selectedModelRef.current = s.selectedModel;
    });
  }, []);

  const handleEvent = useCallback(
    (event: Record<string, unknown>) => {
      if (event._case_update) {
        updateCase(event._case_update as unknown as Case);
      }

      const content = event.content as
        | {
            parts?: {
              text?: string;
              inlineData?: { data: string; mimeType: string };
              inline_data?: { data: string; mime_type: string };
            }[];
          }
        | undefined;

      if (content?.parts) {
        for (const part of content.parts) {
          // Handle audio data from the model
          const inlineData = part.inlineData || part.inline_data;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const rawData = inlineData as Record<string, any> | undefined;
          const mimeType: string = rawData?.mimeType || rawData?.mime_type || "";
          if (rawData?.data && mimeType.startsWith("audio/")) {
            onAudioChunkRef.current?.(rawData.data as string);
            setProcessing(false);
            continue;
          }

          if (part.text) {
            const role =
              (event.author as string) === "user" ? "user" : "agent";
            const sc = event.serverContent as Record<string, unknown> | undefined;
            const isTranscription = !!(
              sc?.inputTranscription || sc?.outputTranscription
            );

            if (!isTranscription) {
              setProcessing(false);
              addTranscript({
                id: uid(),
                role,
                text: part.text,
                timestamp: new Date(),
              });
            }
          }
        }
      }

      // Handle transcriptions
      const sc = event.serverContent as Record<string, unknown> | undefined;
      if (sc?.outputTranscription) {
        const t = sc.outputTranscription as { text: string };
        if (t.text?.trim()) {
          setProcessing(false);
          addTranscript({
            id: uid(),
            role: "agent",
            text: t.text,
            timestamp: new Date(),
          });
        }
      }
      if (sc?.inputTranscription) {
        const t = sc.inputTranscription as { text: string };
        if (t.text?.trim()) {
          addTranscript({
            id: uid(),
            role: "user",
            text: t.text,
            timestamp: new Date(),
          });
        }
      }

      // Detect interruption (barge-in)
      if (sc?.interrupted) {
        setProcessing(false);
      }
    },
    [addTranscript, updateCase, setProcessing],
  );

  const connect = useCallback(
    (mode: "audio" | "text" = "audio") => {
      if (wsRef.current?.readyState === WebSocket.OPEN) return;

      const path = mode === "audio" ? "ws" : "ws/text";
      const model = selectedModelRef.current;
      const modelParam = model
        ? `?model=${encodeURIComponent(model)}`
        : "";
      const ws = new WebSocket(
        `${WS_BASE}/${path}/${userId}/${sessionId}${modelParam}`,
      );
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        addToast("Connected to PRISM", "success");
      };

      ws.onclose = (e) => {
        setConnected(false);
        setProcessing(false);
        if (e.code !== 1000) {
          addToast("Connection lost — check your network", "error");
        }
      };

      ws.onerror = () => {
        setConnected(false);
        setProcessing(false);
        addToast("Connection error", "error");
      };

      ws.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data);
          handleEvent(data);
        } catch {
          // binary audio — should not happen in current architecture
        }
      };
    },
    [userId, sessionId, setConnected, setProcessing, handleEvent, addToast],
  );

  const sendText = useCallback(
    (text: string) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "text", text }));
        setProcessing(true);
      }
    },
    [setProcessing],
  );

  const sendAudio = useCallback((pcmBase64: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "audio", data: pcmBase64 }));
    }
  }, []);

  const sendImage = useCallback(
    (base64: string, mimeType = "image/jpeg") => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({ type: "image", data: base64, mime_type: mimeType }),
        );
        setProcessing(true);
      }
    },
    [setProcessing],
  );

  const disconnect = useCallback(() => {
    wsRef.current?.close(1000);
    wsRef.current = null;
    setConnected(false);
    setProcessing(false);
  }, [setConnected, setProcessing]);

  useEffect(() => {
    return () => {
      wsRef.current?.close();
    };
  }, []);

  return { connect, disconnect, sendText, sendAudio, sendImage, ws: wsRef };
}
