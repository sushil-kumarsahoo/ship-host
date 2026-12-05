"use client";

import { useEffect, useState, SubmitEvent } from "react";
import { Plus, X } from "lucide-react";

interface NewProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (data: { name: string; gitURL: string }) => Promise<void>;
}

export function NewProjectModal({
  open,
  onClose,
  onCreate,
}: NewProjectModalProps) {
  const [name, setName] = useState("");
  const [gitURL, setGitURL] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreating(true);
    try {
      await onCreate({ name, gitURL });
      setName("");
      setGitURL("");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl border border-zinc-200 bg-[#faf9f6] p-6 shadow-2xl dark:border-stone-800 dark:bg-[#1c1c1a]"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-tight">
              New Project
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Import a public Git repository to deploy on ECS.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-[#252522] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Project name
            </label>
            <input
              type="text"
              required
              autoFocus
              placeholder="my-react-app"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9 w-full rounded-md border border-zinc-200 bg-transparent px-3 text-xs outline-none focus:border-zinc-800 dark:border-stone-800 dark:focus:border-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Git repository URL
            </label>
            <input
              type="url"
              required
              placeholder="https://github.com/user/repo.git"
              value={gitURL}
              onChange={(e) => setGitURL(e.target.value)}
              className="h-9 w-full rounded-md border border-zinc-200 bg-transparent px-3 font-mono text-xs outline-none focus:border-zinc-800 dark:border-stone-800 dark:focus:border-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-md border border-zinc-200 px-3.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-stone-800 dark:text-zinc-300 dark:hover:bg-[#252522]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-zinc-800 px-4 text-xs font-medium text-white shadow-xs transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
            >
              <Plus className="h-3.5 w-3.5" />
              {creating ? "Creating..." : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
