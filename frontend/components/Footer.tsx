import Link from "next/link";
import { BrandMark } from "./BrandMark";

export function Footer() {
  return (
    // Hairline top border separates footer cleanly from main page content
    <footer className="relative z-10 border-t border-zinc-200 bg-[#f2f1ed]/85 backdrop-blur-md dark:border-stone-800 dark:bg-[#171715]/85">
      <div className="mx-auto max-w-6xl px-6 py-10">
        {/* Top row: Brand + Quick Navigation Links */}
        <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-start">
          {/* Brand & short platform description */}
          <div className="space-y-2">
            <Link href="/" className="inline-flex items-center">
              <BrandMark size="sm" />
            </Link>
            <p className="max-w-xs text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              Deploy static web apps from Git with isolated AWS ECS builds,
              live Redis logs, and S3 subdomain routing.
            </p>
            {/* Operational status indicator */}
            <div className="inline-flex items-center gap-2 pt-1 text-[11px] text-zinc-500">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              All systems operational
            </div>
          </div>

          {/* Essential navigation columns */}
          <div className="grid grid-cols-2 gap-10 text-xs sm:grid-cols-3">
            <div className="space-y-2.5">
              <p className="font-medium text-zinc-900 dark:text-stone-100">
                Product
              </p>
              <ul className="space-y-2 text-zinc-600 dark:text-zinc-400">
                <li>
                  <Link href="/" className="hover:text-zinc-900 dark:hover:text-white">
                    Home
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="hover:text-zinc-900 dark:hover:text-white">
                    Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/#demo" className="hover:text-zinc-900 dark:hover:text-white">
                    Preview
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="font-medium text-zinc-900 dark:text-stone-100">
                Account
              </p>
              <ul className="space-y-2 text-zinc-600 dark:text-zinc-400">
                <li>
                  <Link href="/login" className="hover:text-zinc-900 dark:hover:text-white">
                    Log in
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-zinc-900 dark:hover:text-white">
                    Sign up
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="font-medium text-zinc-900 dark:text-stone-100">
                Stack
              </p>
              <ul className="space-y-2 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                <li>Next.js 16</li>
                <li>AWS ECS &amp; S3</li>
                <li>Redis + Prisma</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom row: Copyright & tagline */}
        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-zinc-200 pt-6 text-[11px] text-zinc-500 dark:border-stone-800 sm:flex-row sm:items-center">
          <p>© 2026 ShipHost. Built for learning cloud deployments.</p>
        </div>
      </div>
    </footer>
  );
}