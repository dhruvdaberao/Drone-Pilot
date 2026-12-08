"use client";

import React, { useEffect, useState } from "react";
import { FlightCoachInsight } from "@/lib/simulation/flight-coach-types";
import { Info, X } from "lucide-react";

interface FlightCoachPanelProps {
  insight: FlightCoachInsight | null;
  history?: FlightCoachInsight[];
  onDismiss: () => void;
  onClearHistory?: () => void;
}

export function FlightCoachPanel({ insight, history = [], onDismiss }: FlightCoachPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);

  const activeInsight = insight || (history.length > 0 ? history[0] : null);

  useEffect(() => {
    if (insight) {
      setHasUnread(true);
    }
  }, [insight?.id]);

  const handleToggle = () => {
    setIsOpen((prev) => !prev);
    setHasUnread(false);
  };

  const handleClose = () => {
    setIsOpen(false);
    setHasUnread(false);
    onDismiss();
  };

  return (
    <div className="fixed top-[76px] right-3 sm:right-5 z-30 flex flex-col items-end pointer-events-none font-sans select-none">
      {/* Compact Info Icon Button (cleanly spaced left of Weather & Radar) */}
      <div className="mr-[168px] sm:mr-[210px] pointer-events-auto">
        <button
          type="button"
          onClick={handleToggle}
          className="relative h-9 w-9 sm:h-[38px] sm:w-[38px] rounded-lg bg-[#0d0f13]/92 hover:bg-[#14171d] border border-white/[0.1] hover:border-[#FF5500]/60 text-neutral-300 hover:text-white flex items-center justify-center shadow-lg backdrop-blur-xl transition-colors cursor-pointer"
          title="Flight Telemetry & Status Info"
          aria-label="Toggle Flight Info"
        >
          <Info className="w-4 h-4 text-[#FF5500]" />
          {hasUnread && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#FF5500] border border-[#08090a]" />
          )}
        </button>
      </div>

      {/* Small Closable Message Bubble (Only opens when user clicks the icon) */}
      {isOpen && (
        <div className="mt-2 w-72 sm:w-80 max-w-[calc(100vw-24px)] pointer-events-auto bg-[#0d0f13]/95 backdrop-blur-xl border border-white/[0.1] rounded-xl p-3.5 shadow-2xl space-y-2 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.07]">
            <div className="flex items-center gap-2 min-w-0">
              <Info className="w-3.5 h-3.5 text-[#FF5500] shrink-0" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-white truncate">
                {activeInsight ? activeInsight.title : "Flight Status"}
              </span>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="text-neutral-400 hover:text-white p-0.5 rounded cursor-pointer"
              title="Close"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {activeInsight ? (
            <div className="space-y-1.5">
              <p className="text-xs text-neutral-300 leading-relaxed">
                {activeInsight.explanation.what} {activeInsight.explanation.why}
              </p>
              {activeInsight.explanation.learn && (
                <p className="text-[11px] text-neutral-400 pt-1 border-t border-white/[0.05]">
                  {activeInsight.explanation.learn}
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-neutral-400 leading-relaxed">
              All flight systems nominal. Adjust wind, payload, or motors in the side drawers to inspect live telemetry notes here.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
