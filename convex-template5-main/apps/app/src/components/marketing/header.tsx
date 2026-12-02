"use client";

import { ChevronDown, Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white shadow-sm">
            IP
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900">
            IndiaPay
          </span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
          <div className="group relative">
            <button
              type="button"
              className="flex items-center gap-1 py-2 transition-colors hover:text-slate-900"
            >
              Product <ChevronDown className="h-3.5 w-3.5" />
            </button>
            <div className="invisible absolute left-0 top-full w-56 rounded-xl border border-slate-200 bg-white p-2 opacity-0 shadow-lg transition-all group-hover:visible group-hover:opacity-100">
              <Link
                href="/platform"
                className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-600"
              >
                Platform Overview
              </Link>
              <Link
                href="/features"
                className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-600"
              >
                All Modules
              </Link>
              <Link
                href="/#showcase"
                className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-600"
              >
                Product Showcase
              </Link>
            </div>
          </div>

          <Link href="/solutions" className="transition-colors hover:text-slate-900">
            Solutions
          </Link>
          <Link href="/features" className="transition-colors hover:text-slate-900">
            Features
          </Link>
          <Link href="/pricing" className="transition-colors hover:text-slate-900">
            Pricing
          </Link>

          <div className="group relative">
            <button
              type="button"
              className="flex items-center gap-1 py-2 transition-colors hover:text-slate-900"
            >
              Resources <ChevronDown className="h-3.5 w-3.5" />
            </button>
            <div className="invisible absolute left-0 top-full w-48 rounded-xl border border-slate-200 bg-white p-2 opacity-0 shadow-lg transition-all group-hover:visible group-hover:opacity-100">
              <Link
                href="/about"
                className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-600"
              >
                About IndiaPay
              </Link>
              <Link
                href="/#faq"
                className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-600"
              >
                FAQ
              </Link>
              <Link
                href="/talk-to-us"
                className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-600"
              >
                Request Demo
              </Link>
            </div>
          </div>

          <Link href="/contact" className="transition-colors hover:text-slate-900">
            Contact
          </Link>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/en/login"
            className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Sign in
          </Link>
          <Link
            href="/en/login"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
          >
            Get started
          </Link>
        </div>

        <button
          type="button"
          aria-label="Toggle menu"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3 text-sm font-medium text-slate-700">
            <Link href="/platform" onClick={() => setMobileOpen(false)}>
              Product
            </Link>
            <Link href="/solutions" onClick={() => setMobileOpen(false)}>
              Solutions
            </Link>
            <Link href="/features" onClick={() => setMobileOpen(false)}>
              Features
            </Link>
            <Link href="/pricing" onClick={() => setMobileOpen(false)}>
              Pricing
            </Link>
            <Link href="/about" onClick={() => setMobileOpen(false)}>
              About
            </Link>
            <Link href="/contact" onClick={() => setMobileOpen(false)}>
              Contact
            </Link>
            <div className="mt-2 flex flex-col gap-2 border-t border-slate-100 pt-3">
              <Link
                href="/en/login"
                className="rounded-lg border border-slate-200 px-4 py-2 text-center font-medium text-slate-800"
              >
                Sign in
              </Link>
              <Link
                href="/en/login"
                className="rounded-lg bg-blue-600 px-4 py-2 text-center font-semibold text-white"
              >
                Get started
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
