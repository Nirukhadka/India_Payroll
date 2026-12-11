import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { audit } from "./auditLog";
import { requireRole } from "./orgs";
import { requireActiveSession } from "./sessions";

export const listImportJobs = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const jobs = await ctx.db
      .query("excelImportJobs")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    return jobs.sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const commitExcelImport = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    importerType: v.string(),
    fileName: v.string(),
    fileHash: v.optional(v.string()),
    rows: v.array(
      v.object({
        rowNumber: v.number(),
        employeeId: v.string(),
        firstName: v.optional(v.string()),
        lastName: v.optional(v.string()),
        email: v.optional(v.string()),
        department: v.optional(v.string()),
        designation: v.optional(v.string()),
        phone: v.optional(v.string()),
        bankAccountNumber: v.optional(v.string()),
        ifscCode: v.optional(v.string()),
        bankName: v.optional(v.string()),
        bankAccountHolderName: v.optional(v.string()),
        uan: v.optional(v.string()),
        pfNumber: v.optional(v.string()),
        esicNumber: v.optional(v.string()),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    if (!args.fileName.trim() || !args.importerType.trim()) {
      throw new ConvexError("File name and Importer Type are required");
    }

    const now = Date.now();
    if (args.fileHash) {
      const existingJobs = await ctx.db
        .query("excelImportJobs")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
        .collect();
      const duplicate = existingJobs.find(
        (j) =>
          j.fileHash === args.fileHash &&
          j.importerType === args.importerType &&
          now - j.createdAt < 5 * 60 * 1000,
      );
      if (duplicate) {
        throw new ConvexError(
          "Duplicate import job detected. This file was already imported recently.",
        );
      }
    }

    const user = await ctx.db.get(userId);
    const uploadedByName = user?.name || user?.email || "Admin";

    const existingEmployees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const empByCode = new Map(
      existingEmployees.map((e) => [
        (e.employeeIdNumber ?? "").trim().toLowerCase(),
        e,
      ]),
    );

    let successRows = 0;
    let failedRows = 0;
    const errorRows: Array<{
      rowNumber: number;
      employeeId: string;
      error: string;
    }> = [];

    for (const row of args.rows) {
      const empCode = row.employeeId.trim();
      if (!empCode) {
        failedRows++;
        errorRows.push({
          rowNumber: row.rowNumber,
          employeeId: "",
          error: "Employee Number is required",
        });
        continue;
      }

      const existing = empByCode.get(empCode.toLowerCase());

      if (args.importerType === "Add Employee Importer") {
        if (existing) {
          failedRows++;
          errorRows.push({
            rowNumber: row.rowNumber,
            employeeId: empCode,
            error: `Duplicate Employee Number: ${empCode} already exists`,
          });
          continue;
        }
        if (!row.firstName?.trim() || !row.lastName?.trim()) {
          failedRows++;
          errorRows.push({
            rowNumber: row.rowNumber,
            employeeId: empCode,
            error: "First Name and Last Name are required",
          });
          continue;
        }
        if (
          row.email?.trim() &&
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email.trim())
        ) {
          failedRows++;
          errorRows.push({
            rowNumber: row.rowNumber,
            employeeId: empCode,
            error: `Invalid email address: ${row.email}`,
          });
          continue;
        }

        const newId = await ctx.db.insert("employees", {
          workspaceId: args.workspaceId,
          employeeIdNumber: empCode,
          firstName: row.firstName.trim(),
          lastName: row.lastName.trim(),
          email: row.email?.trim() || `${empCode.toLowerCase()}@example.com`,
          department: row.department?.trim() || "General",
          designation: row.designation?.trim() || "Associate",
          phone: row.phone?.trim() || undefined,
          status: "active",
          joiningDate: new Date().toISOString().slice(0, 10),
          createdAt: now,
          updatedAt: now,
        });
        const inserted = await ctx.db.get(newId);
        if (inserted) empByCode.set(empCode.toLowerCase(), inserted);
        successRows++;
      } else {
        if (!existing) {
          failedRows++;
          errorRows.push({
            rowNumber: row.rowNumber,
            employeeId: empCode,
            error: `Employee ${empCode} not found in workspace`,
          });
          continue;
        }

        if (args.importerType === "Employee Bank Details") {
          if (!row.bankAccountNumber?.trim() || !row.ifscCode?.trim()) {
            failedRows++;
            errorRows.push({
              rowNumber: row.rowNumber,
              employeeId: empCode,
              error: "Bank Account Number and IFSC Code are required",
            });
            continue;
          }
          await ctx.db.patch(existing._id, {
            bankAccountNumber: row.bankAccountNumber.trim(),
            ifscCode: row.ifscCode.trim().toUpperCase(),
            bankName: row.bankName?.trim() || existing.bankName,
            bankAccountHolderName:
              row.bankAccountHolderName?.trim() ||
              existing.bankAccountHolderName,
            updatedAt: now,
          });
          successRows++;
        } else if (args.importerType === "Employee PF/ESI Details") {
          await ctx.db.patch(existing._id, {
            uan: row.uan?.trim() || existing.uan,
            pfMemberId: row.pfNumber?.trim() || existing.pfMemberId,
            esicIpNumber: row.esicNumber?.trim() || existing.esicIpNumber,
            updatedAt: now,
          });
          successRows++;
        } else {
          // Basic Employee Information
          if (
            row.email?.trim() &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email.trim())
          ) {
            failedRows++;
            errorRows.push({
              rowNumber: row.rowNumber,
              employeeId: empCode,
              error: `Invalid email address: ${row.email}`,
            });
            continue;
          }
          await ctx.db.patch(existing._id, {
            firstName: row.firstName?.trim() || existing.firstName,
            lastName: row.lastName?.trim() || existing.lastName,
            email: row.email?.trim() || existing.email,
            department: row.department?.trim() || existing.department,
            designation: row.designation?.trim() || existing.designation,
            phone: row.phone?.trim() || existing.phone,
            updatedAt: now,
          });
          successRows++;
        }
      }
    }

    const totalRows = args.rows.length;
    const status =
      failedRows === 0
        ? "COMPLETED"
        : successRows === 0
          ? "FAILED"
          : "PARTIAL";

    const importLog = [
      `Started processing ${args.fileName}...`,
      `Importer Type: ${args.importerType}`,
      `Read ${totalRows} row(s) of data from file.`,
      `Successfully processed ${successRows} row(s).`,
      `Failed ${failedRows} row(s).`,
      ...errorRows.slice(0, 10).map((e) => `Row ${e.rowNumber} (${e.employeeId || "N/A"}): ${e.error}`),
    ].join("\n");

    const jobId = await ctx.db.insert("excelImportJobs", {
      workspaceId: args.workspaceId,
      importerType: args.importerType,
      fileName: args.fileName.trim(),
      fileHash: args.fileHash,
      uploadedBy: userId,
      uploadedByName,
      status,
      totalRows,
      successRows,
      failedRows,
      skippedRows: 0,
      importLog,
      errorRowsJson: errorRows.length > 0 ? JSON.stringify(errorRows) : undefined,
      createdAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "employee.excel_import_completed", {
      jobId,
      importerType: args.importerType,
      totalRows,
      successRows,
      failedRows,
    });

    return { jobId, status, totalRows, successRows, failedRows };
  },
});

export const deleteImportJob = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    jobId: v.id("excelImportJobs"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const job = await ctx.db.get(args.jobId);
    if (!job || job.workspaceId !== args.workspaceId) {
      throw new ConvexError("Import job not found");
    }
    await ctx.db.delete(args.jobId);
    await audit(ctx, args.workspaceId, userId, "employee.excel_import_deleted", {
      jobId: args.jobId,
    });
    return { success: true };
  },
});
