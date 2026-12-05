"use client";

import { useEffect, useRef } from "react";

interface BuildTerminalProps {
  subDomain: string;
  logs: string[];
  isBuilding: boolean;
  hasSelection: boolean;
  idleText?: string;
  waitingText?: string;
}

export function BuildTerminal({
  subDomain,
  logs,
  isBuilding,
  hasSelection,
  idleText = "Click Deploy to start your first build...",
  waitingText = `Waiting for logs on logs:${subDomain}...`,
}: BuildTerminalProps) {
  const terminalRef = useRef<HTMLDivElement>(null);

  // Auto-scroll inside the terminal container whenever new lines arrive
  useEffect(() => {
    const el = terminalRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 shadow-lg dark:bg-[#0d1016]">
      {/* Terminal header bar */}
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-800 px-4 py-2.5 dark:bg-[#151922]">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
        </div>
        <span className="font-mono text-[11px] text-zinc-400">
          ecs-runner — logs:{subDomain}
        </span>
        <span className="font-mono text-[10px] text-zinc-500">
          {isBuilding ? "LIVE" : hasSelection ? "LOGS" : "IDLE"}
        </span>
      </div>

      {/* Scrollable log body (scrollbar hidden, Lenis isolated) */}
      <div
        ref={terminalRef}
        data-lenis-prevent
        className="no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden h-[440px] overflow-y-auto p-4 font-mono text-xs leading-6 text-zinc-300"
      >
        {!hasSelection ? (
          <div className="text-zinc-500">
            <span className="text-emerald-400">$</span> {idleText}
          </div>
        ) : logs.length === 0 ? (
          <div className="text-zinc-500">
            <span className="text-emerald-400">$</span> {waitingText}
          </div>
        ) : (
          logs.map((line, idx) => {
            const isError =
              line.toLowerCase().includes("error") ||
              line.startsWith("Build failed");
            const isSuccess =
              line === "Done" ||
              line === "Build complete" ||
              line.startsWith("✓");

            return (
              <div
                key={idx}
                className="flex gap-3 whitespace-pre-wrap break-words"
              >
                <span className="w-6 shrink-0 select-none text-right text-zinc-600">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span
                  className={
                    isError
                      ? "text-red-400"
                      : isSuccess
                        ? "text-emerald-400"
                        : line.startsWith("uploading")
                          ? "text-zinc-400"
                          : "text-zinc-200"
                  }
                >
                  {line}
                </span>
              </div>
            );
          })
        )}

        {isBuilding && (
          <div className="mt-1 flex items-center gap-3">
            <span className="w-6 shrink-0" />
            <span className="inline-block h-3.5 w-2 animate-pulse bg-emerald-400" />
          </div>
        )}
      </div>
    </div>
  );
}
