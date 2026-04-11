"use client";

import { useState, useEffect, useRef } from "react";
import { AlertCircle, AlertTriangle, X, Flame, Zap } from "lucide-react";
import type { DamageEvent } from "@/types/circuitLab";

interface DamageToastProps {
  damages: DamageEvent[];
}

interface ToastItem {
  id: string;
  damage: DamageEvent;
  visible: boolean;
}

export default function DamageToast({ damages }: DamageToastProps) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const prevDamageIds = useRef<Set<string>>(new Set());

  // Show new toasts when damages change
  useEffect(() => {
    const currentIds = new Set(damages.map((d) => d.wireId));
    const newDamages = damages.filter((d) => !prevDamageIds.current.has(d.wireId));
    prevDamageIds.current = currentIds;

    if (newDamages.length === 0) return;

    const newToasts: ToastItem[] = newDamages.map((d) => ({
      id: `${d.wireId}_${Date.now()}`,
      damage: d,
      visible: true,
    }));

    setToasts((prev) => [...prev, ...newToasts]);

    // Auto-dismiss after 6 seconds
    const timers = newToasts.map((toast) =>
      setTimeout(() => {
        setToasts((prev) =>
          prev.map((t) => (t.id === toast.id ? { ...t, visible: false } : t)),
        );
        // Remove from DOM after animation
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== toast.id));
        }, 300);
      }, 6000),
    );

    return () => timers.forEach(clearTimeout);
  }, [damages]);

  const dismissToast = (id: string) => {
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, visible: false } : t)),
    );
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 300);
  };

  if (toasts.length === 0) return null;

  return (
    <div className="absolute bottom-16 right-3 z-30 space-y-2 max-w-sm">
      {toasts.map((toast) => {
        const d = toast.damage;
        const isCritical = d.severity === "critical";

        return (
          <div
            key={toast.id}
            className={`transition-all duration-300 ${
              toast.visible
                ? "opacity-100 translate-x-0"
                : "opacity-0 translate-x-8"
            }`}
          >
            <div
              className={`p-3 rounded-xl border backdrop-blur-sm shadow-lg ${
                isCritical
                  ? "bg-red-950/90 border-red-700/60"
                  : "bg-yellow-950/90 border-yellow-700/60"
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-1.5">
                <div className="flex items-center gap-1.5">
                  {d.type === "short-circuit" ? (
                    <Zap className="w-4 h-4 text-red-400" />
                  ) : d.type === "power-overload" ? (
                    <Flame className="w-4 h-4 text-orange-400" />
                  ) : isCritical ? (
                    <AlertCircle className="w-4 h-4 text-red-400" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-yellow-400" />
                  )}
                  <span
                    className={`text-[12px] font-bold ${
                      isCritical ? "text-red-300" : "text-yellow-300"
                    }`}
                  >
                    {d.title}
                  </span>
                </div>
                <button
                  onClick={() => dismissToast(toast.id)}
                  className="text-gray-500 hover:text-white p-0.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Message */}
              <p className="text-[10px] text-gray-300 mb-2">{d.message}</p>

              {/* Real-world consequence */}
              <div className="px-2 py-1.5 bg-black/30 rounded-lg mb-2">
                <p className="text-[9px] text-gray-400 italic leading-relaxed">
                  <span className="text-gray-500 font-medium not-italic">
                    Real-world:
                  </span>{" "}
                  {d.realWorldConsequence}
                </p>
              </div>

              {/* Fix */}
              <div className="flex items-start gap-1.5">
                <span className="text-[9px] text-emerald-400 font-medium shrink-0">
                  Fix:
                </span>
                <p className="text-[9px] text-emerald-300/80">{d.fix}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
