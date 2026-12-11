"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  FileText,
  HelpCircle,
  Info,
  Loader2,
  Lock,
  Shield,
  User,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { EmployeeHeader } from "../../employee-header";

interface AddEmployeeFormData {
  // Step 1: Basic Information
  employeeNumberSeries: string;
  employeeNo: string;
  firstName: string;
  lastName: string;
  gender: "Male" | "Female" | "Others";
  status: "active" | "inactive";
  dateOfJoining: string;
  email: string;
  mobileNumber: string;
  dateOfBirth: string;

  // Step 2: Employee Position
  legalEntity: string;
  department: string;
  designation: string;
  division: string;
  location: string;
  grade: string;
  costCenter: string;
  reportingManager: string;
  employmentType: "Permanent" | "Probation" | "Contract";

  // Step 3: Statutory Information
  pan: string;
  aadhaar: string;
  uan: string;
  esiNumber: string;
  isPfApplicable: boolean;
  isEsiApplicable: boolean;
  taxRegime: "new" | "old";

  // Step 4: Payment Mode
  paymentMode: "Bank Transfer" | "Cash" | "Cheque";
  bankAccountHolderName: string;
  bankName: string;
  accountNumber: string;
  confirmAccountNumber: string;
  ifscCode: string;
  branchName: string;
}

const INITIAL_FORM: AddEmployeeFormData = {
  employeeNumberSeries: "EMP",
  employeeNo: "",
  firstName: "",
  lastName: "",
  gender: "Male",
  status: "active",
  dateOfJoining: new Date().toISOString().split("T")[0] ?? "2026-11-26",
  email: "",
  mobileNumber: "",
  dateOfBirth: "",

  legalEntity: "IndiaPay Technologies Private Limited",
  department: "Technology",
  designation: "Software Engineer",
  division: "Engineering",
  location: "Bangalore",
  grade: "Level 1",
  costCenter: "General",
  reportingManager: "Dev Admin",
  employmentType: "Permanent",

  pan: "",
  aadhaar: "",
  uan: "",
  esiNumber: "",
  isPfApplicable: true,
  isEsiApplicable: false,
  taxRegime: "new",

  paymentMode: "Bank Transfer",
  bankAccountHolderName: "",
  bankName: "HDFC Bank",
  accountNumber: "",
  confirmAccountNumber: "",
  ifscCode: "",
  branchName: "Koramangala, Bangalore",
};

const STEPS = [
  { id: 1, title: "Basic Information", icon: User, desc: "Identity & Contact" },
  {
    id: 2,
    title: "Employee Position",
    icon: Briefcase,
    desc: "Org & Reporting",
  },
  { id: 3, title: "Statutory Info", icon: Shield, desc: "TDS, PF & ESI" },
  { id: 4, title: "Payment Mode", icon: CreditCard, desc: "Bank & Payout" },
] as const;

export default function AddEmployeeWizardPage() {
  const router = useRouter();
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;

  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);
  const [formData, setFormData] = useState<AddEmployeeFormData>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdEmployee, setCreatedEmployee] = useState<{
    id: string;
    name: string;
    empNo: string;
  } | null>(null);

  // Queries for real master data
  const employeeNoSeriesList = useQuery(
    api.systemSettings.getEmployeeNoSeries,
    {},
  );
  const employeePositionsList = useQuery(
    api.systemSettings.getEmployeePositions,
    {},
  );
  const companySettings = useQuery(api.systemSettings.getCompanySettings, {});

  const addEmployeeMutation = useMutation(api.employees.add);

  // Auto-generate employee number when series is selected or on initial mount
  useEffect(() => {
    if (!formData.employeeNo && !errors.employeeNo) {
      const randomDigits = Math.floor(1000 + Math.random() * 9000);
      setFormData((prev) => ({
        ...prev,
        employeeNo: `${prev.employeeNumberSeries}-${randomDigits}`,
      }));
    }
  }, [formData.employeeNumberSeries, formData.employeeNo]);

  const updateField = (key: keyof AddEmployeeFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const validateStep = (step: number): boolean => {
    const errs: Record<string, string> = {};

    if (step === 1) {
      if (!formData.firstName.trim()) {
        errs.firstName = "First name is mandatory.";
      }
      if (!formData.lastName.trim()) {
        errs.lastName = "Last name is mandatory.";
      }
      if (!formData.employeeNo.trim()) {
        errs.employeeNo = "Employee ID is mandatory.";
      }
      if (!formData.dateOfJoining) {
        errs.dateOfJoining = "Date of joining is required.";
      }
      if (!formData.email.trim()) {
        errs.email = "Official email address is required.";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
        errs.email = "Please enter a valid email address.";
      }
      if (formData.mobileNumber.trim()) {
        const cleanPhone = formData.mobileNumber.replace(/\D/g, "");
        if (cleanPhone.length < 10 || cleanPhone.length > 12) {
          errs.mobileNumber = "Mobile number must be 10 to 12 digits.";
        }
      }
    } else if (step === 2) {
      if (!formData.department.trim()) {
        errs.department = "Department is required.";
      }
      if (!formData.designation.trim()) {
        errs.designation = "Designation is required.";
      }
    } else if (step === 3) {
      if (formData.pan.trim()) {
        const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
        if (!panRegex.test(formData.pan.trim().toUpperCase())) {
          errs.pan =
            "Invalid PAN format. Must be 10 characters (e.g. ABCDE1234F).";
        }
      }
      if (formData.aadhaar.trim()) {
        const cleanAadhaar = formData.aadhaar.replace(/\D/g, "");
        if (cleanAadhaar.length !== 12) {
          errs.aadhaar = "Aadhaar number must be exactly 12 digits.";
        }
      }
      if (formData.uan.trim()) {
        const cleanUan = formData.uan.replace(/\D/g, "");
        if (cleanUan.length !== 12) {
          errs.uan = "UAN must be exactly 12 digits.";
        }
      }
      if (formData.esiNumber.trim()) {
        const cleanEsi = formData.esiNumber.replace(/\D/g, "");
        if (cleanEsi.length !== 17) {
          errs.esiNumber = "ESI IP number must be 17 digits.";
        }
      }
    } else if (step === 4) {
      if (formData.paymentMode === "Bank Transfer") {
        if (!formData.bankName.trim()) {
          errs.bankName = "Bank name is required.";
        }
        if (!formData.accountNumber.trim()) {
          errs.accountNumber = "Account number is required.";
        } else if (!/^\d{9,18}$/.test(formData.accountNumber.trim())) {
          errs.accountNumber =
            "Bank account number must be between 9 and 18 digits.";
        }
        if (formData.accountNumber !== formData.confirmAccountNumber) {
          errs.confirmAccountNumber = "Account numbers do not match.";
        }
        if (!formData.ifscCode.trim()) {
          errs.ifscCode = "IFSC code is required.";
        } else if (
          !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(formData.ifscCode.trim().toUpperCase())
        ) {
          errs.ifscCode = "Invalid IFSC format (e.g. HDFC0001234).";
        }
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      if (currentStep < 4) {
        setCurrentStep((prev) => (prev + 1) as any);
      }
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as any);
    }
  };

  const handleSubmit = async () => {
    if (
      !validateStep(1) ||
      !validateStep(2) ||
      !validateStep(3) ||
      !validateStep(4)
    ) {
      toast.error("Please correct the errors in the form before submitting.");
      return;
    }

    if (!effectiveWorkspaceId) {
      toast.error("No active workspace selected.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await addEmployeeMutation({
        workspaceId: effectiveWorkspaceId,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.mobileNumber.trim() || undefined,
        department: formData.department.trim(),
        designation: formData.designation.trim(),
        employeeIdNumber: formData.employeeNo.trim().toUpperCase(),
        joiningDate: formData.dateOfJoining.trim(),
        bankAccountHolderName:
          formData.bankAccountHolderName.trim() ||
          `${formData.firstName} ${formData.lastName}`,
        bankName: formData.bankName.trim() || undefined,
        bankAccountNumber: formData.accountNumber.trim() || undefined,
        ifscCode: formData.ifscCode.trim().toUpperCase() || undefined,
        pan: formData.pan.trim().toUpperCase() || undefined,
        uan: formData.uan.trim() || undefined,
        esicIpNumber: formData.esiNumber.trim() || undefined,
        isPfMember: formData.isPfApplicable,
        isEsiMember: formData.isEsiApplicable,
      });

      setCreatedEmployee({
        id: res,
        name: `${formData.firstName} ${formData.lastName}`,
        empNo: formData.employeeNo.trim().toUpperCase(),
      });
      toast.success(
        `Employee ${formData.firstName} ${formData.lastName} created successfully!`,
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to create employee";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (createdEmployee) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
        <EmployeeHeader
          currentCategory="admin"
          currentPageTitle="Add Employee"
        />
        <div className="mx-auto mt-12 max-w-lg p-6 bg-white rounded-2xl border border-slate-200 shadow-md text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mb-4">
            <CheckCircle2 className="h-10 w-10" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Employee Created Successfully
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            <span className="font-semibold text-slate-900">
              {createdEmployee.name}
            </span>{" "}
            has been onboarded into IndiaPay.
          </p>
          <div className="mt-4 p-3 bg-slate-50 rounded-lg inline-block border border-slate-200 text-xs font-mono font-bold text-blue-700">
            Employee ID: {createdEmployee.empNo}
          </div>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Link
              href="/admin/employee/main/directory"
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition"
            >
              Go to Employee Directory
            </Link>
            <button
              type="button"
              onClick={() => {
                setCreatedEmployee(null);
                setFormData(INITIAL_FORM);
                setCurrentStep(1);
              }}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
            >
              Add Another Employee
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <EmployeeHeader currentCategory="admin" currentPageTitle="Add Employee" />

      <div className="mx-auto w-full max-w-5xl px-4 sm:px-8 py-6">
        {/* Stepper Progress Indicator matching greytHR */}
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {STEPS.map((step) => {
              const isCurrent = currentStep === step.id;
              const isDone = currentStep > step.id;
              const StepIcon = step.icon;

              return (
                <div
                  key={step.id}
                  className={`flex items-center gap-3 p-3 rounded-xl border transition ${
                    isCurrent
                      ? "border-blue-600 bg-blue-50/50 shadow-xs"
                      : isDone
                        ? "border-emerald-200 bg-emerald-50/30"
                        : "border-slate-100 bg-slate-50/50 opacity-60"
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-bold text-xs transition ${
                      isCurrent
                        ? "bg-blue-600 text-white"
                        : isDone
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {isDone ? <Check className="h-4 w-4" /> : step.id}
                  </div>
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-bold truncate ${
                        isCurrent
                          ? "text-blue-900"
                          : isDone
                            ? "text-emerald-900"
                            : "text-slate-600"
                      }`}
                    >
                      {step.title}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {step.desc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Form Body Container */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
          {/* ── STEP 1: BASIC INFORMATION ── */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <User className="h-5 w-5 text-blue-600" />
                  Step 1: Basic Information
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter identity credentials and core onboarding specifications.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                {/* Employee Series */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Employee Number Series{" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.employeeNumberSeries}
                    onChange={(e) =>
                      updateField("employeeNumberSeries", e.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                  >
                    <option value="EMP">EMP - Standard Employee Series</option>
                    <option value="TECH">TECH - Engineering Series</option>
                    <option value="EXEC">EXEC - Executive Management</option>
                  </select>
                </div>

                {/* Employee ID */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Employee ID <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.employeeNo}
                    onChange={(e) => updateField("employeeNo", e.target.value)}
                    placeholder="e.g. EMP-1001"
                    className={`w-full rounded-lg border p-2.5 text-xs text-slate-800 focus:outline-hidden ${
                      errors.employeeNo
                        ? "border-rose-400 bg-rose-50/20"
                        : "border-slate-300 focus:border-blue-500"
                    }`}
                  />
                  {errors.employeeNo && (
                    <p className="text-rose-500 text-[11px] mt-1">
                      {errors.employeeNo}
                    </p>
                  )}
                </div>

                {/* First Name */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    First Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => updateField("firstName", e.target.value)}
                    placeholder="e.g. Rajesh"
                    className={`w-full rounded-lg border p-2.5 text-xs text-slate-800 focus:outline-hidden ${
                      errors.firstName
                        ? "border-rose-400 bg-rose-50/20"
                        : "border-slate-300 focus:border-blue-500"
                    }`}
                  />
                  {errors.firstName && (
                    <p className="text-rose-500 text-[11px] mt-1">
                      {errors.firstName}
                    </p>
                  )}
                </div>

                {/* Last Name */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Last Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => updateField("lastName", e.target.value)}
                    placeholder="e.g. Sharma"
                    className={`w-full rounded-lg border p-2.5 text-xs text-slate-800 focus:outline-hidden ${
                      errors.lastName
                        ? "border-rose-400 bg-rose-50/20"
                        : "border-slate-300 focus:border-blue-500"
                    }`}
                  />
                  {errors.lastName && (
                    <p className="text-rose-500 text-[11px] mt-1">
                      {errors.lastName}
                    </p>
                  )}
                </div>

                {/* Gender */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Gender <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-4 mt-2">
                    {(["Male", "Female", "Others"] as const).map((g) => (
                      <label
                        key={g}
                        className="flex items-center gap-1.5 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name="gender"
                          value={g}
                          checked={formData.gender === g}
                          onChange={() => updateField("gender", g)}
                          className="text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-xs text-slate-700">{g}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Status */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Employment Status <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      updateField("status", e.target.value as any)
                    }
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                {/* Date of Joining */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Date of Joining <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.dateOfJoining}
                    onChange={(e) =>
                      updateField("dateOfJoining", e.target.value)
                    }
                    className={`w-full rounded-lg border p-2.5 text-xs text-slate-800 focus:outline-hidden ${
                      errors.dateOfJoining
                        ? "border-rose-400 bg-rose-50/20"
                        : "border-slate-300 focus:border-blue-500"
                    }`}
                  />
                  {errors.dateOfJoining && (
                    <p className="text-rose-500 text-[11px] mt-1">
                      {errors.dateOfJoining}
                    </p>
                  )}
                </div>

                {/* Email Address */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Official Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    placeholder="rajesh.sharma@company.com"
                    className={`w-full rounded-lg border p-2.5 text-xs text-slate-800 focus:outline-hidden ${
                      errors.email
                        ? "border-rose-400 bg-rose-50/20"
                        : "border-slate-300 focus:border-blue-500"
                    }`}
                  />
                  {errors.email && (
                    <p className="text-rose-500 text-[11px] mt-1">
                      {errors.email}
                    </p>
                  )}
                </div>

                {/* Mobile Number */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Mobile Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={formData.mobileNumber}
                    onChange={(e) =>
                      updateField("mobileNumber", e.target.value)
                    }
                    placeholder="+91 9876543210"
                    className={`w-full rounded-lg border p-2.5 text-xs text-slate-800 focus:outline-hidden ${
                      errors.mobileNumber
                        ? "border-rose-400 bg-rose-50/20"
                        : "border-slate-300 focus:border-blue-500"
                    }`}
                  />
                  {errors.mobileNumber && (
                    <p className="text-rose-500 text-[11px] mt-1">
                      {errors.mobileNumber}
                    </p>
                  )}
                </div>

                {/* Date of Birth */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Date of Birth (Optional)
                  </label>
                  <input
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => updateField("dateOfBirth", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 2: EMPLOYEE POSITION ── */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Briefcase className="h-5 w-5 text-blue-600" />
                  Step 2: Employee Position
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Define organization alignment, hierarchy, and department
                  mapping.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                {/* Legal Entity */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Legal Entity / Company
                  </label>
                  <input
                    type="text"
                    disabled
                    value={companySettings?.companyName || formData.legalEntity}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-600 cursor-not-allowed"
                  />
                </div>

                {/* Department */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Department <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.department}
                    onChange={(e) => updateField("department", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                  >
                    <option value="Technology">Technology</option>
                    <option value="Human Resources">Human Resources</option>
                    <option value="Finance & Accounts">
                      Finance & Accounts
                    </option>
                    <option value="Operations">Operations</option>
                    <option value="Sales & Marketing">Sales & Marketing</option>
                  </select>
                </div>

                {/* Designation */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Designation <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.designation}
                    onChange={(e) => updateField("designation", e.target.value)}
                    placeholder="e.g. Senior Software Engineer"
                    className={`w-full rounded-lg border p-2.5 text-xs text-slate-800 focus:outline-hidden ${
                      errors.designation
                        ? "border-rose-400 bg-rose-50/20"
                        : "border-slate-300 focus:border-blue-500"
                    }`}
                  />
                  {errors.designation && (
                    <p className="text-rose-500 text-[11px] mt-1">
                      {errors.designation}
                    </p>
                  )}
                </div>

                {/* Division */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Division
                  </label>
                  <select
                    value={formData.division}
                    onChange={(e) => updateField("division", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Corporate">Corporate</option>
                    <option value="Support">Support</option>
                  </select>
                </div>

                {/* Location */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Location
                  </label>
                  <select
                    value={formData.location}
                    onChange={(e) => updateField("location", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                  >
                    <option value="Bangalore">Bangalore (HQ)</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Delhi NCR">Delhi NCR</option>
                    <option value="Remote">Remote</option>
                  </select>
                </div>

                {/* Grade */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Grade
                  </label>
                  <select
                    value={formData.grade}
                    onChange={(e) => updateField("grade", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                  >
                    <option value="Level 1">Level 1 - Junior</option>
                    <option value="Level 2">Level 2 - Mid</option>
                    <option value="Level 3">Level 3 - Senior</option>
                    <option value="Level 4">Level 4 - Lead</option>
                  </select>
                </div>

                {/* Employment Type */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Employment Type
                  </label>
                  <select
                    value={formData.employmentType}
                    onChange={(e) =>
                      updateField("employmentType", e.target.value as any)
                    }
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                  >
                    <option value="Permanent">Permanent</option>
                    <option value="Probation">Probation</option>
                    <option value="Contract">Contract</option>
                  </select>
                </div>

                {/* Reporting Manager */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Reporting Manager
                  </label>
                  <input
                    type="text"
                    value={formData.reportingManager}
                    onChange={(e) =>
                      updateField("reportingManager", e.target.value)
                    }
                    placeholder="e.g. Arun Kumar"
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 3: STATUTORY INFORMATION ── */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Shield className="h-5 w-5 text-blue-600" />
                  Step 3: Statutory Information
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure Indian statutory taxation, provident fund, and
                  insurance profiles.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                {/* PAN Number */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Permanent Account Number (PAN)
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    value={formData.pan}
                    onChange={(e) =>
                      updateField("pan", e.target.value.toUpperCase())
                    }
                    placeholder="ABCDE1234F"
                    className={`w-full rounded-lg border p-2.5 text-xs font-mono uppercase text-slate-800 focus:outline-hidden ${
                      errors.pan
                        ? "border-rose-400 bg-rose-50/20"
                        : "border-slate-300 focus:border-blue-500"
                    }`}
                  />
                  {errors.pan && (
                    <p className="text-rose-500 text-[11px] mt-1">
                      {errors.pan}
                    </p>
                  )}
                </div>

                {/* Aadhaar Number */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Aadhaar Number (12 Digits)
                  </label>
                  <input
                    type="text"
                    maxLength={12}
                    value={formData.aadhaar}
                    onChange={(e) =>
                      updateField("aadhaar", e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="123456789012"
                    className={`w-full rounded-lg border p-2.5 text-xs font-mono text-slate-800 focus:outline-hidden ${
                      errors.aadhaar
                        ? "border-rose-400 bg-rose-50/20"
                        : "border-slate-300 focus:border-blue-500"
                    }`}
                  />
                  {errors.aadhaar && (
                    <p className="text-rose-500 text-[11px] mt-1">
                      {errors.aadhaar}
                    </p>
                  )}
                </div>

                {/* UAN Number */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    EPFO Universal Account Number (UAN)
                  </label>
                  <input
                    type="text"
                    maxLength={12}
                    value={formData.uan}
                    onChange={(e) =>
                      updateField("uan", e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="100987654321"
                    className={`w-full rounded-lg border p-2.5 text-xs font-mono text-slate-800 focus:outline-hidden ${
                      errors.uan
                        ? "border-rose-400 bg-rose-50/20"
                        : "border-slate-300 focus:border-blue-500"
                    }`}
                  />
                  {errors.uan && (
                    <p className="text-rose-500 text-[11px] mt-1">
                      {errors.uan}
                    </p>
                  )}
                </div>

                {/* ESI IP Number */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    ESIC IP Number (17 Digits)
                  </label>
                  <input
                    type="text"
                    maxLength={17}
                    value={formData.esiNumber}
                    onChange={(e) =>
                      updateField(
                        "esiNumber",
                        e.target.value.replace(/\D/g, ""),
                      )
                    }
                    placeholder="53000987650000999"
                    className={`w-full rounded-lg border p-2.5 text-xs font-mono text-slate-800 focus:outline-hidden ${
                      errors.esiNumber
                        ? "border-rose-400 bg-rose-50/20"
                        : "border-slate-300 focus:border-blue-500"
                    }`}
                  />
                  {errors.esiNumber && (
                    <p className="text-rose-500 text-[11px] mt-1">
                      {errors.esiNumber}
                    </p>
                  )}
                </div>

                {/* Statutory Checkboxes */}
                <div className="md:col-span-2 pt-2 border-t border-slate-100 flex flex-wrap gap-6">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isPfApplicable}
                      onChange={(e) =>
                        updateField("isPfApplicable", e.target.checked)
                      }
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-xs font-semibold text-slate-800">
                      Include in Provident Fund (EPF/EPS) Scheme
                    </span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isEsiApplicable}
                      onChange={(e) =>
                        updateField("isEsiApplicable", e.target.checked)
                      }
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-xs font-semibold text-slate-800">
                      Include in Employee State Insurance (ESIC) Scheme
                    </span>
                  </label>
                </div>

                {/* Tax Regime */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Income Tax Regime
                  </label>
                  <select
                    value={formData.taxRegime}
                    onChange={(e) =>
                      updateField("taxRegime", e.target.value as any)
                    }
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                  >
                    <option value="new">
                      New Tax Regime (Section 115BAC - Default)
                    </option>
                    <option value="old">
                      Old Tax Regime (With Deductions)
                    </option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 4: PAYMENT MODE ── */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-blue-600" />
                  Step 4: Payment Mode &amp; Banking Details
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure disbursement method and bank account routing.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                {/* Payment Mode */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Payment Mode <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.paymentMode}
                    onChange={(e) =>
                      updateField("paymentMode", e.target.value as any)
                    }
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                  >
                    <option value="Bank Transfer">
                      Bank Transfer (NEFT / RTGS / IMPS)
                    </option>
                    <option value="Cheque">Cheque</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>

                {formData.paymentMode === "Bank Transfer" && (
                  <>
                    {/* Account Holder Name */}
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Bank Account Holder Name
                      </label>
                      <input
                        type="text"
                        value={formData.bankAccountHolderName}
                        onChange={(e) =>
                          updateField("bankAccountHolderName", e.target.value)
                        }
                        placeholder={`${formData.firstName} ${formData.lastName}`}
                        className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                      />
                    </div>

                    {/* Bank Name */}
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Bank Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.bankName}
                        onChange={(e) =>
                          updateField("bankName", e.target.value)
                        }
                        placeholder="e.g. HDFC Bank, ICICI Bank, SBI"
                        className={`w-full rounded-lg border p-2.5 text-xs text-slate-800 focus:outline-hidden ${
                          errors.bankName
                            ? "border-rose-400 bg-rose-50/20"
                            : "border-slate-300 focus:border-blue-500"
                        }`}
                      />
                      {errors.bankName && (
                        <p className="text-rose-500 text-[11px] mt-1">
                          {errors.bankName}
                        </p>
                      )}
                    </div>

                    {/* IFSC Code */}
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Bank IFSC Code <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        maxLength={11}
                        value={formData.ifscCode}
                        onChange={(e) =>
                          updateField("ifscCode", e.target.value.toUpperCase())
                        }
                        placeholder="HDFC0001234"
                        className={`w-full rounded-lg border p-2.5 text-xs font-mono uppercase text-slate-800 focus:outline-hidden ${
                          errors.ifscCode
                            ? "border-rose-400 bg-rose-50/20"
                            : "border-slate-300 focus:border-blue-500"
                        }`}
                      />
                      {errors.ifscCode && (
                        <p className="text-rose-500 text-[11px] mt-1">
                          {errors.ifscCode}
                        </p>
                      )}
                    </div>

                    {/* Account Number */}
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Account Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="password"
                        value={formData.accountNumber}
                        onChange={(e) =>
                          updateField(
                            "accountNumber",
                            e.target.value.replace(/\D/g, ""),
                          )
                        }
                        placeholder="••••••••••••"
                        className={`w-full rounded-lg border p-2.5 text-xs font-mono text-slate-800 focus:outline-hidden ${
                          errors.accountNumber
                            ? "border-rose-400 bg-rose-50/20"
                            : "border-slate-300 focus:border-blue-500"
                        }`}
                      />
                      {errors.accountNumber && (
                        <p className="text-rose-500 text-[11px] mt-1">
                          {errors.accountNumber}
                        </p>
                      )}
                    </div>

                    {/* Confirm Account Number */}
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Confirm Account Number{" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.confirmAccountNumber}
                        onChange={(e) =>
                          updateField(
                            "confirmAccountNumber",
                            e.target.value.replace(/\D/g, ""),
                          )
                        }
                        placeholder="Re-enter Account Number"
                        className={`w-full rounded-lg border p-2.5 text-xs font-mono text-slate-800 focus:outline-hidden ${
                          errors.confirmAccountNumber
                            ? "border-rose-400 bg-rose-50/20"
                            : "border-slate-300 focus:border-blue-500"
                        }`}
                      />
                      {errors.confirmAccountNumber && (
                        <p className="text-rose-500 text-[11px] mt-1">
                          {errors.confirmAccountNumber}
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Stepper Footer Controls */}
          <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              {currentStep > 1 && (
                <button
                  type="button"
                  onClick={handlePrevious}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Previous
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/admin/employee/main/directory"
                className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
              >
                Cancel
              </Link>

              {currentStep < 4 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition shadow-xs"
                >
                  Next Step <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleSubmit}
                  className="flex items-center gap-1.5 px-6 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition shadow-xs disabled:bg-emerald-400"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  Create Employee
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
