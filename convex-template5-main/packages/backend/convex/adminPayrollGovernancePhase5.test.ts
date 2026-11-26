import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules: Record<string, () => Promise<unknown>> = {
  "./payrollGovernance.ts": () => import("./payrollGovernance"),
  "./payrollLifecycle.ts": () => import("./payrollLifecycle"),
  "./payroll.ts": () => import("./payroll"),
  "./employees.ts": () => import("./employees"),
  "./orgs.ts": () => import("./orgs"),
  "./schema.ts": () => import("./schema"),
  "./auditLog.ts": () => import("./auditLog"),
  "./audit.ts": () => import("./audit"),
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./_generated/server.js": () => import("./_generated/server.js"),
};

describe("Admin Phase 5: Payroll Governance & Inputs Suite", () => {
  it("enforces input creation, lock governance, validation checks and audit logging", async () => {
    const t = convexTest(schema, modules);
    const now = Date.now();

    // 1. Setup Admin user and workspace
    const adminUser = await t.run(async (ctx) => {
      return await ctx.db.insert("users", {
        name: "Admin Officer",
        email: "payroll-admin@indiapay.test",
      });
    });

    const foreignUser = await t.run(async (ctx) => {
      return await ctx.db.insert("users", {
        name: "Foreign User",
        email: "foreign@other.test",
      });
    });

    const workspaceId = await t.run(async (ctx) => {
      return await ctx.db.insert("workspaces", {
        name: "IndiaPay Dev",
        ownerId: adminUser,
        createdAt: now,
      });
    });

    await t.run(async (ctx) => {
      await ctx.db.insert("members", {
        workspaceId,
        userId: adminUser,
        role: "admin",
        createdAt: now,
      });
    });

    const empId = await t.run(async (ctx) => {
      return await ctx.db.insert("employees", {
        workspaceId,
        firstName: "Vikram",
        lastName: "Malhotra",
        email: "vikram@indiapay.test",
        status: "active",
        createdAt: now,
        updatedAt: now,
      });
    });

    const asAdmin = t.withIdentity({ subject: adminUser });

    // 2. Add Payroll Input
    const addRes = await asAdmin.mutation(
      api.payrollGovernance.addPayrollInput,
      {
        workspaceId,
        employeeId: empId,
        periodMonth: "2026-11",
        inputType: "bonus",
        amount: 15000,
        effectiveDate: "2026-11-26",
        description: "Diwali Performance Bonus",
        supportingReference: "REF-BONUS-99",
      },
    );

    expect(addRes.success).toBe(true);
    expect(addRes.inputId).toBeDefined();

    // 3. Query Payroll Inputs
    const inputsList = await asAdmin.query(
      api.payrollGovernance.listPayrollInputs,
      {
        workspaceId,
        periodMonth: "2026-11",
      },
    );

    expect(inputsList.length).toBe(1);
    expect(inputsList[0].amount).toBe(15000);
    expect(inputsList[0].employeeName).toBe("Vikram Malhotra");
    expect(inputsList[0].status).toBe("approved");

    // 4. Run Input Validation Report (Vikram has no salary structure yet -> triggers blocking error)
    const valReport = await asAdmin.query(
      api.payrollGovernance.getPayrollValidationReport,
      {
        workspaceId,
        periodMonth: "2026-11",
      },
    );

    expect(valReport.totalEmployees).toBe(1);
    expect(valReport.validationErrorsCount).toBeGreaterThanOrEqual(1);
    expect(valReport.items[0].category).toBe("MISSING_SALARY");
    expect(valReport.items[0].severity).toBe("blocking");

    // 5. Lock Payroll Inputs via Governance Control
    await asAdmin.mutation(
      api.payrollGovernance.updatePayrollGovernanceControl,
      {
        workspaceId,
        periodMonth: "2026-11",
        field: "payrollInputsLocked",
        value: true,
        reason: "Cut-off date reached. Locking inputs for payroll run.",
      },
    );

    const govState = await asAdmin.query(
      api.payrollGovernance.getPayrollGovernanceState,
      {
        workspaceId,
        periodMonth: "2026-11",
      },
    );

    expect(govState.payrollInputsLocked).toBe(true);

    // 6. Verify that adding a new input while locked is rejected server-side
    await expect(
      asAdmin.mutation(api.payrollGovernance.addPayrollInput, {
        workspaceId,
        employeeId: empId,
        periodMonth: "2026-11",
        inputType: "incentive",
        amount: 5000,
        effectiveDate: "2026-11-26",
        description: "Post-cutoff incentive",
      }),
    ).rejects.toThrow("locked");

    // 7. Verify Governance Audit Log
    const auditLogs = await asAdmin.query(
      api.payrollGovernance.listPayrollGovernanceAudit,
      {
        workspaceId,
        periodMonth: "2026-11",
      },
    );

    expect(auditLogs.length).toBeGreaterThanOrEqual(2); // INPUT_CREATED + INPUT_LOCKED
    expect(auditLogs.some((l) => l.event === "INPUT_LOCKED")).toBe(true);
    expect(auditLogs.some((l) => l.event === "INPUT_CREATED")).toBe(true);
  });
});
