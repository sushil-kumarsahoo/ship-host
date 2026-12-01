"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  GitBranch,
  Globe,
  LogOut,
  Play,
  Terminal,
  Triangle,
} from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { ThemeToggle } from "../components/ThemeToggle";

const PRESETS = [
  {
    id: "react-vite",
    label: "Vite + React",
    repo: "github.com/acme/react-dashboard",
    slug: "react-dashboard",
    logs: [
      "Cloning into '/home/app/output'...",
      "added 146 packages, and audited 147 packages in 3s",
      "> vite build",
      "✓ 20 modules transformed.",
      "dist/index.html   0.45 kB │ gzip: 0.29 kB",
      "dist/assets/index-CwOdOtxP.js   221.92 kB │ gzip: 69.16 kB",
      "✓ built in 162ms",
      "uploading index.html → __outputs/react-dashboard/index.html",
      "uploading assets/index-CwOdOtxP.js",
      "Done.",
    ],
  },
  {
    id: "landing",
    label: "SaaS Landing",
    repo: "github.com/acme/marketing-site",
    slug: "acme-landing",
    logs: [
      "Cloning into '/home/app/output'...",
      "added 98 packages in 2s",
      "> npm run build",
      "✓ compiled 14 static pages",
      "uploading index.html → __outputs/acme-landing/index.html",
      "uploading assets/styles.css",
      "Done.",
    ],
  },
  {
    id: "docs",
    label: "Docs Portal",
    repo: "github.com/acme/docs-portal",
    slug: "acme-docs",
    logs: [
      "Cloning into '/home/app/output'...",
      "added 112 packages in 2s",
      "> vite build",
      "✓ 48 markdown pages indexed",
      "uploading index.html → __outputs/acme-docs/index.html",
      "Done.",
    ],
  },
];

export default function HomePage() {
  const { user, isLoading, logout } = useAuthStore();
  const [selected, setSelected] = useState(PRESETS[0]);
  const [visibleLines, setVisibleLines] = useState<number>(
    PRESETS[0].logs.length,
  );
  const [isSimulating, setIsSimulating] = useState(false);

  const runPreview = (preset = selected) => {
    setSelected(preset);
    setVisibleLines(1);
    setIsSimulating(true);

    let step = 1;
    const timer = setInterval(() => {
      step += 1;
      setVisibleLines(step);
      if (step >= preset.logs.length) {
        clearInterval(timer);
        setIsSimulating(false);
      }
    }, 180);
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-white text-zinc-950 dark:bg-black dark:text-zinc-50">
      {/* Subtle monochrome hairline grid */}
      <div className="bg-hairline-grid pointer-events-none fixed inset-0" />

      {/* Top Navigation */}
      <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/80 backdrop-blur-md dark:border-zinc-800 dark:bg-black/80">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Triangle className="h-4 w-4 fill-current" />
            <span className="text-sm font-semibold tracking-tight">
              ShipHost
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {isLoading ? (
              <div className="h-8 w-24 animate-pulse rounded-md bg-zinc-200 dark:bg-zinc-900" />
            ) : user ? (
              <div className="flex items-center gap-3">
                <Link
                  href="/dashboard"
                  className="inline-flex h-8 items-center rounded-md bg-zinc-950 px-3 text-xs font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                >
                  Dashboard
                </Link>
                <span className="hidden font-mono text-xs text-zinc-600 dark:text-zinc-400 sm:inline">
                  {user.email}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-zinc-200 px-3 text-xs font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="inline-flex h-8 items-center rounded-md border border-zinc-200 px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
                >
                  Log in
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-8 items-center rounded-md bg-zinc-950 px-3 text-xs font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Hero + Interactive Demo */}
      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-6 pt-16 pb-24">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="mx-auto max-w-3xl text-center"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Isolated Docker builds on AWS ECS &amp; S3
          </div>

          <h1 className="text-4xl font-semibold tracking-tighter sm:text-6xl">
            Build and deploy the web.
            <br />
            <span className="text-zinc-500 dark:text-zinc-400">
              Zero configuration.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-base">
            Push any Git repository. We spin up an ephemeral container, stream
            live build logs over WebSockets, and serve your site on an instant
            subdomain.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {user ? (
              <div className="flex flex-wrap items-center justify-center gap-3">
                <div className="inline-flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-4 py-2 text-xs font-medium dark:border-zinc-800 dark:bg-zinc-950">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Signed in as <span className="font-mono">{user.email}</span>
                </div>
                <Link
                  href="/dashboard"
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-zinc-950 px-5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                >
                  Go to Dashboard
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-zinc-950 px-5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                >
                  Start Deploying
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <a
                  href="#demo"
                  className="inline-flex h-10 items-center gap-2 rounded-md border border-zinc-200 bg-white px-5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:bg-black dark:text-zinc-300 dark:hover:bg-zinc-950"
                >
                  Interactive Preview
                </a>
              </>
            )}
          </div>
        </motion.div>

        {/* Interactive Demo Preview Window */}
        <motion.section
          id="demo"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08, ease: "easeOut" }}
          className="mx-auto mt-14 max-w-4xl overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-[#050505]"
        >
          {/* Window Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              {PRESETS.map((preset) => {
                const active = preset.id === selected.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => runPreview(preset)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? "bg-zinc-950 text-white dark:bg-white dark:text-black"
                        : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => runPreview(selected)}
              disabled={isSimulating}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              <Play className="h-3 w-3" />
              {isSimulating ? "Building..." : "Replay Build"}
            </button>
          </div>

          {/* Repo + Subdomain Status */}
          <div className="grid divide-y divide-zinc-200 border-b border-zinc-200 text-xs dark:divide-zinc-800 dark:border-zinc-800 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <div className="flex items-center gap-2 px-4 py-2.5 text-zinc-600 dark:text-zinc-400">
              <GitBranch className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate font-mono">{selected.repo}</span>
            </div>
            <div className="flex items-center justify-between px-4 py-2.5">
              <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                <Globe className="h-3.5 w-3.5 shrink-0" />
                <span className="font-mono">
                  https://{selected.slug}.localhost:8000
                </span>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                <Check className="h-3 w-3" />
                {isSimulating ? "BUILDING" : "READY"}
              </span>
            </div>
          </div>

          {/* Terminal Output */}
          <div className="bg-zinc-950 p-5 font-mono text-xs leading-6 text-zinc-300">
            {selected.logs.slice(0, visibleLines).map((line, i) => (
              <div key={`${selected.id}-${i}`} className="flex gap-3">
                <span className="select-none text-zinc-600">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span
                  className={
                    line.startsWith("✓") || line === "Done."
                      ? "text-emerald-400"
                      : line.startsWith("uploading")
                        ? "text-zinc-400"
                        : "text-zinc-200"
                  }
                >
                  {line}
                </span>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Minimal 3-Column Feature Grid */}
        <section className="mx-auto mt-16 grid max-w-4xl divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-black sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-6">
            <GitBranch className="mb-3 h-4 w-4 text-zinc-500" />
            <h2 className="text-sm font-medium">Git-to-Container</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              Every push spins up an isolated Node.js 24 container on AWS ECS.
            </p>
          </div>
          <div className="p-6">
            <Terminal className="mb-3 h-4 w-4 text-zinc-500" />
            <h2 className="text-sm font-medium">Real-time Logs</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              Watch every install and build line stream live via Redis &amp;
              Socket.IO.
            </p>
          </div>
          <div className="p-6">
            <Globe className="mb-3 h-4 w-4 text-zinc-500" />
            <h2 className="text-sm font-medium">S3 Edge Proxy</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              Static assets are uploaded to S3 and routed instantly by
              subdomain.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
