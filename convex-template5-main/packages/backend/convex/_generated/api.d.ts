/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as ResendOTP from "../ResendOTP.js";
import type * as accountSettings from "../accountSettings.js";
import type * as apiKeys from "../apiKeys.js";
import type * as attendance from "../attendance.js";
import type * as audit from "../audit.js";
import type * as auditLog from "../auditLog.js";
import type * as auth from "../auth.js";
import type * as backend from "../backend.js";
import type * as biometric from "../biometric.js";
import type * as compliance from "../compliance.js";
import type * as counters from "../counters.js";
import type * as dashboard from "../dashboard.js";
import type * as declarations from "../declarations.js";
import type * as delegates from "../delegates.js";
import type * as devAccounts from "../devAccounts.js";
import type * as devAccountsMutation from "../devAccountsMutation.js";
import type * as devGuard from "../devGuard.js";
import type * as email from "../email.js";
import type * as email_index from "../email/index.js";
import type * as email_templates_subscriptionEmail from "../email/templates/subscriptionEmail.js";
import type * as employees from "../employees.js";
import type * as engage from "../engage.js";
import type * as env from "../env.js";
import type * as epfoEcr from "../epfoEcr.js";
import type * as files from "../files.js";
import type * as fnfSettlement from "../fnfSettlement.js";
import type * as form138Tds from "../form138Tds.js";
import type * as helpdesk from "../helpdesk.js";
import type * as http from "../http.js";
import type * as init from "../init.js";
import type * as jobs from "../jobs.js";
import type * as leaves from "../leaves.js";
import type * as loanEngine from "../loanEngine.js";
import type * as loans from "../loans.js";
import type * as lop from "../lop.js";
import type * as lwf from "../lwf.js";
import type * as marketplace from "../marketplace.js";
import type * as marketplaceAppsData from "../marketplaceAppsData.js";
import type * as multiWorkspaceRbacRegression from "../multiWorkspaceRbacRegression.js";
import type * as notifications from "../notifications.js";
import type * as offboarding from "../offboarding.js";
import type * as orgs from "../orgs.js";
import type * as passwordProviders from "../passwordProviders.js";
import type * as payroll from "../payroll.js";
import type * as payrollGovernance from "../payrollGovernance.js";
import type * as payrollLeaveCarryForward from "../payrollLeaveCarryForward.js";
import type * as payrollLifecycle from "../payrollLifecycle.js";
import type * as payrollLoanHelper from "../payrollLoanHelper.js";
import type * as payrollReimbursementHelper from "../payrollReimbursementHelper.js";
import type * as payrollReportsHelper from "../payrollReportsHelper.js";
import type * as payrollRevisionsHelper from "../payrollRevisionsHelper.js";
import type * as professionalTax from "../professionalTax.js";
import type * as reimbursements from "../reimbursements.js";
import type * as reports from "../reports.js";
import type * as resignation from "../resignation.js";
import type * as salaries from "../salaries.js";
import type * as secureBackendFoundation from "../secureBackendFoundation.js";
import type * as seed from "../seed.js";
import type * as sessions from "../sessions.js";
import type * as statutory from "../statutory.js";
import type * as statutoryReports from "../statutoryReports.js";
import type * as statutoryTds from "../statutoryTds.js";
import type * as subscriptions from "../subscriptions.js";
import type * as systemSettings from "../systemSettings.js";
import type * as usage from "../usage.js";
import type * as userAdministration from "../userAdministration.js";
import type * as users from "../users.js";
import type * as utils_validators from "../utils/validators.js";
import type * as web from "../web.js";
import type * as workflowOperations from "../workflowOperations.js";
import type * as workspaces from "../workspaces.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  ResendOTP: typeof ResendOTP;
  accountSettings: typeof accountSettings;
  apiKeys: typeof apiKeys;
  attendance: typeof attendance;
  audit: typeof audit;
  auditLog: typeof auditLog;
  auth: typeof auth;
  backend: typeof backend;
  biometric: typeof biometric;
  compliance: typeof compliance;
  counters: typeof counters;
  dashboard: typeof dashboard;
  declarations: typeof declarations;
  delegates: typeof delegates;
  devAccounts: typeof devAccounts;
  devAccountsMutation: typeof devAccountsMutation;
  devGuard: typeof devGuard;
  email: typeof email;
  "email/index": typeof email_index;
  "email/templates/subscriptionEmail": typeof email_templates_subscriptionEmail;
  employees: typeof employees;
  engage: typeof engage;
  env: typeof env;
  epfoEcr: typeof epfoEcr;
  files: typeof files;
  fnfSettlement: typeof fnfSettlement;
  form138Tds: typeof form138Tds;
  helpdesk: typeof helpdesk;
  http: typeof http;
  init: typeof init;
  jobs: typeof jobs;
  leaves: typeof leaves;
  loanEngine: typeof loanEngine;
  loans: typeof loans;
  lop: typeof lop;
  lwf: typeof lwf;
  marketplace: typeof marketplace;
  marketplaceAppsData: typeof marketplaceAppsData;
  multiWorkspaceRbacRegression: typeof multiWorkspaceRbacRegression;
  notifications: typeof notifications;
  offboarding: typeof offboarding;
  orgs: typeof orgs;
  passwordProviders: typeof passwordProviders;
  payroll: typeof payroll;
  payrollGovernance: typeof payrollGovernance;
  payrollLeaveCarryForward: typeof payrollLeaveCarryForward;
  payrollLifecycle: typeof payrollLifecycle;
  payrollLoanHelper: typeof payrollLoanHelper;
  payrollReimbursementHelper: typeof payrollReimbursementHelper;
  payrollReportsHelper: typeof payrollReportsHelper;
  payrollRevisionsHelper: typeof payrollRevisionsHelper;
  professionalTax: typeof professionalTax;
  reimbursements: typeof reimbursements;
  reports: typeof reports;
  resignation: typeof resignation;
  salaries: typeof salaries;
  secureBackendFoundation: typeof secureBackendFoundation;
  seed: typeof seed;
  sessions: typeof sessions;
  statutory: typeof statutory;
  statutoryReports: typeof statutoryReports;
  statutoryTds: typeof statutoryTds;
  subscriptions: typeof subscriptions;
  systemSettings: typeof systemSettings;
  usage: typeof usage;
  userAdministration: typeof userAdministration;
  users: typeof users;
  "utils/validators": typeof utils_validators;
  web: typeof web;
  workflowOperations: typeof workflowOperations;
  workspaces: typeof workspaces;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  polar: import("@convex-dev/polar/_generated/component.js").ComponentApi<"polar">;
};
