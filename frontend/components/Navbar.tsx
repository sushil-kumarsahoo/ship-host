"use client";

import Link from "next/link";
import { useAuthStore } from "../store/authStore";
import { BrandMark } from "./BrandMark";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "./UserMenu";

// Shared top navigation bar used across Landing (/) and Dashboard (/dashboard)
export function Navbar() {
  const { user, isLoading } = useAuthStore();

  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200 bg-[#f2f1ed]/85 backdrop-blur-md dark:border-stone-800 dark:bg-[#171715]/85">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
        {/* Brand logo linking back to home */}
        <Link href="/" className="inline-flex items-center">
          <BrandMark />
        </Link>

        {/* Right side: Theme toggle + UserMenu (logged in) or Log in / Sign up */}
        <div className="flex items-center gap-3">
          <ThemeToggle />
          {isLoading ? (
            <div className="h-8 w-24 animate-pulse rounded-md bg-zinc-200 dark:bg-[#252522]" />
          ) : user ? (
            <UserMenu />
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="inline-flex h-8 items-center rounded-md border border-zinc-200 px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-stone-800 dark:text-zinc-300 dark:hover:bg-[#252522]"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="inline-flex h-8 items-center rounded-md bg-zinc-800 px-3 text-xs font-medium text-white shadow-xs transition-colors hover:bg-zinc-700 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
