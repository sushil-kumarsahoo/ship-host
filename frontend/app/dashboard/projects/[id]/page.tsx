"use client";

import { Suspense, use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  ExternalLink,
  GitBranch,
  Terminal,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { createLogSocket } from "@/lib/socket";
import { useAuthStore } from "@/store/authStore";
import { Navbar } from "@/components/Navbar";
import { DeployLogo } from "@/components/DeployLogo";
import { StatusBadge } from "@/components/StatusBadge";
import { BuildTerminal } from "@/components/BuildTerminal";
import { Deployment, Project } from "@/types/project";

interface ProjectWithDeployments extends Project {
  deployments: Deployment[];
}

function ProjectDetailLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f6f5f2] text-xs text-zinc-500 dark:bg-[#141413]">
      Loading project...
    </div>
  );
}

function ProjectDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user, isLoading } = useAuthStore();
  const router = useRouter();

  const [project, setProject] = useState<ProjectWithDeployments | null>(null);
  const [selectedDeploymentId, setSelectedDeploymentId] = useState<
    string | null
  >(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [isBuilding, setIsBuilding] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logQueueRef = useRef<string[]>([]);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [user, isLoading, router]);

  const loadProject = async () => {
    try {
      const res = await apiFetch<{ project: ProjectWithDeployments }>(
        `/projects/${id}`
      );
      setProject(res.project);
      return res.project;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load project");
      return null;
    }
  };

  const loadDeploymentLogs = async (deploymentId: string) => {
    try {
      const res = await apiFetch<{ logs: { log: string }[] }>(
        `/deployments/${deploymentId}/logs`
      );
      const lines = res.logs
        .flatMap((entry) => entry.log.split(/\r?\n/))
        .map((l) => l.trimEnd())
        .filter((l) => l.length > 0);
      setLogs(lines.length > 0 ? lines : ["No saved logs for this deployment."]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load logs");
    }
  };

  useEffect(() => {
    if (!user) return;
    loadProject().then((proj) => {
      const latest = proj?.deployments?.[0];
      if (latest) {
        setSelectedDeploymentId(latest.id);
        if (latest.status === "QUEUED" || latest.status === "IN_PROGRESS") {
          setIsBuilding(true);
        } else {
          loadDeploymentLogs(latest.id);
        }
      }
    });
  }, [user, id]);

  // Stream live Socket.IO logs when a build is active
  useEffect(() => {
    if (!project?.subDomain || !isBuilding) return;
    logQueueRef.current = [];
    const socket = createLogSocket();
    socket.connect();

    socket.on("connect", () => {
      socket.emit("subscribe", `logs:${project.subDomain}`);
    });

    socket.on("message", (raw: string) => {
      let text = raw;
      try {
        const parsed = JSON.parse(raw);
        text = parsed.log ?? raw;
      } catch {
        text = raw;
      }

      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trimEnd())
        .filter((l) => l.length > 0);
      logQueueRef.current.push(...lines);
    });

    const timer = setInterval(() => {
      const nextLine = logQueueRef.current.shift();
      if (!nextLine) return;

      setLogs((prev) => [...prev, nextLine]);

      if (nextLine === "Done" || nextLine.startsWith("Build failed")) {
        setIsBuilding(false);
        loadProject();
      }
    }, 85);

    return () => {
      clearInterval(timer);
      logQueueRef.current = [];
      socket.disconnect();
    };
  }, [project?.subDomain, isBuilding]);

  const handleDeploy = async () => {
    if (!project) return;
    setError(null);
    setDeploying(true);
    logQueueRef.current = [];
    setLogs([]);
    setIsBuilding(true);

    try {
      const res = await apiFetch<{
        data: { deploymentId: string };
      }>("/deploy", {
        method: "POST",
        body: JSON.stringify({ projectId: project.id }),
      });
      setSelectedDeploymentId(res.data.deploymentId);
      await loadProject();
    } catch (err) {
      setIsBuilding(false);
      setError(err instanceof Error ? err.message : "Failed to start deploy");
    } finally {
      setDeploying(false);
    }
  };

  if (isLoading || !user) {
    return <ProjectDetailLoading />;
  }

  const siteUrl = project ? `http://${project.subDomain}.localhost:8000` : null;
  const latestStatus = project?.deployments?.[0]?.status;

  return (
    <div className="relative flex min-h-screen flex-col bg-[#f6f5f2] text-zinc-900 dark:bg-[#141413] dark:text-stone-100">
      <Navbar />

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 space-y-6 px-6 py-8">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Projects
          </Link>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {!project ? (
          <div className="rounded-xl border border-zinc-200 p-10 text-center text-xs text-zinc-500 dark:border-stone-800">
            Loading project details...
          </div>
        ) : (
          <>
            {/* Project Header */}
            <section className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-200 bg-[#faf9f6] p-6 dark:border-stone-800 dark:bg-[#1c1c1a] sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5">
                  <h1 className="text-xl font-semibold tracking-tight">
                    {project.name}
                  </h1>
                  <StatusBadge status={latestStatus} />
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-500">
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <GitBranch className="h-3.5 w-3.5" />
                    {project.gitUrl}
                  </span>
                  {siteUrl && (
                    <a
                      href={`${siteUrl}/index.html`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-emerald-600 hover:underline dark:text-emerald-400"
                    >
                      {project.subDomain}.localhost:8000
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {siteUrl && latestStatus === "READY" && (
                  <a
                    href={`${siteUrl}/index.html`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-zinc-200 px-3.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-stone-800 dark:text-zinc-300 dark:hover:bg-[#252522]"
                  >
                    Visit Site
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleDeploy}
                  disabled={deploying || isBuilding}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-zinc-800 px-4 text-xs font-medium text-white shadow-xs transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
                >
                  <DeployLogo className="h-4 w-4" />
                  {deploying
                    ? "Starting..."
                    : isBuilding
                      ? "Deploying..."
                      : "Deploy"}
                </button>
              </div>
            </section>

            {/* Left = Deployments, Right = Shared BuildTerminal */}
            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              <section className="space-y-3 lg:col-span-4">
                <h2 className="text-sm font-semibold tracking-tight">
                  Deployments ({project.deployments.length})
                </h2>

                {project.deployments.length === 0 ? (
                  <div className="rounded-xl border border-zinc-200 p-6 text-center text-xs text-zinc-500 dark:border-stone-800">
                    No deployments yet. Click <strong>Deploy</strong> to launch
                    your first build.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {project.deployments.map((dep) => {
                      const active = selectedDeploymentId === dep.id;
                      return (
                        <button
                          key={dep.id}
                          type="button"
                          onClick={() => {
                            setSelectedDeploymentId(dep.id);
                            if (
                              dep.status === "QUEUED" ||
                              dep.status === "IN_PROGRESS"
                            ) {
                              setLogs([]);
                              setIsBuilding(true);
                            } else {
                              setIsBuilding(false);
                              loadDeploymentLogs(dep.id);
                            }
                          }}
                          className={`flex w-full items-center justify-between rounded-xl border p-4 text-left transition-colors ${
                            active
                              ? "border-zinc-800 bg-[#efeee9] dark:border-stone-500 dark:bg-[#252522]"
                              : "border-zinc-200 bg-[#faf9f6] hover:border-zinc-400 dark:border-stone-800 dark:bg-[#1c1c1a] dark:hover:border-stone-700"
                          }`}
                        >
                          <div className="space-y-1">
                            <p className="font-mono text-xs font-medium">
                              {dep.id.slice(0, 8)}
                            </p>
                            <p className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                              <Clock className="h-3 w-3" />
                              {new Date(dep.createdAt).toLocaleString()}
                            </p>
                          </div>
                          <StatusBadge status={dep.status} />
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="space-y-3 lg:sticky lg:top-20 lg:col-span-8">
                <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
                  <Terminal className="h-4 w-4" />
                  Build Logs
                </h2>

                <BuildTerminal
                  subDomain={project.subDomain}
                  logs={logs}
                  isBuilding={isBuilding}
                  hasSelection={Boolean(selectedDeploymentId)}
                />
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ProjectDetailLoading />}>
      <ProjectDetailContent params={params} />
    </Suspense>
  );
}
