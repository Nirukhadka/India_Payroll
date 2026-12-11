"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { useState } from "react";

export default function ProofOfInvestmentPage() {
  const { current: workspaceId } = useWorkspace();
  // Indian financial year runs April–March
  const now = new Date();
  const fyStart =
    now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  const [financialYear, setFinancialYear] = useState(
    `${fyStart}-${fyStart + 1}`,
  );
  const [isNoticeVisible, setIsNoticeVisible] = useState(true);

  return (
    <div className="flex h-full w-full flex-col">
      {/* Main Content Area */}
      <div className="flex w-full flex-1 flex-col space-y-3 px-4 py-3">
        {/* Top Control: Financial Year Selector */}
        <div className="flex justify-end">
          <select
            value={financialYear}
            onChange={(e) => setFinancialYear(e.target.value)}
            className="rounded border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-2xs focus:outline-none focus:ring-1 focus:ring-[#0091FF] dark:border-border dark:bg-card dark:text-gray-200"
          >
            {[0, 1].map((back) => {
              const y = fyStart - back;
              return (
                <option key={y} value={`${y}-${y + 1}`}>
                  {`${y}-${y + 1}`}
                </option>
              );
            })}
          </select>
        </div>

        {/* POI Status Notice (greytHR info strip with Hide) */}
        {isNoticeVisible && (
          <div className="flex items-start justify-between gap-4 rounded-sm border-l-[3px] border-[#3B5BDB] bg-white px-4 py-2.5 dark:bg-card">
            <div>
              <p className="text-xs font-medium text-[#3B5BDB]">
                POI Status {financialYear} : NOT YET RELEASED
              </p>
              <p className="mt-1 text-[11px] text-gray-500">
                Proof of Investment is an yearly process, where you have to
                provide necessary document as a proof for your investments.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsNoticeVisible(false)}
              className="text-xs font-medium text-[#3B5BDB] hover:underline"
            >
              Hide
            </button>
          </div>
        )}

        {/* Large Bordered Content Box */}
        <div className="flex min-h-[440px] flex-col items-center justify-center rounded-lg border border-gray-200 bg-white p-8 shadow-2xs md:p-12 dark:border-border dark:bg-card">
          <div className="flex flex-col items-center justify-center text-center">
            {/* greytHR POI Unreleased Illustration */}
            <svg
              width="240"
              height="160"
              viewBox="0 0 240 160"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="select-none mb-4"
              aria-hidden="true"
            >
              <g transform="translate(75, 20)">
                {/* Document with folded corner and lock badge */}
                <path
                  d="M10 0H60L85 25V85C85 88 83 90 80 90H10C7 90 5 88 5 85V5C5 2 7 0 10 0Z"
                  fill="#FFFFFF"
                  stroke="#CBD5E1"
                  strokeWidth="2.5"
                />
                <path
                  d="M60 0V25H85"
                  fill="#F8FAFC"
                  stroke="#CBD5E1"
                  strokeWidth="2.5"
                />
                <line
                  x1="20"
                  y1="35"
                  x2="65"
                  y2="35"
                  stroke="#E2E8F0"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <line
                  x1="20"
                  y1="48"
                  x2="70"
                  y2="48"
                  stroke="#E2E8F0"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <line
                  x1="20"
                  y1="61"
                  x2="50"
                  y2="61"
                  stroke="#E2E8F0"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                {/* Shield / Lock indicator */}
                <circle
                  cx="70"
                  cy="70"
                  r="16"
                  fill="#F8FAFC"
                  stroke="#94A3B8"
                  strokeWidth="2"
                />
                <rect
                  x="64"
                  y="66"
                  width="12"
                  height="10"
                  rx="1.5"
                  fill="#94A3B8"
                />
                <path
                  d="M67 66V62C67 60.3 68.3 59 70 59C71.7 59 73 60.3 73 62V66"
                  stroke="#94A3B8"
                  strokeWidth="1.5"
                />
              </g>
              <circle cx="50" cy="85" r="5" fill="#E2E8F0" />
              <circle cx="190" cy="45" r="4" fill="#E2E8F0" />
              <line
                x1="185"
                y1="95"
                x2="195"
                y2="95"
                stroke="#CBD5E1"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <line
                x1="190"
                y1="90"
                x2="190"
                y2="100"
                stroke="#CBD5E1"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>

            {/* Exact greytHR wording */}
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              POI window is not yet released
            </h3>
            <p className="mt-1 max-w-sm text-xs text-gray-400 dark:text-gray-500">
              The investment proof declaration window has not been opened by HR.
              Please check back when notified.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
