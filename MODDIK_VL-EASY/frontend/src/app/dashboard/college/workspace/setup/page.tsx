"use client";

import { useRouter } from "next/navigation";
import PageTransition from "@/components/ui/PageTransition";
import BoardSelector from "@/components/workspace/BoardSelector";

import { useState } from "react";
import { apiFetch } from "@/lib/api";

export default function WorkspaceSetupPage() {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);

  const handleComplete = async (selections: Record<string, string>) => {
    setIsCreating(true);
    try {
      const title = selections["Project Name"];
      const board = "basys3";
      const language = "verilog";

      const res = await apiFetch<{ id: string }>("/api/workspace/projects", {
        method: "POST",
        body: JSON.stringify({ title, board, language })
      });

      router.push(`/dashboard/college/workspace/${res.id}`);
    } catch (err: any) {
      console.error("Failed to create project:", err);
      setIsCreating(false);
      alert("Failed to create project: " + err.message);
    }
  };

  return (
    <PageTransition>
      {isCreating ? (
        <div className="min-h-[80vh] flex flex-col items-center justify-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
          <h2 className="text-xl font-bold text-gray-900">Creating Project...</h2>
          <p className="text-sm text-gray-500">Initializing your digital twin environment</p>
        </div>
      ) : (
        <BoardSelector onComplete={handleComplete} />
      )}
    </PageTransition>
  );
}
