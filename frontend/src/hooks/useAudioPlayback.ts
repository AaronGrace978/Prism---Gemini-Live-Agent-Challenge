"use client";

import { useCallback, useRef } from "react";
import { useCaseStore } from "@/stores/caseStore";

const OUTPUT_SAMPLE_RATE = 24000;

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function pcm16ToFloat32(pcm: ArrayBuffer): Float32Array<ArrayBuffer> {
  const view = new DataView(pcm);
  const numSamples = pcm.byteLength / 2;
  const float32 = new Float32Array(numSamples) as Float32Array<ArrayBuffer>;
  for (let i = 0; i < numSamples; i++) {
    const int16 = view.getInt16(i * 2, true);
    float32[i] = int16 / 32768;
  }
  return float32;
}

export function useAudioPlayback() {
  const ctxRef = useRef<AudioContext | null>(null);
  const nextTimeRef = useRef(0);
  const gainRef = useRef<GainNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const setSpeaking = useCaseStore((s) => s.setSpeaking);

  const ensureContext = useCallback(() => {
    if (!ctxRef.current || ctxRef.current.state === "closed") {
      const ctx = new AudioContext({ sampleRate: OUTPUT_SAMPLE_RATE });
      ctxRef.current = ctx;
      gainRef.current = ctx.createGain();
      gainRef.current.gain.value = 1.0;
      gainRef.current.connect(ctx.destination);
    }
    if (ctxRef.current.state === "suspended") {
      ctxRef.current.resume();
    }
    return ctxRef.current;
  }, []);

  const playChunk = useCallback(
    (base64Pcm: string) => {
      const ctx = ensureContext();
      const pcmData = base64ToArrayBuffer(base64Pcm);
      const float32 = pcm16ToFloat32(pcmData);
      if (float32.length === 0) return;

      const buffer = ctx.createBuffer(1, float32.length, OUTPUT_SAMPLE_RATE);
      buffer.copyToChannel(float32, 0);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(gainRef.current || ctx.destination);

      const now = ctx.currentTime;
      const startTime = Math.max(nextTimeRef.current, now + 0.01);
      source.start(startTime);
      nextTimeRef.current = startTime + buffer.duration;

      activeSourcesRef.current.add(source);
      setSpeaking(true);

      source.onended = () => {
        activeSourcesRef.current.delete(source);
        if (activeSourcesRef.current.size === 0) {
          setSpeaking(false);
        }
      };
    },
    [ensureContext, setSpeaking],
  );

  const interrupt = useCallback(() => {
    for (const source of activeSourcesRef.current) {
      try { source.stop(); } catch { /* already stopped */ }
    }
    activeSourcesRef.current.clear();

    if (ctxRef.current && ctxRef.current.state !== "closed") {
      ctxRef.current.close();
    }
    ctxRef.current = null;
    gainRef.current = null;
    nextTimeRef.current = 0;
    setSpeaking(false);
  }, [setSpeaking]);

  return { playChunk, interrupt, stop: interrupt };
}
