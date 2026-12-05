"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Home, LayoutDashboard, LogOut } from "lucide-react";
import { useAuthStore } from "../store/authStore";

export function UserMenu() {
  const { user, logout } = useAuthStore();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close the dropdown when the user clicks anywhere outside the menu
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!user) return null;

  // First letter of user's email for the round DP avatar
  const initial = user.email.charAt(0).toUpperCase();

  return (
    <div ref={menuRef} className="relative">
      {/* Round DP trigger button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Account menu"
        className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700/20 bg-zinc-800 text-xs font-semibold text-white transition-opacity hover:opacity-85 dark:border-stone-700 dark:bg-stone-100 dark:text-stone-900"
      >
        {initial}
      </button>

      {/* Dropdown dialog */}
      {open && (
        <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-zinc-200 bg-[#faf9f6] shadow-lg dark:border-stone-800 dark:bg-[#1c1c1a]">
          {/* User info header */}
          <div className="border-b border-zinc-200 px-3.5 py-2.5 dark:border-stone-800">
            <p className="truncate font-mono text-xs font-medium text-zinc-900 dark:text-stone-100">
              {user.email}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              {user.hasGithubConnected ? "GitHub connected" : "Google account"}
            </p>
          </div>

          {/* Navigation links */}
          <div className="p-1.5">
            <Link
              href="/dashboard"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-[#252522]"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Dashboard
            </Link>
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-[#252522]"
            >
              <Home className="h-3.5 w-3.5" />
              Home
            </Link>
          </div>

          {/* Logout action */}
          <div className="border-t border-zinc-200 p-1.5 dark:border-stone-800">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                logout();
              }}
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}