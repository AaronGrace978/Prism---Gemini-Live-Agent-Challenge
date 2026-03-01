"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { useCaseStore } from "@/stores/caseStore";
import CaseBoard from "@/components/case/CaseBoard";
import { Shield, Loader2 } from "lucide-react";

export default function CasePage() {
  const { id } = useParams<{ id: string }>();
  const { setActiveCase, activeCase } = useCaseStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getCase(id)
      .then((c) => {
        setActiveCase(c);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [id, setActiveCase]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (error || !activeCase) {
    return (
      <div className="min-h-screen flex items-center justify-center flex-col gap-4">
        <Shield className="w-12 h-12 text-destructive/50" />
        <p className="text-muted-foreground">{error || "Case not found"}</p>
        <a href="/" className="text-primary hover:underline text-sm">
          Back to dashboard
        </a>
      </div>
    );
  }

  return <CaseBoard caseId={id} />;
}
