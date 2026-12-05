"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Search } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { Navbar } from "@/components/Navbar";
import { ProjectRow } from "@/components/ProjectRow";
import { NewProjectModal } from "@/components/NewProjectModal";
import { Project } from "@/types/project";

export default function DashboardPage() {
  const { user, isLoading } = useAuthStore();
  const router = useRouter();

  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ projects: Project[] }>("/projects")
      .then((res) => setProjects(res.projects))
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load projects")
      );
  }, [user]);

  const handleCreateProject = async ({
    name,
    gitURL,
  }: {
    name: string;
    gitURL: string;
  }) => {
    setError(null);
    try {
      const res = await apiFetch<{ data: { project: Project } }>("/project", {
        method: "POST",
        body: JSON.stringify({ name, gitURL }),
      });
      setIsModalOpen(false);
      router.push(`/dashboard/projects/${res.data.project.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create project");
      throw err;
    }
  };

  const filteredProjects = projects.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.subDomain.toLowerCase().includes(search.toLowerCase()) ||
      p.gitUrl.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f5f2] text-xs text-zinc-500 dark:bg-[#141413]">
        Loading workspace...
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#f6f5f2] text-zinc-900 dark:bg-[#141413] dark:text-stone-100">
      <Navbar />

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 space-y-6 px-6 py-8">
        <div className="space-y-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to home
          </Link>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                Projects ({projects.length})
              </h1>
              <p className="text-xs text-zinc-500">
                All your repositories, deployment statuses, live URLs, and logs.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative flex-1 sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Search projects..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-9 w-full rounded-md border border-zinc-200 bg-transparent pr-3 pl-8 text-xs outline-none focus:border-zinc-800 dark:border-stone-800 dark:focus:border-white"
                />
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-zinc-800 px-3.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-zinc-700 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
              >
                <Plus className="h-3.5 w-3.5" />
                New Project
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {/* Row-by-row Projects List */}
        {filteredProjects.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 p-12 text-center dark:border-stone-800">
            <p className="text-sm font-medium">
              {projects.length === 0
                ? "No projects yet"
                : "No matching projects found"}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {projects.length === 0
                ? "Click + New Project to import a GitHub repository."
                : "Try a different search term."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-[#faf9f6] dark:divide-stone-800 dark:border-stone-800 dark:bg-[#1c1c1a]">
            {filteredProjects.map((project) => (
              <ProjectRow key={project.id} project={project} />
            ))}
          </div>
        )}
      </main>

      <NewProjectModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreate={handleCreateProject}
      />
    </div>
  );
}
