"use client";
import { ThemeToggle } from "@/components/ThemeToggle";
import { apiFetch } from "@/lib/api";
import { createLogSocket } from "@/lib/socket";
import { useAuthStore } from "@/store/authStore";
import {
  ExternalLink,
  GitBranch,
  LogOut,
  Plus,
  Rocket,
  Terminal,
  Triangle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState, SubmitEvent } from "react";

interface Deployment {
  id: string;
  status: string;
  createdAt: string;
}

interface Project {
  id: string;
  name: string;
  gitUrl: string;
  subDomain: string;
  createdAt: string;
  deployments?: Deployment[];
}

export default function DashboardPage() {
  const { user, isLoading, logout } = useAuthStore();
  const router = useRouter();

  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState("");
  const [gitURL, setGitURL] = useState("");
  const [creating, setCreating] = useState(false);
  const [deployingId, setDeployingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);

  // protect route & load saved projects
  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [user, isLoading, router]);

  const loadProjects = async () => {
    try {
      const res = await apiFetch<{ projects: Project[] }>("/projects");
      setProjects(res.projects);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Failed to load projects",
      );
    }
  };

  useEffect(() => {
    if (user) {
      loadProjects();
    }
  }, [user]);

  // connect Socket.IO whenever a deployment starts
  useEffect(() => {
    if (!activeSlug) return;
    const socket = createLogSocket();
    socket.connect();

    socket.on("connect", () => {
      socket.emit("subscribe", `logs:${activeSlug}`);
    });

    socket.on("message", (raw: string) => {
      try {
        const parsed = JSON.parse(raw);
        setLogs((prev) => [...prev, parsed.log ?? raw]);
      } catch {
        setLogs((prev) => [...prev, raw]);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [activeSlug]);

  // create project handler
  const handleCreateProject = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      await apiFetch("/project", {
        method: "POST",
        body: JSON.stringify({ name, gitURL }),
      });
      setName("");
      setGitURL("");
      await loadProjects();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Failed to create project",
      );
    } finally {
      setCreating(false);
    }
  };

  // Trigger ECS deployment & open live log stream
  const handleDeploy = async (projectId: string) => {
    setError(null);
    setDeployingId(projectId);
    setLogs([]);
    try {
      const res = await apiFetch<{
        data: { projectSlug: string; url: string };
      }>("/deploy", {
        method: "POST",
        body: JSON.stringify({ projectId }),
      });
      setActiveSlug(res.data.projectSlug);
      setPreviewUrl(res.data.url);
      await loadProjects();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "failed to start deploy",
      );
    } finally {
      setDeployingId(null);
    }
  };

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-xs text-zinc-500 dark:bg-black">
        Loading workspace...
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-white text-zinc-950 dark:bg-black dark:text-zinc-50">
      <div className="bg-hairline-grid pointer-events-none fixed inset-0" />

      {/* Topbar */}
      <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/80 backdrop-blur-md dark:border-zinc-800 dark:bg-black/80">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Triangle className="h-4 w-4 fill-current" />
            <span className="text-sm font-semibold tracking-tight">
              ShipHost
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-xs text-zinc-600 dark:text-zinc-400 sm:inline">
              {user.email}
            </span>
            <ThemeToggle />
            <button
              type="button"
              onClick={logout}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-zinc-200 px-3 text-xs font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl space-y-8 px-6 py-10">
        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {/* New Project Form */}
        <section className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-[#050505]">
          <h1 className="text-base font-semibold tracking-tight">
            New Project
          </h1>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            Import a public Git repository to build and deploy on ECS.
          </p>

          <form
            onSubmit={handleCreateProject}
            className="mt-4 grid gap-3 sm:grid-cols-[1fr_2fr_auto]"
          >
            <input
              type="text"
              required
              placeholder="Project name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9 rounded-md border border-zinc-200 bg-transparent px-3 text-xs outline-none focus:border-zinc-950 dark:border-zinc-800 dark:focus:border-white"
            />
            <input
              type="url"
              required
              placeholder="https://github.com/user/repo.git"
              value={gitURL}
              onChange={(e) => setGitURL(e.target.value)}
              className="h-9 rounded-md border border-zinc-200 bg-transparent px-3 font-mono text-xs outline-none focus:border-zinc-950 dark:border-zinc-800 dark:focus:border-white"
            />
            <button
              type="submit"
              disabled={creating}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-zinc-950 px-4 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
            >
              <Plus className="h-3.5 w-3.5" />
              {creating ? "Creating..." : "Create"}
            </button>
          </form>
        </section>

        {/* Live Logs Terminal */}
        {activeSlug && (
          <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#050505]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
              <div className="flex items-center gap-2 text-xs font-medium">
                <Terminal className="h-3.5 w-3.5" />
                <span>Build Logs — {activeSlug}</span>
              </div>
              {previewUrl && (
                <a
                  href={`${previewUrl}/index.html`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-xs text-emerald-600 hover:underline dark:text-emerald-400"
                >
                  {previewUrl}
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            <div className="max-h-72 overflow-y-auto bg-zinc-950 p-4 font-mono text-xs leading-6 text-zinc-300">
              {logs.length === 0 ? (
                <span className="text-zinc-500">Waiting for logs...</span>
              ) : (
                logs.map((line, idx) => (
                  <div key={idx} className="whitespace-pre-wrap">
                    {line}
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {/* Projects List */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold tracking-tight">
            Your Projects ({projects.length})
          </h2>

          {projects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-200 p-8 text-center text-xs text-zinc-500 dark:border-zinc-800">
              No projects yet. Create one above to trigger your first build.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((p) => {
                const latestStatus = p.deployments?.[0]?.status;
                const siteUrl = `http://${p.subDomain}.localhost:8000`;

                return (
                  <div
                    key={p.id}
                    className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#050505]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate text-sm font-semibold">
                          {p.name}
                        </h3>
                        {latestStatus && (
                          <span className="rounded border border-zinc-200 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                            {latestStatus}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex items-center gap-1.5 text-xs text-zinc-500">
                        <GitBranch className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate font-mono">{p.gitUrl}</span>
                      </div>

                      <a
                        href={`${siteUrl}/index.html`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1 font-mono text-xs text-zinc-600 hover:underline dark:text-zinc-400"
                      >
                        {p.subDomain}.localhost:8000
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeploy(p.id)}
                      disabled={deployingId === p.id}
                      className="mt-4 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-zinc-200 text-xs font-medium transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
                    >
                      <Rocket className="h-3.5 w-3.5" />
                      {deployingId === p.id ? "Starting..." : "Deploy"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
