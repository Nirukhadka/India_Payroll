"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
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
  employmentStatus: "Confirmed" | "Consultant" | "Probation";
  referredBy: string;
  allowEmployeeFillInfo: boolean;
  probationPeriodDays: string;
  confirmationDate: string;
  emergencyContactName: string;
  emergencyContactNumber: string;
  fathersName: string;
  spouseName: string;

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
  pfNumber: string;
  isEsiApplicable: boolean;
  includeLwf: boolean;
  pfExcessContribution: "within_ceiling" | "above_ceiling";
  taxRegime: "new" | "old";

  // Step 4: Payment Mode
  paymentMode: "Bank Transfer" | "Cash" | "Cheque" | "Demand Draft";
  bankBranch: string;
  ddPayableAt: string;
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
  employmentStatus: "Confirmed",
  referredBy: "",
  allowEmployeeFillInfo: false,
  probationPeriodDays: "",
  confirmationDate: "",
  emergencyContactName: "",
  emergencyContactNumber: "",
  fathersName: "",
  spouseName: "",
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
  pfNumber: "",
  isEsiApplicable: false,
  includeLwf: false,
  pfExcessContribution: "within_ceiling",
  taxRegime: "new",

  paymentMode: "Bank Transfer",
  bankBranch: "",
  ddPayableAt: "",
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
  const workspaceEmployees = useQuery(
    api.employees.list,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId } : "skip",
  );
  const [managerOpen, setManagerOpen] = useState(false);
  const [managerSearch, setManagerSearch] = useState("");

  // Auto-generate employee number only when an auto series is selected (not Manual Entry)
  useEffect(() => {
    if (
      formData.employeeNumberSeries &&
      formData.employeeNumberSeries !== "Manual Entry" &&
      !formData.employeeNo
    ) {
      const randomDigits = Math.floor(1000 + Math.random() * 9000);
      setFormData((prev) => ({
        ...prev,
        employeeNo: `${prev.employeeNumberSeries}-${randomDigits}`,
      }));
    }
  }, [formData.employeeNumberSeries]);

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
      if (formData.dateOfBirth.trim()) {
        const dob = new Date(formData.dateOfBirth);
        if (Number.isNaN(dob.getTime()) || dob > new Date()) {
          errs.dateOfBirth = "Date of Birth must be a valid past date.";
        }
      }
      if (formData.aadhaar.trim()) {
        const cleanAadhaar = formData.aadhaar.replace(/\D/g, "");
        if (cleanAadhaar.length !== 12) {
          errs.aadhaar = "Aadhaar number must be exactly 12 digits.";
        }
      }
      if (formData.probationPeriodDays.trim() && !/^\d+$/.test(formData.probationPeriodDays.trim())) {
        errs.probationPeriodDays = "Probation period must be a non-negative number of days.";
      }
      if (formData.confirmationDate.trim() && formData.dateOfJoining.trim()) {
        if (formData.confirmationDate < formData.dateOfJoining) {
          errs.confirmationDate = "Confirmation Date cannot precede Date of Joining.";
        }
      }
      if (formData.emergencyContactName.trim() && /^\d+$/.test(formData.emergencyContactName.trim())) {
        errs.emergencyContactName = "Emergency Contact Name cannot be numeric-only.";
      }
      if (formData.emergencyContactNumber.trim()) {
        const cleanEmerg = formData.emergencyContactNumber.replace(/\D/g, "");
        if (cleanEmerg.length < 10 || cleanEmerg.length > 12) {
          errs.emergencyContactNumber = "Emergency Contact Number must be 10 to 12 digits.";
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
      if (!formData.paymentMode) {
        errs.paymentMode = "Payment Type is required.";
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
        division: formData.division.trim() || undefined,
        costCenter: formData.costCenter.trim() || undefined,
        grade: formData.grade.trim() || undefined,
        location: formData.location.trim() || undefined,
        reportingManagerId: workspaceEmployees?.some((e) => e._id === formData.reportingManager)
          ? (formData.reportingManager as Id<"employees">)
          : undefined,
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
        pfMemberId: formData.pfNumber.trim() || undefined,
        isEsiMember: formData.isEsiApplicable,
        includeLwf: formData.includeLwf,
        pfExcessContribution: formData.pfExcessContribution,
        dateOfBirth: formData.dateOfBirth.trim() || undefined,
        aadhaarNumber: formData.aadhaar.trim() || undefined,
        gender: formData.gender,
        employmentStatus: formData.employmentStatus,
        referredBy: formData.referredBy.trim() || undefined,
        allowEmployeeFillInfo: formData.allowEmployeeFillInfo,
        probationPeriodDays: formData.probationPeriodDays.trim() || undefined,
        confirmationDate: formData.confirmationDate.trim() || undefined,
        emergencyContactName: formData.emergencyContactName.trim() || undefined,
        emergencyContactNumber: formData.emergencyContactNumber.trim() || undefined,
        fathersName: formData.fathersName.trim() || undefined,
        spouseName: formData.spouseName.trim() || undefined,
        paymentMode: formData.paymentMode,
        bankBranch: formData.bankBranch.trim() || undefined,
        ddPayableAt: formData.ddPayableAt.trim() || undefined,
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
      const raw =
        err instanceof Error ? err.message : "Failed to create employee";
      if (raw.toLowerCase().includes("email already exists")) {
        const friendly =
          "An employee with this email already exists. Please use a different email address.";
        setErrors((prev) => ({ ...prev, email: friendly }));
        toast.error(friendly);
      } else {
        toast.error(raw);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (createdEmployee) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-white text-slate-800">
        <EmployeeHeader
          currentCategory="admin"
          currentPageTitle="Add Employee"
        />
        <div className="w-full px-6 py-6">
          <h1 className="text-lg font-bold text-slate-900">Add Employee</h1>
          <p className="mt-1 text-xs text-slate-600">
            New Employee added successfully!
          </p>

          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3">
            {/* Left 2/3: Employee Summary Table + Action Bar */}
            <div className="lg:col-span-2">
              <h2 className="mb-2 text-base font-bold text-slate-900">
                {createdEmployee.name}
              </h2>
              <div className="overflow-hidden rounded border border-slate-200 text-xs">
                <div className="grid grid-cols-2 border-b border-slate-100">
                  <div className="flex border-r border-slate-100 px-3 py-2">
                    <span className="w-36 shrink-0 text-right text-slate-500 pr-3">
                      EmployeeNo
                    </span>
                    <span className="font-medium text-slate-800">
                      {createdEmployee.empNo}
                    </span>
                  </div>
                  <div className="flex px-3 py-2">
                    <span className="w-36 shrink-0 text-right text-slate-500 pr-3">
                      DOJ
                    </span>
                    <span className="font-medium text-slate-800">
                      {formData.dateOfJoining || "—"}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 border-b border-slate-100 bg-slate-50/50">
                  <div className="flex border-r border-slate-100 px-3 py-2">
                    <span className="w-36 shrink-0 text-right text-slate-500 pr-3">
                      Status
                    </span>
                    <span className="font-medium text-slate-800">
                      {formData.employmentStatus || "Confirmed"}
                    </span>
                  </div>
                  <div className="flex px-3 py-2">
                    <span className="w-36 shrink-0 text-right text-slate-500 pr-3">
                      DOB
                    </span>
                    <span className="font-medium text-slate-800">
                      {formData.dateOfBirth || "—"}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 border-b border-slate-100">
                  <div className="flex border-r border-slate-100 px-3 py-2">
                    <span className="w-36 shrink-0 text-right text-slate-500 pr-3">
                      Location
                    </span>
                    <span className="font-medium text-slate-800">
                      {formData.location || "—"}
                    </span>
                  </div>
                  <div className="flex px-3 py-2">
                    <span className="w-36 shrink-0 text-right text-slate-500 pr-3">
                      Department
                    </span>
                    <span className="font-medium text-slate-800">
                      {formData.department || "—"}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 border-b border-slate-100 bg-slate-50/50">
                  <div className="flex border-r border-slate-100 px-3 py-2">
                    <span className="w-36 shrink-0 text-right text-slate-500 pr-3">
                      Designation
                    </span>
                    <span className="font-medium text-slate-800">
                      {formData.designation || "—"}
                    </span>
                  </div>
                  <div className="flex px-3 py-2">
                    <span className="w-36 shrink-0 text-right text-slate-500 pr-3" />
                    <span />
                  </div>
                </div>
                <div className="grid grid-cols-2">
                  <div className="flex border-r border-slate-100 px-3 py-2">
                    <span className="w-36 shrink-0 text-right text-slate-500 pr-3">
                      Probation Period
                    </span>
                    <span className="font-medium text-slate-800">
                      {formData.probationPeriodDays || ""}
                    </span>
                  </div>
                  <div className="flex px-3 py-2">
                    <span className="w-36 shrink-0 text-right text-slate-500 pr-3">
                      Confirmation Date
                    </span>
                    <span className="font-medium text-slate-800">
                      {formData.confirmationDate || ""}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-2 rounded bg-[#d9edf7] px-4 py-3">
                <button
                  type="button"
                  onClick={() => {
                    setCreatedEmployee(null);
                    setFormData(INITIAL_FORM);
                    setCurrentStep(1);
                  }}
                  className="rounded border border-blue-600 bg-white px-3.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
                >
                  Add Another Employee
                </button>
                <Link
                  href={`/admin/employee/information/profile?employeeId=${createdEmployee.id}`}
                  className="rounded border border-blue-600 bg-white px-3.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
                >
                  View Profile
                </Link>
                <Link
                  href="/admin/employee/main/directory"
                  className="rounded border border-blue-600 bg-white px-3.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
                >
                  Close
                </Link>
              </div>
            </div>

            {/* Right 1/3: Related Actions */}
            <div>
              <h3 className="text-sm font-bold text-slate-800 underline underline-offset-4">
                Related Actions
              </h3>
              <ul className="mt-3 space-y-2 text-xs">
                <li>
                  <Link
                    href={`/admin/payroll/inputs/salary-revision?employeeId=${createdEmployee.id}`}
                    className="text-blue-600 hover:underline"
                  >
                    Add Salary
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-white text-slate-800">
      <EmployeeHeader currentCategory="admin" currentPageTitle="Add Employee" />

      <div className="w-full px-6 py-4">
        {/* Stepper Progress Indicator matching greytHR */}
        <div className="mb-6 py-2">
          <div className="flex items-center justify-between">
            {STEPS.map((step, idx) => {
              const isCurrent = currentStep === step.id;
              const isDone = currentStep > step.id;
              const labels = [
                "BASIC INFORMATION",
                "EMPLOYEE POSITION",
                "STATUTORY INFO",
                "PAYMENT MODE",
              ];

              return (
                <div key={step.id} className="relative flex flex-1 flex-col items-center">
                  {idx < STEPS.length - 1 && (
                    <div
                      className={`absolute left-1/2 top-2.5 h-[2px] w-full ${
                        isDone ? "bg-emerald-500" : "bg-slate-200"
                      }`}
                    />
                  )}
                  <div
                    className={`relative z-10 h-5 w-5 rounded-full border-2 ${
                      isCurrent
                        ? "border-emerald-600 bg-emerald-600"
                        : isDone
                          ? "border-emerald-500 bg-emerald-200"
                          : "border-slate-300 bg-white"
                    }`}
                  />
                  <span
                    className={`mt-2 text-[11px] font-semibold tracking-wide ${
                      isCurrent ? "text-[#1e50a2]" : "text-slate-500"
                    }`}
                  >
                    {labels[idx]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Form Body Container */}
        <div className="bg-white py-4">
          {/* ── STEP 1: BASIC INFORMATION ── */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <h3 className="text-sm font-semibold text-slate-800">
                Step 1: Basic Information
              </h3>

              <div className="grid grid-cols-1 gap-x-16 gap-y-4 md:grid-cols-2 text-xs">
                {/* Left Column */}
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <label className="w-40 shrink-0 text-right text-slate-600">Employee Number Series</label>
                    <select
                      value={formData.employeeNumberSeries}
                      onChange={(e) => updateField("employeeNumberSeries", e.target.value)}
                      className="w-56 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                    >
                      <option value="">---Select---</option>
                      <option value="Manual Entry">Manual Entry</option>
                      <option value="EMP">Permanent Employees</option>
                      <option value="TECH">Temporary Employees</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="w-40 shrink-0 text-right text-slate-600">Employee No</label>
                    <div className="w-56">
                      <input
                        type="text"
                        value={formData.employeeNo}
                        onChange={(e) => updateField("employeeNo", e.target.value)}
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                      />
                      {errors.employeeNo && <p className="mt-1 text-[11px] text-rose-500">{errors.employeeNo}</p>}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="w-40 shrink-0 text-right text-slate-600">Name</label>
                    <div className="w-56">
                      <input
                        type="text"
                        value={[formData.firstName, formData.lastName].filter(Boolean).join(" ")}
                        onChange={(e) => {
                          const parts = e.target.value.trimStart().split(/\s+/);
                          updateField("firstName", parts[0] ?? "");
                          updateField("lastName", parts.slice(1).join(" "));
                        }}
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                      />
                      {(errors.firstName || errors.lastName) && <p className="mt-1 text-[11px] text-rose-500">{errors.firstName || errors.lastName}</p>}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="w-40 shrink-0 text-right text-slate-600">Date Of Birth</label>
                    <input
                      type="date"
                      value={formData.dateOfBirth}
                      onChange={(e) => updateField("dateOfBirth", e.target.value)}
                      className="w-36 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="w-40 shrink-0 text-right text-slate-600">Aadhaar Number</label>
                    <input
                      type="text"
                      value={formData.aadhaar}
                      onChange={(e) => updateField("aadhaar", e.target.value)}
                      className="w-56 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="w-40 shrink-0 text-right text-slate-600">Gender</label>
                    <div className="flex items-center gap-4">
                      {(["Male", "Female", "Others"] as const).map((g) => (
                        <label key={g} className="flex items-center gap-1.5 text-slate-700">
                          <input
                            type="radio"
                            name="gender"
                            checked={formData.gender === g}
                            onChange={() => updateField("gender", g)}
                          />
                          {g}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="w-40 shrink-0 text-right text-slate-600">Reporting Manager</label>
                    <div className="relative w-56">
                      <div className="flex items-center justify-between rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800">
                        <button
                          type="button"
                          onClick={() => setManagerOpen((o) => !o)}
                          className="flex-1 truncate text-left"
                        >
                          {(() => {
                            const m = (workspaceEmployees ?? []).find(
                              (e) => e._id === formData.reportingManager,
                            );
                            if (m) {
                              return `${m.firstName} ${m.lastName} [${m.employeeIdNumber ?? m._id.slice(-6).toUpperCase()}]`;
                            }
                            return formData.reportingManager || "Select Reporting Manager";
                          })()}
                        </button>
                        {formData.reportingManager && (
                          <button
                            type="button"
                            onClick={() => updateField("reportingManager", "")}
                            className="ml-1 text-slate-400 hover:text-slate-700"
                            title="Clear"
                          >
                            ×
                          </button>
                        )}
                      </div>
                      {managerOpen && (
                        <div className="absolute left-0 top-full z-30 mt-1 w-full rounded border border-slate-300 bg-white shadow-lg">
                          <div className="border-b border-slate-200 p-1.5">
                            <input
                              type="text"
                              autoFocus
                              value={managerSearch}
                              onChange={(e) => setManagerSearch(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Escape") setManagerOpen(false);
                              }}
                              placeholder="Search name or ID..."
                              className="w-full rounded border border-slate-200 px-2 py-1 text-xs focus:border-blue-500 focus:outline-hidden"
                            />
                          </div>
                          <div className="max-h-44 overflow-y-auto py-1">
                            {(workspaceEmployees ?? [])
                              .filter((emp) => {
                                const q = managerSearch.trim().toLowerCase();
                                if (!q) return true;
                                const full = `${emp.firstName} ${emp.lastName}`.toLowerCase();
                                const idStr = (emp.employeeIdNumber ?? "").toLowerCase();
                                return full.includes(q) || idStr.includes(q);
                              })
                              .map((emp) => {
                                const label = `${emp.firstName} ${emp.lastName} [${emp.employeeIdNumber ?? emp._id.slice(-6).toUpperCase()}]`;
                                return (
                                  <button
                                    key={emp._id}
                                    type="button"
                                    onClick={() => {
                                      updateField("reportingManager", emp._id);
                                      setManagerOpen(false);
                                      setManagerSearch("");
                                    }}
                                    className="block w-full px-3 py-1.5 text-left text-xs text-slate-700 hover:bg-blue-50"
                                  >
                                    {label}
                                  </button>
                                );
                              })}
                            {(workspaceEmployees ?? []).length === 0 && (
                              <div className="px-3 py-2 text-xs text-slate-400">
                                No employees found
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="w-40 shrink-0 text-right text-slate-600">Status</label>
                    <select
                      value={formData.employmentStatus}
                      onChange={(e) => updateField("employmentStatus", e.target.value as "Confirmed" | "Consultant" | "Probation")}
                      className="w-56 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                    >
                      <option value="Confirmed">Confirmed</option>
                      <option value="Consultant">Consultant</option>
                      <option value="Probation">Probation</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="w-40 shrink-0 text-right text-slate-600">Date Of Joining</label>
                    <div className="w-36">
                      <input
                        type="date"
                        value={formData.dateOfJoining}
                        onChange={(e) => updateField("dateOfJoining", e.target.value)}
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                      />
                      {errors.dateOfJoining && <p className="mt-1 text-[11px] text-rose-500">{errors.dateOfJoining}</p>}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="w-40 shrink-0 text-right text-slate-600">Referred By</label>
                    <input
                      type="text"
                      value={formData.referredBy}
                      onChange={(e) => updateField("referredBy", e.target.value)}
                      className="w-56 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="w-40 shrink-0" />
                    <label className="flex items-center gap-2 text-slate-700">
                      <input
                        type="checkbox"
                        checked={formData.allowEmployeeFillInfo}
                        onChange={(e) => updateField("allowEmployeeFillInfo", e.target.checked)}
                      />
                      Allow the employee to fill in their information
                    </label>
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <label className="w-44 shrink-0 text-right text-slate-600">Probation Period</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        value={formData.probationPeriodDays}
                        onChange={(e) => updateField("probationPeriodDays", e.target.value)}
                        className="w-24 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                      />
                      <span className="text-slate-600">Days</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="w-44 shrink-0 text-right text-slate-600">Confirmation Date</label>
                    <input
                      type="date"
                      value={formData.confirmationDate}
                      onChange={(e) => updateField("confirmationDate", e.target.value)}
                      className="w-36 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="w-44 shrink-0 text-right text-slate-600">Email</label>
                    <div className="w-56">
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => updateField("email", e.target.value)}
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                      />
                      {errors.email && <p className="mt-1 text-[11px] text-rose-500">{errors.email}</p>}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="w-44 shrink-0 text-right text-slate-600">Mobile Number</label>
                    <input
                      type="tel"
                      value={formData.mobileNumber}
                      onChange={(e) => updateField("mobileNumber", e.target.value)}
                      className="w-56 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="w-44 shrink-0 text-right text-slate-600">Emergency Contact Name</label>
                    <input
                      type="text"
                      value={formData.emergencyContactName}
                      onChange={(e) => updateField("emergencyContactName", e.target.value)}
                      className="w-56 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="w-44 shrink-0 text-right text-slate-600">Emergency Contact Number</label>
                    <input
                      type="tel"
                      value={formData.emergencyContactNumber}
                      onChange={(e) => updateField("emergencyContactNumber", e.target.value)}
                      className="w-56 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="w-44 shrink-0 text-right text-slate-600">Father's name</label>
                    <input
                      type="text"
                      value={formData.fathersName}
                      onChange={(e) => updateField("fathersName", e.target.value)}
                      className="w-56 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="w-44 shrink-0 text-right text-slate-600">Spouse Name</label>
                    <input
                      type="text"
                      value={formData.spouseName}
                      onChange={(e) => updateField("spouseName", e.target.value)}
                      className="w-56 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 2: EMPLOYEE POSITION ── */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <h3 className="text-sm font-semibold text-slate-800">
                Step 2: Employee Position
              </h3>

              <div className="max-w-xl space-y-4 text-xs">
                {(
                  [
                    {
                      key: "division" as const,
                      label: "Division",
                      placeholder: "Select Division",
                      options: ["Engineering", "Product", "Sales", "Operations", "Corporate"],
                    },
                    {
                      key: "costCenter" as const,
                      label: "Cost Center",
                      placeholder: "Select Cost Center",
                      options: ["General", "R&D", "Operations", "Sales & Marketing"],
                    },
                    {
                      key: "grade" as const,
                      label: "Grade",
                      placeholder: "Select Grade",
                      options: ["Level 1", "Level 2", "Level 3", "Senior", "Lead", "Manager"],
                    },
                    {
                      key: "designation" as const,
                      label: "Designation",
                      placeholder: "Select Designation",
                      options: [
                        "AI Implementation Engineer",
                        "Career Counsellor",
                        "Digital Marketing Executive",
                        "Director",
                        "Graphic Designer",
                        "Software Engineer",
                      ],
                    },
                    {
                      key: "location" as const,
                      label: "Location",
                      placeholder: "Select Location",
                      options: ["Bangalore", "Bellary", "Bidar", "Calicut", "Chennai"],
                    },
                    {
                      key: "department" as const,
                      label: "Department",
                      placeholder: "Select Department",
                      options: [
                        "AI",
                        "Administration",
                        "Human Resources",
                        "Human Resources - Placements",
                        "Management",
                        "Technology",
                      ],
                    },
                  ] as const
                ).map((field) => (
                  <div key={field.key} className="flex items-center gap-4">
                    <label className="w-36 shrink-0 text-right text-slate-600">
                      {field.label}
                    </label>
                    <div className="flex items-center gap-2">
                      <select
                        value={formData[field.key]}
                        onChange={(e) => updateField(field.key, e.target.value)}
                        className="w-64 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                      >
                        <option value="">{field.placeholder}</option>
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <Link
                        href={`/admin/employee/setup?section=${encodeURIComponent(field.label)}`}
                        title={`Manage ${field.label}`}
                        className="text-slate-500 hover:text-blue-600"
                      >
                        ✎
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── STEP 3: STATUTORY INFO ── */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <h3 className="text-base font-bold text-slate-900">
                Step 3: Statutory Info
              </h3>

              <div className="space-y-4 text-xs">
                {/* PAN Number */}
                <div className="flex items-center gap-4">
                  <label className="w-36 shrink-0 text-right text-slate-600">
                    PAN Number
                  </label>
                  <div>
                    <input
                      type="text"
                      maxLength={10}
                      value={formData.pan}
                      onChange={(e) =>
                        updateField("pan", e.target.value.toUpperCase())
                      }
                      className={`w-64 rounded border bg-white px-2.5 py-1.5 text-xs uppercase text-slate-800 focus:outline-hidden ${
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
                </div>

                {/* Include PF / Include ESI / Include LWF */}
                <div className="flex items-center justify-between max-w-4xl pl-40 py-1">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={formData.isPfApplicable}
                      onChange={(e) =>
                        updateField("isPfApplicable", e.target.checked)
                      }
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>Include PF</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={formData.isEsiApplicable}
                      onChange={(e) =>
                        updateField("isEsiApplicable", e.target.checked)
                      }
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>Include ESI</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={formData.includeLwf}
                      onChange={(e) =>
                        updateField("includeLwf", e.target.checked)
                      }
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>Include LWF</span>
                  </label>
                </div>

                {/* PF Number */}
                {formData.isPfApplicable && (
                  <div className="flex items-start gap-4">
                    <label className="w-36 shrink-0 text-right text-slate-600 pt-1.5">
                      PF Number
                    </label>
                    <div>
                      <input
                        type="text"
                        value={formData.pfNumber}
                        onChange={(e) =>
                          updateField("pfNumber", e.target.value.toUpperCase())
                        }
                        placeholder="__/___/_______/___/_______"
                        className="w-64 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                      />
                      <p className="mt-1.5 max-w-xs text-[11px] leading-relaxed text-slate-400">
                        Format : (Region Code/Office Code/Est Code/Extn No/Member
                        Acc No) Example HR/FBD/0003256/000/0000125.
                      </p>
                    </div>
                  </div>
                )}

                {/* UAN Number */}
                {formData.isPfApplicable && (
                  <div className="flex items-center gap-4">
                    <label className="w-36 shrink-0 text-right text-slate-600">
                      UAN Number
                    </label>
                    <div>
                      <input
                        type="text"
                        maxLength={12}
                        value={formData.uan}
                        onChange={(e) =>
                          updateField("uan", e.target.value.replace(/\D/g, ""))
                        }
                        className={`w-64 rounded border bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:outline-hidden ${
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
                  </div>
                )}

                {/* PF Excess Contribution */}
                {formData.isPfApplicable && (
                  <div className="flex items-start gap-4 pt-1">
                    <label className="w-36 shrink-0 text-right text-slate-600 pt-0.5">
                      PF Excess Contribution
                    </label>
                    <div className="space-y-2 text-slate-700">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="pfExcessContribution"
                          value="within_ceiling"
                          checked={
                            formData.pfExcessContribution === "within_ceiling"
                          }
                          onChange={() =>
                            updateField("pfExcessContribution", "within_ceiling")
                          }
                          className="text-blue-600 focus:ring-blue-500"
                        />
                        <span>
                          Employee &amp; Employer contribution - 12% with in
                          wage ceiling (Max Rs.3000)
                        </span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="pfExcessContribution"
                          value="above_ceiling"
                          checked={
                            formData.pfExcessContribution === "above_ceiling"
                          }
                          onChange={() =>
                            updateField("pfExcessContribution", "above_ceiling")
                          }
                          className="text-blue-600 focus:ring-blue-500"
                        />
                        <span>
                          Employee contribution - 12% over and above wage
                          ceiling (In excess to Rs.3000)
                        </span>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── STEP 4: PAYMENT MODE ── */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <h3 className="text-base font-bold text-slate-900">
                Step 4: Payment Mode
              </h3>
              <div className="space-y-4 text-xs">
                <div className="flex items-center gap-4">
                  <label className="w-36 shrink-0 text-right text-slate-600">
                    Payment Type
                  </label>
                  <div>
                    <select
                      value={formData.paymentMode}
                      onChange={(e) => updateField("paymentMode", e.target.value as any)}
                      className="w-64 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden"
                    >
                      <option value="">---Select---</option>
                      <option value="Cash">Cash</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Demand Draft">Demand Draft</option>
                    </select>
                    {errors.paymentMode && (
                      <p className="text-rose-500 text-[11px] mt-1">{errors.paymentMode}</p>
                    )}
                  </div>
                  {(formData.paymentMode === "Bank Transfer" || formData.paymentMode === "Demand Draft") && (
                    <>
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-slate-700">
                          Bank Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.bankName}
                          onChange={(e) => updateField("bankName", e.target.value)}
                          placeholder="Enter Bank Name"
                          className="w-full rounded border border-slate-300 px-3 py-1.5 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-slate-700">
                          Bank Branch
                        </label>
                        <input
                          type="text"
                          value={formData.bankBranch}
                          onChange={(e) => updateField("bankBranch", e.target.value)}
                          placeholder="Enter Bank Branch"
                          className="w-full rounded border border-slate-300 px-3 py-1.5 text-xs"
                        />
                      </div>
                    </>
                  )}
                  {formData.paymentMode === "Bank Transfer" && (
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-700">
                        Account Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.accountNumber}
                        onChange={(e) => updateField("accountNumber", e.target.value)}
                        placeholder="Enter Account Number"
                        className="w-full rounded border border-slate-300 px-3 py-1.5 text-xs"
                      />
                    </div>
                  )}
                  {formData.paymentMode === "Demand Draft" && (
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-700">
                        DD Payable At <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.ddPayableAt}
                        onChange={(e) => updateField("ddPayableAt", e.target.value)}
                        placeholder="Enter DD Payable At"
                        className="w-full rounded border border-slate-300 px-3 py-1.5 text-xs"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Stepper Footer Controls */}
          <div className="-mx-6 mt-8 flex items-center gap-2 border-t border-slate-200 bg-[#eef5fc] px-6 py-2.5">
            <button
              type="button"
              disabled={currentStep === 1}
              onClick={handlePrevious}
              className="flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Previous
            </button>

            {currentStep < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="flex items-center gap-1.5 rounded border border-blue-600 bg-white px-3.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
              >
                Next <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled
                  className="flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-400 opacity-60 cursor-not-allowed"
                >
                  Next <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleSubmit}
                  className="flex items-center gap-1.5 rounded bg-[#2563eb] px-4 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  Submit
                </button>
              </>
            )}

              <Link
                href="/admin/employee/main/directory"
                className="rounded border border-blue-600 bg-white px-3.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
              >
                Cancel
              </Link>
            </div>
          </div>
        </div>
      </div>
  );
}
