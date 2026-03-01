"use client";

import { useRef, useCallback } from "react";
import { useCaseStore } from "@/stores/caseStore";
import { useAudioStream } from "@/hooks/useAudioStream";
import { useCameraStream } from "@/hooks/useCameraStream";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Plug,
  Unplug,
  Volume2,
} from "lucide-react";

interface Props {
  socket: ReturnType<typeof import("@/hooks/usePrismSocket").usePrismSocket>;
  audioPlayback: ReturnType<
    typeof import("@/hooks/useAudioPlayback").useAudioPlayback
  >;
}

export default function LiveControls({ socket, audioPlayback }: Props) {
  const {
    isConnected,
    isRecording,
    setRecording,
    isCameraOn,
    setCameraOn,
    isSpeaking,
    isProcessing,
  } = useCaseStore();

  const videoRef = useRef<HTMLVideoElement>(null);

  const audioStream = useAudioStream(
    useCallback(
      (b64: string) => {
        if (isSpeaking) {
          audioPlayback.interrupt();
        }
        socket.sendAudio(b64);
      },
      [socket, isSpeaking, audioPlayback],
    ),
  );

  const cameraStream = useCameraStream(
    useCallback(
      (b64: string) => socket.sendImage(b64),
      [socket],
    ),
  );

  function handleConnect() {
    if (isConnected) {
      audioStream.stop();
      cameraStream.stop();
      audioPlayback.stop();
      setRecording(false);
      setCameraOn(false);
      socket.disconnect();
    } else {
      socket.connect("audio");
    }
  }

  function handleMic() {
    if (isRecording) {
      audioStream.stop();
      setRecording(false);
    } else {
      audioStream.start();
      setRecording(true);
    }
  }

  function handleCamera() {
    if (isCameraOn) {
      cameraStream.stop();
      setCameraOn(false);
    } else if (videoRef.current) {
      cameraStream.start(videoRef.current);
      setCameraOn(true);
    }
  }

  return (
    <div className="p-4 border-b border-border/50 shrink-0">
      {/* Camera preview */}
      <div className="relative mb-3 rounded-lg overflow-hidden bg-secondary aspect-video">
        <video
          ref={videoRef}
          className={`w-full h-full object-cover ${isCameraOn ? "" : "hidden"}`}
          muted
          playsInline
        />
        {!isCameraOn && (
          <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
            <VideoOff className="w-8 h-8 opacity-30" />
          </div>
        )}
        {isCameraOn && (
          <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/80 text-white text-[10px] font-medium">
            <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            LIVE
          </div>
        )}

        {/* Speaking overlay */}
        {isSpeaking && isConnected && (
          <div className="absolute bottom-0 left-0 right-0 flex items-center justify-center gap-1.5 py-2 bg-gradient-to-t from-black/60 to-transparent">
            <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
            <div className="flex gap-0.5 items-end h-4">
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="w-0.5 bg-cyan-400 rounded-full audio-bar"
                  style={{
                    animationDelay: `${i * 0.1}s`,
                  }}
                />
              ))}
            </div>
            <span className="text-[10px] text-cyan-300 font-medium ml-1">
              PRISM Speaking
            </span>
          </div>
        )}
      </div>

      {/* Processing indicator */}
      {isProcessing && isConnected && !isSpeaking && (
        <div className="mb-3 flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/5 border border-primary/20">
          <div className="flex gap-1 items-center">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0s" }} />
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0.15s" }} />
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0.3s" }} />
          </div>
          <span className="text-[11px] text-primary/80">
            PRISM is analyzing...
          </span>
        </div>
      )}

      {/* Control buttons */}
      <div className="flex gap-2">
        <button
          onClick={handleConnect}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm transition ${
            isConnected
              ? "bg-destructive/20 text-destructive hover:bg-destructive/30"
              : "bg-primary text-primary-foreground hover:bg-primary/90"
          }`}
        >
          {isConnected ? (
            <>
              <Unplug className="w-4 h-4" /> Disconnect
            </>
          ) : (
            <>
              <Plug className="w-4 h-4" /> Connect to PRISM
            </>
          )}
        </button>

        <button
          onClick={handleMic}
          disabled={!isConnected}
          className={`p-2.5 rounded-lg transition disabled:opacity-30 ${
            isRecording
              ? "bg-red-500/20 text-red-400 pulse-glow"
              : "bg-secondary text-muted-foreground hover:text-foreground"
          }`}
          title={isRecording ? "Stop microphone" : "Start microphone"}
        >
          {isRecording ? (
            <Mic className="w-4 h-4" />
          ) : (
            <MicOff className="w-4 h-4" />
          )}
        </button>

        <button
          onClick={handleCamera}
          disabled={!isConnected}
          className={`p-2.5 rounded-lg transition disabled:opacity-30 ${
            isCameraOn
              ? "bg-blue-500/20 text-blue-400"
              : "bg-secondary text-muted-foreground hover:text-foreground"
          }`}
          title={isCameraOn ? "Stop camera" : "Start camera"}
        >
          {isCameraOn ? (
            <Video className="w-4 h-4" />
          ) : (
            <VideoOff className="w-4 h-4" />
          )}
        </button>
      </div>
    </div>
  );
}
