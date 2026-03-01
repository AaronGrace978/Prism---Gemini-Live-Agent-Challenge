import { create } from "zustand";
import type { Case, TranscriptEntry, GeminiModel } from "@/types";

interface CaseStore {
  activeCase: Case | null;
  setActiveCase: (c: Case | null) => void;
  updateCase: (c: Case) => void;

  transcript: TranscriptEntry[];
  addTranscript: (entry: TranscriptEntry) => void;
  clearTranscript: () => void;

  isConnected: boolean;
  setConnected: (v: boolean) => void;

  isRecording: boolean;
  setRecording: (v: boolean) => void;

  isCameraOn: boolean;
  setCameraOn: (v: boolean) => void;

  isSpeaking: boolean;
  setSpeaking: (v: boolean) => void;

  isProcessing: boolean;
  setProcessing: (v: boolean) => void;

  activeTab: "graph" | "timeline" | "evidence";
  setActiveTab: (t: "graph" | "timeline" | "evidence") => void;

  selectedModel: string;
  setSelectedModel: (m: string) => void;
  availableModels: GeminiModel[];
  setAvailableModels: (m: GeminiModel[]) => void;

  toasts: { id: string; message: string; type: "info" | "error" | "success" }[];
  addToast: (message: string, type?: "info" | "error" | "success") => void;
  removeToast: (id: string) => void;
}

export const useCaseStore = create<CaseStore>((set) => ({
  activeCase: null,
  setActiveCase: (c) => set({ activeCase: c }),
  updateCase: (c) => set({ activeCase: c }),

  transcript: [],
  addTranscript: (entry) =>
    set((s) => ({ transcript: [...s.transcript, entry] })),
  clearTranscript: () => set({ transcript: [] }),

  isConnected: false,
  setConnected: (v) => set({ isConnected: v }),

  isRecording: false,
  setRecording: (v) => set({ isRecording: v }),

  isCameraOn: false,
  setCameraOn: (v) => set({ isCameraOn: v }),

  isSpeaking: false,
  setSpeaking: (v) => set({ isSpeaking: v }),

  isProcessing: false,
  setProcessing: (v) => set({ isProcessing: v }),

  activeTab: "graph",
  setActiveTab: (t) => set({ activeTab: t }),

  selectedModel: "gemini-2.5-flash-native-audio-preview-12-2025",
  setSelectedModel: (m) => set({ selectedModel: m }),
  availableModels: [],
  setAvailableModels: (m) => set({ availableModels: m }),

  toasts: [],
  addToast: (message, type = "info") =>
    set((s) => {
      const id = Math.random().toString(36).slice(2, 8);
      setTimeout(() => {
        useCaseStore.getState().removeToast(id);
      }, 5000);
      return { toasts: [...s.toasts, { id, message, type }] };
    }),
  removeToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
