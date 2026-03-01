"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { CaseSummary } from "@/types";
import {
  Plus,
  FolderSearch,
  Shield,
  Activity,
  FileText,
  Users,
  Network,
  Clock,
  Trash2,
} from "lucide-react";

export default function Dashboard() {
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [backendOk, setBackendOk] = useState<boolean | null>(null);
  const router = useRouter();

  useEffect(() => {
    api
      .health()
      .then(() => {
        setBackendOk(true);
        return api.listCases();
      })
      .then(setCases)
      .catch(() => setBackendOk(false));
  }, []);

  async function handleCreate() {
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      const c = await api.createCase(newTitle, newDesc);
      await api.activateCase(c.id);
      router.push(`/case/${c.id}`);
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: string) {
    await api.deleteCase(id);
    setCases((prev) => prev.filter((c) => c.id !== id));
  }

  async function handleOpen(id: string) {
    await api.activateCase(id);
    router.push(`/case/${id}`);
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-border/50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
              <Shield className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">PRISM</h1>
              <p className="text-xs text-muted-foreground">
                Investigative Intelligence Platform
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${backendOk === true ? "bg-green-500" : backendOk === false ? "bg-red-500" : "bg-yellow-500"}`}
            />
            <span className="text-xs text-muted-foreground">
              {backendOk === true
                ? "Agent Online"
                : backendOk === false
                  ? "Agent Offline"
                  : "Connecting..."}
            </span>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-10">
        {/* Hero */}
        <div className="mb-10">
          <h2 className="text-3xl font-bold mb-2">Case Dashboard</h2>
          <p className="text-muted-foreground">
            Create a new investigation or continue an existing case.
          </p>
        </div>

        {/* New case form */}
        {!showForm ? (
          <button
            onClick={() => setShowForm(true)}
            className="mb-8 flex items-center gap-2 px-5 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition"
          >
            <Plus className="w-4 h-4" />
            New Investigation
          </button>
        ) : (
          <div className="mb-8 glass rounded-xl p-6 max-w-lg">
            <h3 className="font-semibold mb-4">Open New Case</h3>
            <input
              placeholder="Case title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full mb-3 px-4 py-2 rounded-lg bg-secondary text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/50"
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            />
            <textarea
              placeholder="Brief description (optional)"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              rows={2}
              className="w-full mb-4 px-4 py-2 rounded-lg bg-secondary text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/50 resize-none"
            />
            <div className="flex gap-3">
              <button
                onClick={handleCreate}
                disabled={creating || !newTitle.trim()}
                className="px-5 py-2 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition disabled:opacity-50"
              >
                {creating ? "Creating..." : "Create Case"}
              </button>
              <button
                onClick={() => setShowForm(false)}
                className="px-5 py-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80 transition"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Cases grid */}
        {cases.length === 0 && backendOk === true && (
          <div className="text-center py-20">
            <FolderSearch className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-muted-foreground">
              No cases yet. Start a new investigation.
            </p>
          </div>
        )}

        {backendOk === false && (
          <div className="text-center py-20">
            <Activity className="w-16 h-16 text-red-500/30 mx-auto mb-4" />
            <p className="text-muted-foreground mb-2">
              Cannot connect to the PRISM backend.
            </p>
            <p className="text-xs text-muted-foreground">
              Make sure the backend is running on{" "}
              <code className="text-primary">localhost:8000</code>
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cases.map((c) => (
            <div
              key={c.id}
              className="glass rounded-xl p-5 hover:border-primary/50 transition cursor-pointer group"
              onClick={() => handleOpen(c.id)}
            >
              <div className="flex items-start justify-between mb-3">
                <h3 className="font-semibold group-hover:text-primary transition">
                  {c.title}
                </h3>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(c.id);
                  }}
                  className="p-1 rounded hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition opacity-0 group-hover:opacity-100"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Users className="w-3 h-3" /> {c.entity_count} entities
                </span>
                <span className="flex items-center gap-1">
                  <Network className="w-3 h-3" /> {c.relationship_count} links
                </span>
                <span className="flex items-center gap-1">
                  <FileText className="w-3 h-3" /> {c.evidence_count} evidence
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {c.timeline_count} events
                </span>
              </div>
              <div className="mt-3 text-xs">
                <span
                  className={`inline-block px-2 py-0.5 rounded-full ${
                    c.status === "open"
                      ? "bg-green-500/20 text-green-400"
                      : c.status === "in_progress"
                        ? "bg-yellow-500/20 text-yellow-400"
                        : c.status === "closed"
                          ? "bg-muted text-muted-foreground"
                          : "bg-blue-500/20 text-blue-400"
                  }`}
                >
                  {c.status.replace("_", " ")}
                </span>
              </div>
            </div>
          ))}
        </div>
      </main>

      <footer className="border-t border-border/30 px-6 py-3 text-center text-xs text-muted-foreground">
        PRISM &mdash; Built with Gemini Live API &amp; Google ADK for the Gemini
        Live Agent Challenge
      </footer>
    </div>
  );
}
