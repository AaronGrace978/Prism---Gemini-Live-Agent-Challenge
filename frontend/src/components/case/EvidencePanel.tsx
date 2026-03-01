"use client";

import { useState, useRef, useCallback } from "react";
import { useCaseStore } from "@/stores/caseStore";
import { FileText, Upload, Image, File } from "lucide-react";

interface Props {
  socket: ReturnType<typeof import("@/hooks/usePrismSocket").usePrismSocket>;
}

export default function EvidencePanel({ socket }: Props) {
  const { activeCase, isConnected } = useCaseStore();
  const evidence = activeCase?.evidence ?? [];
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = useCallback(
    async (file: globalThis.File) => {
      if (!isConnected) return;
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.split(",")[1];
        const mime = file.type || "image/jpeg";
        socket.sendImage(base64, mime);
      };
      reader.readAsDataURL(file);
    },
    [isConnected, socket],
  );

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  function handleInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }

  return (
    <div className="p-6">
      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
        <FileText className="w-5 h-5 text-primary" />
        Evidence Locker
      </h3>

      {/* Upload zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
        className={`mb-6 border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition ${
          dragOver
            ? "border-primary bg-primary/5"
            : "border-border hover:border-primary/50"
        } ${!isConnected ? "opacity-40 pointer-events-none" : ""}`}
      >
        <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">
          Drop evidence here or click to upload
        </p>
        <p className="text-xs text-muted-foreground/60 mt-1">
          Images, documents, photos — PRISM will analyse them live
        </p>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,.pdf,.txt,.doc,.docx"
          onChange={handleInput}
          className="hidden"
        />
      </div>

      {/* Evidence grid */}
      {evidence.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground">
          <File className="w-12 h-12 mx-auto mb-2 opacity-20" />
          <p className="text-sm">No evidence collected yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {evidence.map((ev) => (
            <div key={ev.id} className="glass rounded-lg p-3">
              <div className="flex items-center gap-2 mb-2">
                {ev.mime_type?.startsWith("image") ? (
                  <Image className="w-4 h-4 text-primary" />
                ) : (
                  <File className="w-4 h-4 text-muted-foreground" />
                )}
                <span className="text-xs font-medium truncate">
                  {ev.filename}
                </span>
              </div>
              {ev.data_uri && (
                <img
                  src={ev.data_uri}
                  alt={ev.filename}
                  className="w-full rounded-md mb-2"
                />
              )}
              {ev.description && (
                <p className="text-xs text-muted-foreground">
                  {ev.description}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
