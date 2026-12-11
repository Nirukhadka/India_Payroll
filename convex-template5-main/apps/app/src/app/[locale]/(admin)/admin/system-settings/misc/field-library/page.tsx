"use client";

import { Library } from "lucide-react";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { card } from "../../_parity/ui";

export default function FieldLibraryPage() {
  return (
    <div className="space-y-4 text-[13px] text-[#394657]">
      <div className="flex items-center gap-1 text-xs text-slate-500">
        <Link href="/admin" className="hover:text-[#3B5BDB]">
          Home
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span>System Settings</span>
        <ChevronRight className="h-3 w-3" />
        <span className="font-semibold text-slate-800">Fields Library</span>
      </div>
      <div
        className={`${card} flex items-center gap-3 bg-gradient-to-r from-white to-[#FFF4E5] p-4`}
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF1DC]">
          <Library className="h-4 w-4 text-[#B7791F]" />
        </span>
        <div>
          <p className="text-sm font-semibold text-[#1F2D3D]">Fields Library</p>
          <p className="text-xs text-[#6B7A90]">
            Centralized platform to create, manage, and store all fields, making
            them easily accessible across all policies for seamless tracking and
            usage.
          </p>
        </div>
      </div>
      <div className="flex min-h-[480px] gap-4">
        <div className={`${card} w-56 shrink-0`} />
        <div
          className={`${card} flex flex-1 items-center justify-center text-xs text-[#6B7A90]`}
        >
          Select a module from the left to view fields.
        </div>
      </div>
    </div>
  );
}
