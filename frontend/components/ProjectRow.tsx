"use client";

import Link from "next/link";
import {
  ArrowRight,
  Clock,
  ExternalLink,
  GitBranch,
  ScrollText,
} from "lucide-react";
import { Project } from "../types/project";
import { StatusBadge } from "./StatusBadge";

export function ProjectRow({ project }: { project: Project }) {
  const latestDeployment = project.deployments?.[0];
  const latestStatus = latestDeployment?.status;
  const timestamp = latestDeployment?.createdAt || project.createdAt;
  const siteUrl = `http://${project.subDomain}.localhost:8000`;

  return (
    <div className="flex flex-col justify-between gap-4 px-5 py-4 transition-colors hover:bg-zinc-50/70 dark:hover:bg-[#252522]/60 md:flex-row md:items-center">
      {/* Left: Name, Status, Git Repo & Live Link */}
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/dashboard/projects/${project.id}`}
            className="truncate text-sm font-semibold hover:underline"
          >
            {project.name}
          </Link>
          <StatusBadge status={latestStatus} />
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
          <a
            href={`${siteUrl}/index.html`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-mono text-zinc-700 hover:underline dark:text-zinc-300"
          >
            {project.subDomain}.localhost:8000
            <ExternalLink className="h-3 w-3" />
          </a>

          <span className="inline-flex max-w-xs items-center gap-1.5 truncate font-mono">
            <GitBranch className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{project.gitUrl}</span>
          </span>
        </div>
      </div>

      {/* Right: Date/Time + See Logs & Open Project */}
      <div className="flex flex-wrap items-center gap-4 shrink-0">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-500">
          <Clock className="h-3.5 w-3.5" />
          {new Date(timestamp).toLocaleString()}
        </span>

        <div className="flex items-center gap-2">
          <Link
            href={`/dashboard/projects/${project.id}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-zinc-200 px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-stone-800 dark:text-zinc-300 dark:hover:bg-[#252522]"
          >
            <ScrollText className="h-3.5 w-3.5" />
            See Logs
          </Link>
          <Link
            href={`/dashboard/projects/${project.id}`}
            className="inline-flex h-8 items-center gap-1 rounded-md bg-zinc-800 px-3 text-xs font-medium text-white shadow-xs transition-colors hover:bg-zinc-700 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
          >
            Open
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
