"use client";

import React, { useEffect, useState } from "react";
import { Keyboard, RotateCcw, X } from "lucide-react";
import {
  DEFAULT_HOTKEY_MAP,
  HOTKEY_DEFINITIONS,
  formatComboLabel,
  keyboardEventToCombo,
  type HotkeyActionId,
  type HotkeyMap,
} from "@/lib/hotkeys";

interface HotkeySettingsModalProps {
  open: boolean;
  onClose: () => void;
  enabled: boolean;
  onToggleEnabled: (enabled: boolean) => void;
  hotkeys: HotkeyMap;
  onChangeHotkeys: (next: HotkeyMap) => void;
}

const CATEGORIES = [
  "Clock",
  "Scoring",
  "Overlays & Clean Feed",
  "Events",
] as const;

export function HotkeySettingsModal({
  open,
  onClose,
  enabled,
  onToggleEnabled,
  hotkeys,
  onChangeHotkeys,
}: HotkeySettingsModalProps) {
  const [recordingId, setRecordingId] = useState<HotkeyActionId | null>(null);

  useEffect(() => {
    if (!open || !recordingId) return;

    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.code === "Escape" && !e.shiftKey && !e.ctrlKey && !e.altKey && recordingId !== "CLEAR_BANNERS") {
        setRecordingId(null);
        return;
      }

      const combo = keyboardEventToCombo(e);
      if (!combo) return;

      const updated: HotkeyMap = { ...hotkeys };
      // Clear any conflicting binding cleanly
      for (const key of Object.keys(updated) as HotkeyActionId[]) {
        if (updated[key] === combo && key !== recordingId) {
          updated[key] = "";
        }
      }
      updated[recordingId] = combo;
      onChangeHotkeys(updated);
      setRecordingId(null);
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open, recordingId, hotkeys, onChangeHotkeys]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => {
        setRecordingId(null);
        onClose();
      }}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Studio Keyboard Shortcuts
              </h2>
              <p className="text-xs text-slate-400">
                Click any shortcut pill and press your desired key combination. Shortcuts pause while typing in text inputs.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Master Toggle Bar */}
        <div className="px-5 py-3 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => onToggleEnabled(e.target.checked)}
              className="w-4 h-4 rounded border-slate-600 bg-slate-900 text-amber-400"
            />
            <span className="text-xs font-bold text-white">
              Enable Live Keyboard Shortcuts
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                enabled
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "bg-slate-800 text-slate-400"
              }`}
            >
              {enabled ? "ACTIVE" : "PAUSED"}
            </span>
          </label>

          <button
            type="button"
            onClick={() => {
              setRecordingId(null);
              onChangeHotkeys({ ...DEFAULT_HOTKEY_MAP });
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
        </div>

        {/* Shortcuts List */}
        <div className="p-5 overflow-y-auto studio-scroll space-y-5">
          {CATEGORIES.map((category) => {
            const items = HOTKEY_DEFINITIONS.filter(
              (h) => h.category === category
            );
            return (
              <div key={category} className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-widest text-sky-400">
                  {category}
                </div>
                <div className="space-y-1.5">
                  {items.map((def) => {
                    const isRecording = recordingId === def.id;
                    const combo = hotkeys[def.id] || "";
                    return (
                      <div
                        key={def.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white">
                            {def.label}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {def.description}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setRecordingId(isRecording ? null : def.id)
                            }
                            className={`min-w-[110px] px-3 py-1.5 rounded-lg font-mono text-xs font-bold border transition-all ${
                              isRecording
                                ? "bg-amber-500/25 border-amber-400 text-amber-200 animate-pulse"
                                : combo
                                  ? "bg-slate-800 hover:bg-slate-700 border-slate-700 text-sky-200"
                                  : "bg-slate-900 border-dashed border-slate-700 text-slate-500 hover:text-slate-300"
                            }`}
                          >
                            {isRecording
                              ? "Press key..."
                              : formatComboLabel(combo)}
                          </button>

                          {combo && !isRecording && (
                            <button
                              type="button"
                              onClick={() =>
                                onChangeHotkeys({ ...hotkeys, [def.id]: "" })
                              }
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-300 hover:bg-slate-800"
                              title="Unbind shortcut"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
