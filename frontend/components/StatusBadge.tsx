"use client";

export function StatusBadge({ status }: { status?: string }) {
  if (!status) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 px-2 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-stone-800">
        NEW
      </span>
    );
  }

  const styles =
    status === "READY"
      ? {
          dot: "bg-emerald-500",
          pill: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        }
      : status === "FAIL"
        ? {
            dot: "bg-red-500",
            pill: "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
          }
        : {
            dot: "bg-amber-500 animate-pulse",
            pill: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
          };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium ${styles.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
      {status}
    </span>
  );
}
