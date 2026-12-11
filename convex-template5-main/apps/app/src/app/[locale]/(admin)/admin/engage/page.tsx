"use client";

import { EngageView } from "@/components/engage/engage-view";
import { ChevronRight, Home } from "lucide-react";
import Link from "next/link";
import { AdminTopbar } from "../admin-topbar";

export default function AdminEngagePage() {
  return (
    <div className="min-h-screen bg-[#f7f8fa]">
      <AdminTopbar />
      <div className="border-b border-slate-200 bg-white px-6 py-2.5">
        <div className="mx-auto flex max-w-[1280px] items-center gap-2 text-xs text-slate-500">
          <Link
            href="/admin"
            className="flex items-center gap-1 hover:text-slate-800"
          >
            <Home className="h-3.5 w-3.5" />
            <span>Home</span>
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="font-medium text-slate-800">Engage</span>
        </div>
      </div>
      <EngageView />
    </div>
  );
}
