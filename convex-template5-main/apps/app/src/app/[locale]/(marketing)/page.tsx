"use client";

import {
  ArrowRight,
  CalendarCheck,
  Check,
  ChevronDown,
  Clock,
  FileText,
  Landmark,
  Lock,
  PieChart,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const MODULES = [
  {
    icon: Wallet,
    title: "Payroll Management",
    desc: "Configure salary structures, run monthly payroll cycles, and generate payslips.",
    href: "/features",
  },
  {
    icon: Users,
    title: "Employee Management",
    desc: "Centralized directory, onboarding, designations, departments, and separation.",
    href: "/features",
  },
  {
    icon: Clock,
    title: "Attendance Management",
    desc: "Daily attendance views, shift schedules, regularization, and exception tracking.",
    href: "/features",
  },
  {
    icon: CalendarCheck,
    title: "Leave Management",
    desc: "Leave balances, holiday calendars, team leave approvals, and cancellations.",
    href: "/features",
  },
  {
    icon: UserCheck,
    title: "Employee Self-Service",
    desc: "Dedicated ESS portal for payslips, leave requests, reimbursements, and profile.",
    href: "/platform",
  },
  {
    icon: Landmark,
    title: "Statutory Payroll Management",
    desc: "EPF, ESI, Professional Tax, and TDS workflows integrated into payroll runs.",
    href: "/features",
  },
  {
    icon: PieChart,
    title: "Reports and Analytics",
    desc: "Exportable payroll registers, statutory reports, and workforce analytics.",
    href: "/features",
  },
  {
    icon: FileText,
    title: "Document Management",
    desc: "Workspace policies, employee document uploads, and e-signature audit trails.",
    href: "/platform",
  },
];

const SHOWCASE_TABS = [
  {
    id: "payroll",
    label: "Admin Payroll Overview",
    caption: "Monitor payroll cycle status, lock/unlock inputs, and verify statutory gates.",
    metrics: ["Cycle: Nov 2026", "Inputs: Locked", "Statutory Gate: EPF / ESI / TDS"],
  },
  {
    id: "directory",
    label: "Employee Directory",
    caption: "Search and filter employees by department, status, and designation.",
    metrics: ["Role-Based Redaction", "Department Filters", "Profile & Bank/PF/ESI"],
  },
  {
    id: "attendance",
    label: "Attendance Dashboard",
    caption: "Track daily punches, shift assignments, and regularization requests.",
    metrics: ["Daily View", "Shift Management", "Regularization Queue"],
  },
  {
    id: "leave",
    label: "Leave Management",
    caption: "Review leave applications, manage balances, and configure holiday calendars.",
    metrics: ["Leave Granter", "Approval Workflow", "Holiday Calendar"],
  },
  {
    id: "ess",
    label: "Employee ESS Dashboard",
    caption: "Employees view payslips, apply for leave, and submit reimbursements.",
    metrics: ["Payslips & YTD", "Leave & Balances", "Reimbursements"],
  },
  {
    id: "process",
    label: "Payroll Processing Workflow",
    caption: "Step-by-step payroll checklist with maker-checker controls.",
    metrics: ["Additions & Separations", "LOP & Arrears", "Payslip Release"],
  },
];

const FAQS = [
  {
    q: "What is IndiaPay?",
    a: "IndiaPay is a unified enterprise HRMS and Indian payroll platform combining Admin operations, payroll processing, attendance, leave, and Employee Self-Service.",
  },
  {
    q: "How does payroll management work?",
    a: "Admins configure salary components, review attendance and leave inputs, validate statutory deductions (EPF, ESI, PT, TDS), and release payslips.",
  },
  {
    q: "Can employees access their own information?",
    a: "Yes. Employees sign in to the dedicated ESS portal (/employee) to view payslips, apply for leave, track attendance, and manage their profile.",
  },
  {
    q: "Does IndiaPay support leave and attendance?",
    a: "Yes. IndiaPay includes leave balances, holiday calendars, approval workflows, daily attendance views, shifts, and regularization.",
  },
  {
    q: "How are employee permissions managed?",
    a: "Access is enforced server-side through workspace memberships and roles (Admin, Owner, Member), keeping Admin and Employee portals strictly separated.",
  },
  {
    q: "How does onboarding work?",
    a: "Admins provision employees in the workspace, and users authenticate via 6-digit email OTP or password to access their authorized portal.",
  },
  {
    q: "How can businesses get started?",
    a: "Click Get Started to sign in or visit Contact Sales to schedule a walkthrough for your organization.",
  },
];

export default function MarketingHomePage() {
  const [activeTab, setActiveTab] = useState(SHOWCASE_TABS[0]!);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="bg-white text-slate-900">
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-slate-50/70">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #e2e8f0 1px, transparent 1px), linear-gradient(to bottom, #e2e8f0 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-20 text-center sm:px-6 lg:px-8 lg:pt-24">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-mono font-semibold uppercase tracking-wider text-blue-700">
            / Enterprise HRMS &amp; Indian Payroll
          </div>

          <h1 className="mx-auto mt-6 max-w-4xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            Payroll, HR and Workforce Management.{" "}
            <span className="text-blue-600">All in One Platform.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Manage your people, automate payroll, track attendance and simplify
            HR operations with IndiaPay — one connected platform built for
            modern businesses in India.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/en/login"
              className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-7 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
            >
              Get Started <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/platform"
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-7 py-3 text-sm font-semibold text-slate-800 shadow-sm transition-colors hover:bg-slate-50"
            >
              Explore Platform
            </Link>
          </div>

          {/* Realistic Admin Dashboard Preview */}
          <div className="mx-auto mt-14 w-full rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 text-left">
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-slate-400">
                  IndiaPay Admin Console
                </p>
                <p className="text-sm font-semibold text-slate-900">
                  Workforce &amp; Payroll Operations Overview
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                Workspace Isolated
              </span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-4 text-left sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                <p className="text-xs text-slate-500">Payroll Cycle</p>
                <p className="mt-1 text-lg font-bold text-slate-900">Monthly Run</p>
                <p className="mt-1 text-xs text-blue-600">EPF · ESI · PT · TDS</p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                <p className="text-xs text-slate-500">Employee Directory</p>
                <p className="mt-1 text-lg font-bold text-slate-900">Centralized</p>
                <p className="mt-1 text-xs text-slate-500">Role-based access</p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                <p className="text-xs text-slate-500">Leave &amp; Attendance</p>
                <p className="mt-1 text-lg font-bold text-slate-900">Integrated</p>
                <p className="mt-1 text-xs text-slate-500">Shifts &amp; approvals</p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                <p className="text-xs text-slate-500">Employee ESS</p>
                <p className="mt-1 text-lg font-bold text-slate-900">Self-Service</p>
                <p className="mt-1 text-xs text-slate-500">Payslips &amp; claims</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRODUCT MODULES */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-mono font-semibold uppercase tracking-wider text-blue-600">
            / product modules
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Everything your HR and payroll teams need.
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.title}
                href={mod.href}
                className="group rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:border-blue-300 hover:shadow-md"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900 group-hover:text-blue-600">
                  {mod.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {mod.desc}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* HOW INDIAPAY WORKS */}
      <section className="border-y border-slate-200/80 bg-slate-50/70">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-mono font-semibold uppercase tracking-wider text-blue-600">
              / how it works
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              From setup to monthly payroll in three clear steps.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
            {[
              {
                num: "01",
                title: "Set up your organization",
                desc: "Configure your workspace, company details, statutory settings, and role permissions.",
              },
              {
                num: "02",
                title: "Manage employees and workforce operations",
                desc: "Add employees, assign shifts, manage leave policies, and track daily attendance.",
              },
              {
                num: "03",
                title: "Process payroll and manage employee information",
                desc: "Run payroll calculations, verify statutory deductions, and publish payslips to ESS.",
              },
            ].map((step) => (
              <div
                key={step.num}
                className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"
              >
                <span className="text-xs font-mono font-bold text-blue-600">
                  {step.num}
                </span>
                <h3 className="mt-3 text-lg font-semibold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRODUCT SHOWCASE */}
      <section
        id="showcase"
        className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-mono font-semibold uppercase tracking-wider text-blue-600">
            / product showcase
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Separate, purpose-built portals for Admin and Employees.
          </h2>
        </div>

        <div className="mt-10 flex flex-wrap gap-2">
          {SHOWCASE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                activeTab.id === tab.id
                  ? "bg-blue-600 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h3 className="text-xl font-bold text-slate-900">
                {activeTab.label}
              </h3>
              <p className="mt-2 max-w-xl text-sm text-slate-600">
                {activeTab.caption}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {activeTab.metrics.map((m) => (
                <span
                  key={m}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  {m}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* COMPARISON */}
      <section className="border-y border-slate-200/80 bg-slate-50/70">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-mono font-semibold uppercase tracking-wider text-blue-600">
              / comparison
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Manual HR processes vs. IndiaPay.
            </h2>
          </div>

          <div className="mt-10 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-4">Area</th>
                  <th className="px-6 py-4">Manual / Spreadsheets</th>
                  <th className="px-6 py-4 text-blue-700">IndiaPay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  [
                    "Payroll Workflows",
                    "Manual formulas and error-prone spreadsheets",
                    "Automated payroll runs with maker-checker controls",
                  ],
                  [
                    "Employee Records",
                    "Scattered files across folders and emails",
                    "Centralized employee directory with role-based access",
                  ],
                  [
                    "Attendance Tracking",
                    "Manual registers and disconnected sheets",
                    "Integrated daily attendance, shifts, and regularization",
                  ],
                  [
                    "Employee Communication",
                    "Repeated email requests for payslips and leave",
                    "Self-service ESS portal for payslips, leave, and claims",
                  ],
                  [
                    "Reporting",
                    "Manual consolidation at month-end",
                    "Centralized payroll and statutory reports",
                  ],
                ].map(([area, manual, indiapay]) => (
                  <tr key={area}>
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      {area}
                    </td>
                    <td className="px-6 py-4 text-slate-500">{manual}</td>
                    <td className="px-6 py-4 font-medium text-slate-900">
                      {indiapay}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-mono font-semibold uppercase tracking-wider text-blue-600">
            / pricing
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Configurable plans for growing teams.
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
          {[
            {
              name: "Starter",
              price: "Configurable",
              desc: "Core employee directory, leave, and monthly payroll for small teams.",
              features: [
                "Employee Directory",
                "Leave & Holiday Calendar",
                "Monthly Payroll & Payslips",
              ],
              cta: "Get Started",
              href: "/en/login",
              highlight: false,
            },
            {
              name: "Business",
              price: "Configurable",
              desc: "Full HRMS, attendance, shifts, statutory workflows, and ESS.",
              features: [
                "Everything in Starter",
                "Attendance & Shift Management",
                "EPF, ESI, PT & TDS Workflows",
                "Reimbursements & Loans",
              ],
              cta: "Get Started",
              href: "/en/login",
              highlight: true,
            },
            {
              name: "Enterprise",
              price: "Custom",
              desc: "Multi-workspace isolation, custom roles, and dedicated onboarding.",
              features: [
                "Everything in Business",
                "Multi-Workspace Isolation",
                "Custom Role Administration",
                "Dedicated Onboarding Support",
              ],
              cta: "Contact Sales",
              href: "/talk-to-us",
              highlight: false,
            },
          ].map((plan) => (
            <div
              key={plan.name}
              className={`flex flex-col justify-between rounded-2xl border p-8 ${
                plan.highlight
                  ? "border-blue-600 bg-white shadow-lg ring-1 ring-blue-600"
                  : "border-slate-200 bg-white shadow-sm"
              }`}
            >
              <div>
                <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                <p className="mt-2 text-2xl font-extrabold text-slate-900">
                  {plan.price}
                </p>
                <p className="mt-2 text-sm text-slate-600">{plan.desc}</p>
                <ul className="mt-6 space-y-3 text-sm text-slate-700">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-blue-600" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href={plan.href}
                className={`mt-8 block rounded-lg px-4 py-2.5 text-center text-sm font-semibold transition-colors ${
                  plan.highlight
                    ? "bg-blue-600 text-white hover:bg-blue-700"
                    : "border border-slate-300 text-slate-800 hover:bg-slate-50"
                }`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* TRUST & SECURITY */}
      <section
        id="security"
        className="border-y border-slate-200/80 bg-slate-900 text-white"
      >
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-mono font-semibold uppercase tracking-wider text-blue-400">
              / security
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Built with strict backend access control.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: ShieldCheck,
                title: "Role-Based Access Control",
                desc: "Admin and Employee permissions are enforced server-side on every query and mutation.",
              },
              {
                icon: Lock,
                title: "Workspace Isolation",
                desc: "Tenant data is strictly scoped to verified workspace memberships.",
              },
              {
                icon: UserCheck,
                title: "Secure Authentication & Sessions",
                desc: "6-digit email OTP, password auth, rate limiting, and live session revocation.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-800 bg-slate-800/50 p-6"
                >
                  <Icon className="h-6 w-6 text-blue-400" />
                  <h3 className="mt-4 text-base font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm text-slate-300">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-mono font-semibold uppercase tracking-wider text-blue-600">
            / faq
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Frequently asked questions
          </h2>
        </div>

        <div className="mt-10 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {FAQS.map((faq, idx) => (
            <div key={faq.q} className="p-6">
              <button
                type="button"
                aria-expanded={openFaq === idx}
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="flex w-full items-center justify-between text-left text-sm font-semibold text-slate-900 sm:text-base"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-500 transition-transform ${
                    openFaq === idx ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openFaq === idx && (
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {faq.a}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* FINAL CONVERSION CTA */}
      <section className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-20 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Make HR and Payroll Simpler with IndiaPay.
          </h2>
          <p className="mt-4 text-base text-slate-600">
            Bring your workforce operations together in one connected platform.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/en/login"
              className="rounded-full bg-blue-600 px-7 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              Get Started
            </Link>
            <Link
              href="/contact"
              className="rounded-full border border-slate-300 bg-white px-7 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Contact Sales
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
