"use client";

import { useCallback, useRef } from "react";

export function useCameraStream(
  onFrame: (base64Jpeg: string) => void,
  fps = 1,
) {
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const start = useCallback(
    async (videoEl: HTMLVideoElement) => {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 768, height: 768, facingMode: "environment" },
      });
      streamRef.current = stream;
      videoRef.current = videoEl;
      videoEl.srcObject = stream;
      await videoEl.play();

      if (!canvasRef.current) {
        canvasRef.current = document.createElement("canvas");
        canvasRef.current.width = 768;
        canvasRef.current.height = 768;
      }

      timerRef.current = setInterval(() => {
        const canvas = canvasRef.current!;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(videoEl, 0, 0, 768, 768);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
        const base64 = dataUrl.split(",")[1];
        onFrame(base64);
      }, 1000 / fps);
    },
    [onFrame, fps],
  );

  const stop = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    timerRef.current = null;
    streamRef.current = null;
  }, []);

  return { start, stop };
}
