"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  Edit,
  Eye,
  EyeOff,
  Landmark,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { EmployeeHeader } from "../../employee-header";

export default function EmployeeProfilePage() {
  const searchParams = useSearchParams();
  const employeeId = searchParams.get("id");
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;
  const currentWorkspace = workspaces.find(
    (w) => w._id === effectiveWorkspaceId,
  );
  const isPrivilegedAdmin =
    currentWorkspace?.role === "owner" || currentWorkspace?.role === "admin";

  const employees = useQuery(
    api.employees.list,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId } : "skip",
  );
  const updateEmployee = useMutation(api.employees.update);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [selectedEmpId, setSelectedEmpId] = useState<string>("");
  const [empSearch, setEmpSearch] = useState<string>("");
  const [showEmpDropdown, setShowEmpDropdown] = useState(false);
  const [editForm, setEditForm] = useState({
    firstName: "",
    lastName: "",
    department: "",
    designation: "",
    phone: "",
  });

  const effectiveEmpId = selectedEmpId || employeeId || "";
  const selectedEmployee = effectiveEmpId
    ? (employees ?? []).find((e) => e._id === effectiveEmpId)
    : undefined;

  const [activeTab, setActiveTab] = useState<
    "personal" | "employment" | "contact" | "statutory" | "banking"
  >("personal");
  const [showSensitive, setShowSensitive] = useState(false);

  // Secure Admin-Only Query for Sensitive Data Reveal
  const sensitiveRecords = useQuery(
    api.employees.revealSensitiveData,
    effectiveWorkspaceId &&
      selectedEmployee?._id &&
      isPrivilegedAdmin &&
      showSensitive
      ? {
          workspaceId: effectiveWorkspaceId,
          employeeId: selectedEmployee._id,
        }
      : "skip",
  );

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <EmployeeHeader
        currentCategory="information"
        currentPageTitle="Employee Profile"
      />

      {employees === undefined ? (
        <div className="flex h-[50vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
        </div>
      ) : employees.length === 0 ? (
        <div className="mx-4 sm:mx-8 mt-4 rounded-lg border border-[#E2E8F0] bg-white p-8 text-center">
          <User className="h-8 w-8 mx-auto mb-2 text-slate-300" />
          <p className="text-sm font-semibold text-slate-700">
            No employees found
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Add an employee first to view and manage their profile details.
          </p>
        </div>
      ) : (
      <>
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        {successMsg && (
          <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800">
            <span>{successMsg}</span>
            <button
              type="button"
              onClick={() => setSuccessMsg(null)}
              aria-label="Dismiss success message"
              className="text-emerald-600 hover:text-emerald-800"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Searchable Employee Pill Bar */}
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            {selectedEmployee ? (
              <div className="flex items-center justify-between rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-100 text-sky-700 text-[10px] font-bold">
                    {selectedEmployee.firstName?.charAt(0) || "E"}
                    {selectedEmployee.lastName?.charAt(0) || ""}
                  </span>
                  <div>
                    <span className="font-semibold text-slate-900">
                      {selectedEmployee.firstName} {selectedEmployee.lastName}
                    </span>
                    <span className="ml-2 text-[11px] text-slate-500 font-mono">
                      #{selectedEmployee.employeeIdNumber || "EMP"}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedEmpId("");
                    setEmpSearch("");
                    setSuccessMsg(null);
                    setShowSensitive(false);
                  }}
                  aria-label="Clear selected employee"
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div>
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={empSearch}
                    onFocus={() => setShowEmpDropdown(true)}
                    onChange={(e) => {
                      setEmpSearch(e.target.value);
                      setShowEmpDropdown(true);
                    }}
                    placeholder="Search employee by name or ID..."
                    className="w-full rounded-full border border-slate-200 pl-8 pr-3 py-1.5 text-xs focus:border-[#3E5ECA] focus:outline-none"
                  />
                </div>
                {showEmpDropdown && (
                  <div className="absolute left-0 right-0 mt-1 max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg z-30">
                    {employees
                      .filter((emp: any) => {
                        const q = empSearch.trim().toLowerCase();
                        if (!q) return true;
                        const name = `${emp.firstName ?? ""} ${emp.lastName ?? ""}`.toLowerCase();
                        return (
                          name.includes(q) ||
                          (emp.employeeIdNumber ?? "").toLowerCase().includes(q) ||
                          (emp.employeeId ?? "").toLowerCase().includes(q)
                        );
                      })
                      .map((emp: any) => (
                        <button
                          key={emp._id}
                          type="button"
                          onClick={() => {
                            setSelectedEmpId(emp._id);
                            setShowEmpDropdown(false);
                            setEmpSearch("");
                            setSuccessMsg(null);
                            setShowSensitive(false);
                          }}
                          className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 flex items-center justify-between border-b border-slate-100 last:border-0"
                        >
                          <span className="font-medium text-slate-800">
                            {emp.firstName} {emp.lastName}
                          </span>
                          <span className="text-[11px] font-mono text-slate-500">
                            {emp.employeeIdNumber || emp.employeeId || "EMP"}
                          </span>
                        </button>
                      ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {!selectedEmployee ? (
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-16 text-center">
            <User className="h-10 w-10 mx-auto mb-3 text-slate-300" />
            <p className="text-sm font-bold text-slate-800">Get going!</p>
            <p className="text-xs text-slate-500 mt-1">
              Start searching to see specific employee details!
            </p>
          </div>
        ) : (
        <>

        {/* Profile Header Banner */}
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-sky-100 text-sky-700 text-xl font-bold border border-sky-200">
                {selectedEmployee?.firstName?.charAt(0) || "E"}
                {selectedEmployee?.lastName?.charAt(0) || ""}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">
                    {selectedEmployee?.firstName}{" "}
                    {selectedEmployee?.lastName || ""}
                  </h2>
                  <span className="rounded bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[10px] font-semibold border border-emerald-200 uppercase">
                    {selectedEmployee?.status || "Active"}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {selectedEmployee?.designation || "Staff Engineer"} &bull;{" "}
                  {selectedEmployee?.department || "Technology"}
                </p>
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                  ID: {selectedEmployee?.employeeIdNumber || "EMP-001"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isPrivilegedAdmin && (
                <button
                  type="button"
                  onClick={() => setShowSensitive((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition shadow-2xs ${
                    showSensitive
                      ? "border-amber-300 bg-amber-50 text-amber-900"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {showSensitive ? (
                    <EyeOff className="h-3.5 w-3.5 text-amber-700" />
                  ) : (
                    <Eye className="h-3.5 w-3.5 text-slate-600" />
                  )}
                  {showSensitive
                    ? "Hide Sensitive Data"
                    : "Reveal Sensitive Identifiers"}
                </button>
              )}
            </div>
          </div>

          {/* Sub Navigation */}
          <div className="flex items-center gap-4 border-t border-slate-100 mt-5 pt-3 text-xs overflow-x-auto">
            {(
              [
                "personal",
                "employment",
                "contact",
                "statutory",
                "banking",
              ] as const
            ).map((tab) => (
              <button
                type="button"
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`capitalize pb-1 font-semibold transition border-b-2 whitespace-nowrap ${
                  activeTab === tab
                    ? "border-sky-600 text-sky-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                {tab} Details
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content Cards */}
        {activeTab === "personal" && (
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <User className="h-4 w-4 text-blue-600" />
                Personal Details
              </h3>
              {selectedEmployee && (
                <button
                  type="button"
                  onClick={() => {
                    setEditForm({
                      firstName: selectedEmployee.firstName ?? "",
                      lastName: selectedEmployee.lastName ?? "",
                      department: selectedEmployee.department ?? "",
                      designation: selectedEmployee.designation ?? "",
                      phone: selectedEmployee.phone ?? "",
                    });
                    setShowEditModal(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Edit className="h-3.5 w-3.5" /> Edit
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 text-xs">
              <div>
                <span className="text-slate-400 block mb-0.5">First Name</span>
                <span className="font-medium text-slate-800">
                  {selectedEmployee?.firstName || "Arun"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Last Name</span>
                <span className="font-medium text-slate-800">
                  {selectedEmployee?.lastName || "Kumar"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Gender</span>
                <span className="font-medium text-slate-800">Male</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">
                  Official Email
                </span>
                <span className="font-medium text-slate-800">
                  {selectedEmployee?.email || "arun@company.com"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">
                  Mobile Number
                </span>
                <span className="font-medium text-slate-800">
                  {selectedEmployee?.phone || "+91 98765 43210"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Status</span>
                <span className="font-medium text-slate-800 capitalize">
                  {selectedEmployee?.status || "Active"}
                </span>
              </div>
            </div>
          </div>
        )}

        {activeTab === "employment" && (
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Building2 className="h-4 w-4 text-blue-600" />
              Employment Position &amp; Organization
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 text-xs">
              <div>
                <span className="text-slate-400 block mb-0.5">Department</span>
                <span className="font-medium text-slate-800">
                  {selectedEmployee?.department || "Engineering"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Designation</span>
                <span className="font-medium text-slate-800">
                  {selectedEmployee?.designation || "Staff Engineer"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">
                  Date of Joining
                </span>
                <span className="font-medium text-slate-800">
                  {selectedEmployee?.joiningDate || "01-Apr-2024"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">
                  Employment Type
                </span>
                <span className="font-medium text-slate-800">Permanent</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Location</span>
                <span className="font-medium text-slate-800">
                  Bangalore (HQ)
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">
                  Notice Served
                </span>
                <span className="font-medium text-slate-800">
                  {selectedEmployee?.noticeServed ? "Yes" : "No"}
                </span>
              </div>
            </div>
          </div>
        )}

        {activeTab === "contact" && (
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Phone className="h-4 w-4 text-blue-600" />
              Contact Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 text-xs">
              <div>
                <span className="text-slate-400 block mb-0.5">
                  Official Email
                </span>
                <span className="font-medium text-slate-800">
                  {selectedEmployee?.email || "arun@company.com"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">
                  Personal Mobile
                </span>
                <span className="font-medium text-slate-800">
                  {selectedEmployee?.phone || "+91 98765 43210"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">
                  Work Location
                </span>
                <span className="font-medium text-slate-800">
                  Bangalore, Karnataka
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ── SECURE STATUTORY IDENTIFIERS WITH MASKING / REVEAL ── */}
        {activeTab === "statutory" && (
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                Statutory Identifiers (TDS, PF &amp; ESI)
              </h3>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <Lock className="h-3 w-3 text-amber-600" />
                <span>Masked by Default</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 text-xs">
              {/* PAN */}
              <div className="p-3 rounded-lg border border-slate-100 bg-slate-50/50">
                <span className="text-slate-500 block mb-1 font-semibold">
                  Permanent Account Number (PAN)
                </span>
                <span className="font-mono font-bold text-slate-900 text-sm">
                  {showSensitive && sensitiveRecords?.pan
                    ? sensitiveRecords.pan
                    : selectedEmployee?.maskedPan || "••••••••••"}
                </span>
              </div>

              {/* UAN */}
              <div className="p-3 rounded-lg border border-slate-100 bg-slate-50/50">
                <span className="text-slate-500 block mb-1 font-semibold">
                  EPFO Universal Account Number (UAN)
                </span>
                <span className="font-mono font-bold text-slate-900 text-sm">
                  {showSensitive && sensitiveRecords?.uan
                    ? sensitiveRecords.uan
                    : selectedEmployee?.maskedUan || "••••••••••••"}
                </span>
              </div>

              {/* ESIC IP Number */}
              <div className="p-3 rounded-lg border border-slate-100 bg-slate-50/50">
                <span className="text-slate-500 block mb-1 font-semibold">
                  ESIC IP Insurance Number
                </span>
                <span className="font-mono font-bold text-slate-900 text-sm">
                  {showSensitive && sensitiveRecords?.esicIpNumber
                    ? sensitiveRecords.esicIpNumber
                    : selectedEmployee?.esicIpNumber
                      ? `•••••••••••••${selectedEmployee.esicIpNumber.slice(-4)}`
                      : "Not Enrolled"}
                </span>
              </div>

              {/* PF Membership */}
              <div>
                <span className="text-slate-400 block mb-0.5">PF Coverage</span>
                <span className="font-medium text-slate-800">
                  {selectedEmployee?.isPfMember
                    ? "Applicable (EPF + EPS)"
                    : "Opted Out"}
                </span>
              </div>

              {/* ESI Membership */}
              <div>
                <span className="text-slate-400 block mb-0.5">
                  ESI Coverage
                </span>
                <span className="font-medium text-slate-800">
                  {selectedEmployee?.isEsiMember
                    ? "Covered under ESIC"
                    : "Exempt / Not Covered"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ── SECURE BANKING & PAYMENT DETAILS WITH MASKING / REVEAL ── */}
        {activeTab === "banking" && (
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Landmark className="h-4 w-4 text-blue-600" />
                Banking &amp; Direct Deposit Details
              </h3>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <Lock className="h-3 w-3 text-amber-600" />
                <span>Encrypted &amp; Masked</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 text-xs">
              <div>
                <span className="text-slate-400 block mb-0.5">
                  Account Holder Name
                </span>
                <span className="font-medium text-slate-800">
                  {selectedEmployee?.bankAccountHolderName ||
                    `${selectedEmployee?.firstName} ${selectedEmployee?.lastName || ""}`}
                </span>
              </div>

              <div>
                <span className="text-slate-400 block mb-0.5">Bank Name</span>
                <span className="font-medium text-slate-800">
                  {selectedEmployee?.bankName || "HDFC Bank"}
                </span>
              </div>

              <div>
                <span className="text-slate-400 block mb-0.5">
                  Bank IFSC Code
                </span>
                <span className="font-mono font-bold text-slate-900">
                  {selectedEmployee?.ifscCode || "HDFC0001234"}
                </span>
              </div>

              <div className="p-3 rounded-lg border border-slate-100 bg-slate-50/50 md:col-span-2">
                <span className="text-slate-500 block mb-1 font-semibold">
                  Account Number
                </span>
                <span className="font-mono font-bold text-slate-900 text-sm">
                  {showSensitive && sensitiveRecords?.bankAccountNumber
                    ? sensitiveRecords.bankAccountNumber
                    : selectedEmployee?.maskedBankAccountNumber ||
                      "••••••••••••"}
                </span>
              </div>
            </div>
          </div>
        )}
        </>
        )}
      </div>

      {showEditModal && selectedEmployee && effectiveWorkspaceId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Edit Employee Profile
            </h3>
            {editError && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                {editError}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  First Name *
                </label>
                <input
                  type="text"
                  value={editForm.firstName}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, firstName: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Last Name *
                </label>
                <input
                  type="text"
                  value={editForm.lastName}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, lastName: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Department
                </label>
                <input
                  type="text"
                  value={editForm.department}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, department: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Designation
                </label>
                <input
                  type="text"
                  value={editForm.designation}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, designation: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Phone
                </label>
                <input
                  type="text"
                  value={editForm.phone}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, phone: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => {
                  setShowEditModal(false);
                  setEditError(null);
                }}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={async () => {
                  if (isSaving) return;
                  if (!editForm.firstName.trim() || !editForm.lastName.trim()) {
                    setEditError("First Name and Last Name are required.");
                    return;
                  }
                  setEditError(null);
                  setSuccessMsg(null);
                  setIsSaving(true);
                  try {
                    await updateEmployee({
                      workspaceId: effectiveWorkspaceId,
                      employeeId: selectedEmployee._id,
                      firstName: editForm.firstName.trim(),
                      lastName: editForm.lastName.trim(),
                      department: editForm.department.trim() || undefined,
                      designation: editForm.designation.trim() || undefined,
                      phone: editForm.phone.trim() || undefined,
                    });
                    setShowEditModal(false);
                    setSuccessMsg("Employee profile updated successfully.");
                  } catch (err: any) {
                    setEditError(err?.message ?? "Failed to update profile");
                  } finally {
                    setIsSaving(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#3E5ECA] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                {isSaving && <Loader2 className="h-3 w-3 animate-spin" />}
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
}
