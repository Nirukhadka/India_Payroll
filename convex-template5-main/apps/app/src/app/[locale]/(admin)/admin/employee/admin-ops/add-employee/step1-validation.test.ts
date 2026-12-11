import { describe, expect, test } from "bun:test";

function validateStep1Fields(data: {
  firstName: string;
  email: string;
  mobileNumber: string;
  dateOfBirth: string;
  aadhaar: string;
  probationPeriodDays: string;
  dateOfJoining: string;
  confirmationDate: string;
  emergencyContactName: string;
  emergencyContactNumber: string;
}) {
  const errs: Record<string, string> = {};
  if (!data.firstName.trim()) errs.firstName = "First name is required.";
  if (!data.email.trim()) errs.email = "Email is required.";
  if (data.mobileNumber.trim()) {
    const cleanPhone = data.mobileNumber.replace(/\D/g, "");
    if (cleanPhone.length < 10 || cleanPhone.length > 12) {
      errs.mobileNumber = "Mobile number must be 10 to 12 digits.";
    }
  }
  if (data.dateOfBirth.trim()) {
    const dob = new Date(data.dateOfBirth);
    if (Number.isNaN(dob.getTime()) || dob > new Date()) {
      errs.dateOfBirth = "Date of Birth must be a valid past date.";
    }
  }
  if (data.aadhaar.trim()) {
    const cleanAadhaar = data.aadhaar.replace(/\D/g, "");
    if (cleanAadhaar.length !== 12) {
      errs.aadhaar = "Aadhaar number must be exactly 12 digits.";
    }
  }
  if (data.probationPeriodDays.trim() && !/^\d+$/.test(data.probationPeriodDays.trim())) {
    errs.probationPeriodDays = "Probation period must be a non-negative number of days.";
  }
  if (data.confirmationDate.trim() && data.dateOfJoining.trim()) {
    if (data.confirmationDate < data.dateOfJoining) {
      errs.confirmationDate = "Confirmation Date cannot precede Date of Joining.";
    }
  }
  if (data.emergencyContactName.trim() && /^\d+$/.test(data.emergencyContactName.trim())) {
    errs.emergencyContactName = "Emergency Contact Name cannot be numeric-only.";
  }
  if (data.emergencyContactNumber.trim()) {
    const cleanEmerg = data.emergencyContactNumber.replace(/\D/g, "");
    if (cleanEmerg.length < 10 || cleanEmerg.length > 12) {
      errs.emergencyContactNumber = "Emergency Contact Number must be 10 to 12 digits.";
    }
  }
  return errs;
}

describe("Add Employee Step 1 Data Integrity Validation", () => {
  const validBase = {
    firstName: "Nirmala",
    email: "nirmala@test.com",
    mobileNumber: "9876543210",
    dateOfBirth: "2004-04-02",
    aadhaar: "256425645256",
    probationPeriodDays: "30",
    dateOfJoining: "2026-12-09",
    confirmationDate: "2027-01-08",
    emergencyContactName: "Sita Khadka",
    emergencyContactNumber: "9876543211",
  };

  test("1. Accepts single-word, two-word, and three-word names", () => {
    expect(validateStep1Fields({ ...validBase, firstName: "Nirmala" })).toEqual({});
    expect(validateStep1Fields({ ...validBase, firstName: "Nirmala Khadka" })).toEqual({});
    expect(validateStep1Fields({ ...validBase, firstName: "Nirmala Kumari Khadka" })).toEqual({});
  });

  test("2. Rejects incomplete mobile number and numeric-only emergency contact name", () => {
    const errs = validateStep1Fields({
      ...validBase,
      mobileNumber: "250175562",
      emergencyContactName: "252525252",
    });
    expect(errs.mobileNumber).toBeDefined();
    expect(errs.emergencyContactName).toBeDefined();
  });

  test("3. Rejects Confirmation Date preceding Date of Joining and future DOB", () => {
    const errs = validateStep1Fields({
      ...validBase,
      confirmationDate: "2026-06-08",
      dateOfBirth: "2099-01-01",
    });
    expect(errs.confirmationDate).toBeDefined();
    expect(errs.dateOfBirth).toBeDefined();
  });
});
