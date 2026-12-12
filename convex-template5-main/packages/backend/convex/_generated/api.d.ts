/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as utils_validators from "../utils/validators.js";
import type * as loans from "../loans.js";
import type * as init from "../init.js";
import type * as counters from "../counters.js";
import type * as form138Tds from "../form138Tds.js";
import type * as delegates from "../delegates.js";
import type * as sessions from "../sessions.js";
import type * as systemSettings from "../systemSettings.js";
import type * as leaves from "../leaves.js";
import type * as workspaces from "../workspaces.js";
import type * as apiKeys from "../apiKeys.js";
import type * as secureBackendFoundation from "../secureBackendFoundation.js";
import type * as loanEngine from "../loanEngine.js";
import type * as offboarding from "../offboarding.js";
import type * as employees from "../employees.js";
import type * as ResendOTP from "../ResendOTP.js";
import type * as attendance from "../attendance.js";
import type * as rateLimit from "../rateLimit.js";
import type * as notifications from "../notifications.js";
import type * as audit from "../audit.js";
import type * as excelImports from "../excelImports.js";
import type * as payrollPayouts from "../payrollPayouts.js";
import type * as dashboard from "../dashboard.js";
import type * as jobs from "../jobs.js";
import type * as stagingAccountsMutation from "../stagingAccountsMutation.js";
import type * as parityPeople from "../parityPeople.js";
import type * as payrollLoanHelper from "../payrollLoanHelper.js";
import type * as lop from "../lop.js";
import type * as payrollInputsBatch2 from "../payrollInputsBatch2.js";
import type * as users from "../users.js";
import type * as engage from "../engage.js";
import type * as subscriptions from "../subscriptions.js";
import type * as webhookSecurity from "../webhookSecurity.js";
import type * as devGuard from "../devGuard.js";
import type * as fbp from "../fbp.js";
import type * as email from "../email.js";
import type * as workflowEngine from "../workflowEngine.js";
import type * as userAdministration from "../userAdministration.js";
import type * as workflowOperations from "../workflowOperations.js";
import type * as multiWorkspaceRbacRegression from "../multiWorkspaceRbacRegression.js";
import type * as marketplaceAppsData from "../marketplaceAppsData.js";
import type * as payrollRevisionsHelper from "../payrollRevisionsHelper.js";
import type * as files from "../files.js";
import type * as parity from "../parity.js";
import type * as adminHomepage from "../adminHomepage.js";
import type * as auditLog from "../auditLog.js";
import type * as employeeDocuments from "../employeeDocuments.js";
import type * as payroll from "../payroll.js";
import type * as parityPayroll from "../parityPayroll.js";
import type * as marketingLeads from "../marketingLeads.js";
import type * as lwf from "../lwf.js";
import type * as http from "../http.js";
import type * as ollastackEmailTest from "../ollastackEmailTest.js";
import type * as usage from "../usage.js";
import type * as OllastackOTP from "../OllastackOTP.js";
import type * as seed from "../seed.js";
import type * as accountSettings from "../accountSettings.js";
import type * as devAccounts from "../devAccounts.js";
import type * as web from "../web.js";
import type * as salaries from "../salaries.js";
import type * as professionalTax from "../professionalTax.js";
import type * as statutory from "../statutory.js";
import type * as auth from "../auth.js";
import type * as payslipEmail from "../payslipEmail.js";
import type * as passwordProviders from "../passwordProviders.js";
import type * as payrollReportsHelper from "../payrollReportsHelper.js";
import type * as payrollSetup from "../payrollSetup.js";
import type * as backend from "../backend.js";
import type * as helpdesk from "../helpdesk.js";
import type * as payrollReimbursementHelper from "../payrollReimbursementHelper.js";
import type * as statutoryReports from "../statutoryReports.js";
import type * as payrollGovernance from "../payrollGovernance.js";
import type * as employeeInfo from "../employeeInfo.js";
import type * as email_templates_subscriptionEmail from "../email/templates/subscriptionEmail.js";
import type * as email_index from "../email/index.js";
import type * as publishedInfo from "../publishedInfo.js";
import type * as reports from "../reports.js";
import type * as epfoEcr from "../epfoEcr.js";
import type * as resignation from "../resignation.js";
import type * as statutoryTds from "../statutoryTds.js";
import type * as payrollLifecycle from "../payrollLifecycle.js";
import type * as statutoryEngine from "../statutoryEngine.js";
import type * as fnfSettlement from "../fnfSettlement.js";
import type * as env from "../env.js";
import type * as employeeInvitations from "../employeeInvitations.js";
import type * as workforceAdmin from "../workforceAdmin.js";
import type * as devAccountsMutation from "../devAccountsMutation.js";
import type * as biometric from "../biometric.js";
import type * as orgs from "../orgs.js";
import type * as marketplace from "../marketplace.js";
import type * as reimbursements from "../reimbursements.js";
import type * as declarations from "../declarations.js";
import type * as compliance from "../compliance.js";
import type * as stagingAccounts from "../stagingAccounts.js";
import type * as payrollLeaveCarryForward from "../payrollLeaveCarryForward.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  "utils/validators": typeof utils_validators;
  loans: typeof loans;
  init: typeof init;
  counters: typeof counters;
  form138Tds: typeof form138Tds;
  delegates: typeof delegates;
  sessions: typeof sessions;
  systemSettings: typeof systemSettings;
  leaves: typeof leaves;
  workspaces: typeof workspaces;
  apiKeys: typeof apiKeys;
  secureBackendFoundation: typeof secureBackendFoundation;
  loanEngine: typeof loanEngine;
  offboarding: typeof offboarding;
  employees: typeof employees;
  ResendOTP: typeof ResendOTP;
  attendance: typeof attendance;
  rateLimit: typeof rateLimit;
  notifications: typeof notifications;
  audit: typeof audit;
  excelImports: typeof excelImports;
  payrollPayouts: typeof payrollPayouts;
  dashboard: typeof dashboard;
  jobs: typeof jobs;
  stagingAccountsMutation: typeof stagingAccountsMutation;
  parityPeople: typeof parityPeople;
  payrollLoanHelper: typeof payrollLoanHelper;
  lop: typeof lop;
  payrollInputsBatch2: typeof payrollInputsBatch2;
  users: typeof users;
  engage: typeof engage;
  subscriptions: typeof subscriptions;
  webhookSecurity: typeof webhookSecurity;
  devGuard: typeof devGuard;
  fbp: typeof fbp;
  email: typeof email;
  workflowEngine: typeof workflowEngine;
  userAdministration: typeof userAdministration;
  workflowOperations: typeof workflowOperations;
  multiWorkspaceRbacRegression: typeof multiWorkspaceRbacRegression;
  marketplaceAppsData: typeof marketplaceAppsData;
  payrollRevisionsHelper: typeof payrollRevisionsHelper;
  files: typeof files;
  parity: typeof parity;
  adminHomepage: typeof adminHomepage;
  auditLog: typeof auditLog;
  employeeDocuments: typeof employeeDocuments;
  payroll: typeof payroll;
  parityPayroll: typeof parityPayroll;
  marketingLeads: typeof marketingLeads;
  lwf: typeof lwf;
  http: typeof http;
  ollastackEmailTest: typeof ollastackEmailTest;
  usage: typeof usage;
  OllastackOTP: typeof OllastackOTP;
  seed: typeof seed;
  accountSettings: typeof accountSettings;
  devAccounts: typeof devAccounts;
  web: typeof web;
  salaries: typeof salaries;
  professionalTax: typeof professionalTax;
  statutory: typeof statutory;
  auth: typeof auth;
  payslipEmail: typeof payslipEmail;
  passwordProviders: typeof passwordProviders;
  payrollReportsHelper: typeof payrollReportsHelper;
  payrollSetup: typeof payrollSetup;
  backend: typeof backend;
  helpdesk: typeof helpdesk;
  payrollReimbursementHelper: typeof payrollReimbursementHelper;
  statutoryReports: typeof statutoryReports;
  payrollGovernance: typeof payrollGovernance;
  employeeInfo: typeof employeeInfo;
  "email/templates/subscriptionEmail": typeof email_templates_subscriptionEmail;
  "email/index": typeof email_index;
  publishedInfo: typeof publishedInfo;
  reports: typeof reports;
  epfoEcr: typeof epfoEcr;
  resignation: typeof resignation;
  statutoryTds: typeof statutoryTds;
  payrollLifecycle: typeof payrollLifecycle;
  statutoryEngine: typeof statutoryEngine;
  fnfSettlement: typeof fnfSettlement;
  env: typeof env;
  employeeInvitations: typeof employeeInvitations;
  workforceAdmin: typeof workforceAdmin;
  devAccountsMutation: typeof devAccountsMutation;
  biometric: typeof biometric;
  orgs: typeof orgs;
  marketplace: typeof marketplace;
  reimbursements: typeof reimbursements;
  declarations: typeof declarations;
  compliance: typeof compliance;
  stagingAccounts: typeof stagingAccounts;
  payrollLeaveCarryForward: typeof payrollLeaveCarryForward;
}>;
declare const fullApiWithMounts: typeof fullApi;

export declare const api: FilterApi<
  typeof fullApiWithMounts,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApiWithMounts,
  FunctionReference<any, "internal">
>;

export declare const components: {
  polar: {
    lib: {
      createProduct: FunctionReference<
        "mutation",
        "internal",
        {
          product: {
            createdAt: string;
            description: string | null;
            id: string;
            isArchived: boolean;
            isRecurring: boolean;
            medias: Array<{
              checksumEtag: string | null;
              checksumSha256Base64: string | null;
              checksumSha256Hex: string | null;
              createdAt: string;
              id: string;
              isUploaded: boolean;
              lastModifiedAt: string | null;
              mimeType: string;
              name: string;
              organizationId: string;
              path: string;
              publicUrl: string;
              service?: string;
              size: number;
              sizeReadable: string;
              storageVersion: string | null;
              version: string | null;
            }>;
            modifiedAt: string | null;
            name: string;
            organizationId: string;
            prices: Array<{
              amountType?: string;
              createdAt: string;
              id: string;
              isArchived: boolean;
              modifiedAt: string | null;
              priceAmount?: number;
              priceCurrency?: string;
              productId: string;
              recurringInterval?: "month" | "year" | null;
              type?: string;
            }>;
            recurringInterval?: "month" | "year" | null;
          };
        },
        any
      >;
      createSubscription: FunctionReference<
        "mutation",
        "internal",
        {
          subscription: {
            amount: number | null;
            cancelAtPeriodEnd: boolean;
            checkoutId: string | null;
            createdAt: string;
            currency: string | null;
            currentPeriodEnd: string | null;
            currentPeriodStart: string;
            customerId: string;
            endedAt: string | null;
            id: string;
            metadata: Record<string, any>;
            modifiedAt: string | null;
            priceId: string;
            productId: string;
            recurringInterval: "month" | "year" | null;
            startedAt: string | null;
            status: string;
          };
        },
        any
      >;
      getCurrentSubscription: FunctionReference<
        "query",
        "internal",
        { userId: string },
        {
          amount: number | null;
          cancelAtPeriodEnd: boolean;
          checkoutId: string | null;
          createdAt: string;
          currency: string | null;
          currentPeriodEnd: string | null;
          currentPeriodStart: string;
          customerId: string;
          endedAt: string | null;
          id: string;
          metadata: Record<string, any>;
          modifiedAt: string | null;
          priceId: string;
          product: {
            createdAt: string;
            description: string | null;
            id: string;
            isArchived: boolean;
            isRecurring: boolean;
            medias: Array<{
              checksumEtag: string | null;
              checksumSha256Base64: string | null;
              checksumSha256Hex: string | null;
              createdAt: string;
              id: string;
              isUploaded: boolean;
              lastModifiedAt: string | null;
              mimeType: string;
              name: string;
              organizationId: string;
              path: string;
              publicUrl: string;
              service?: string;
              size: number;
              sizeReadable: string;
              storageVersion: string | null;
              version: string | null;
            }>;
            modifiedAt: string | null;
            name: string;
            organizationId: string;
            prices: Array<{
              amountType?: string;
              createdAt: string;
              id: string;
              isArchived: boolean;
              modifiedAt: string | null;
              priceAmount?: number;
              priceCurrency?: string;
              productId: string;
              recurringInterval?: "month" | "year" | null;
              type?: string;
            }>;
            recurringInterval?: "month" | "year" | null;
          };
          productId: string;
          recurringInterval: "month" | "year" | null;
          startedAt: string | null;
          status: string;
        } | null
      >;
      getCustomerByUserId: FunctionReference<
        "query",
        "internal",
        { userId: string },
        { id: string; userId: string } | null
      >;
      getProduct: FunctionReference<
        "query",
        "internal",
        { id: string },
        {
          createdAt: string;
          description: string | null;
          id: string;
          isArchived: boolean;
          isRecurring: boolean;
          medias: Array<{
            checksumEtag: string | null;
            checksumSha256Base64: string | null;
            checksumSha256Hex: string | null;
            createdAt: string;
            id: string;
            isUploaded: boolean;
            lastModifiedAt: string | null;
            mimeType: string;
            name: string;
            organizationId: string;
            path: string;
            publicUrl: string;
            service?: string;
            size: number;
            sizeReadable: string;
            storageVersion: string | null;
            version: string | null;
          }>;
          modifiedAt: string | null;
          name: string;
          organizationId: string;
          prices: Array<{
            amountType?: string;
            createdAt: string;
            id: string;
            isArchived: boolean;
            modifiedAt: string | null;
            priceAmount?: number;
            priceCurrency?: string;
            productId: string;
            recurringInterval?: "month" | "year" | null;
            type?: string;
          }>;
          recurringInterval?: "month" | "year" | null;
        } | null
      >;
      getSubscription: FunctionReference<
        "query",
        "internal",
        { id: string },
        {
          amount: number | null;
          cancelAtPeriodEnd: boolean;
          checkoutId: string | null;
          createdAt: string;
          currency: string | null;
          currentPeriodEnd: string | null;
          currentPeriodStart: string;
          customerId: string;
          endedAt: string | null;
          id: string;
          metadata: Record<string, any>;
          modifiedAt: string | null;
          priceId: string;
          productId: string;
          recurringInterval: "month" | "year" | null;
          startedAt: string | null;
          status: string;
        } | null
      >;
      insertCustomer: FunctionReference<
        "mutation",
        "internal",
        { id: string; userId: string },
        string
      >;
      listCustomerSubscriptions: FunctionReference<
        "query",
        "internal",
        { customerId: string },
        Array<{
          amount: number | null;
          cancelAtPeriodEnd: boolean;
          checkoutId: string | null;
          createdAt: string;
          currency: string | null;
          currentPeriodEnd: string | null;
          currentPeriodStart: string;
          customerId: string;
          endedAt: string | null;
          id: string;
          metadata: Record<string, any>;
          modifiedAt: string | null;
          priceId: string;
          productId: string;
          recurringInterval: "month" | "year" | null;
          startedAt: string | null;
          status: string;
        }>
      >;
      listProducts: FunctionReference<
        "query",
        "internal",
        { includeArchived?: boolean },
        Array<{
          createdAt: string;
          description: string | null;
          id: string;
          isArchived: boolean;
          isRecurring: boolean;
          medias: Array<{
            checksumEtag: string | null;
            checksumSha256Base64: string | null;
            checksumSha256Hex: string | null;
            createdAt: string;
            id: string;
            isUploaded: boolean;
            lastModifiedAt: string | null;
            mimeType: string;
            name: string;
            organizationId: string;
            path: string;
            publicUrl: string;
            service?: string;
            size: number;
            sizeReadable: string;
            storageVersion: string | null;
            version: string | null;
          }>;
          modifiedAt: string | null;
          name: string;
          organizationId: string;
          priceAmount?: number;
          prices: Array<{
            amountType?: string;
            createdAt: string;
            id: string;
            isArchived: boolean;
            modifiedAt: string | null;
            priceAmount?: number;
            priceCurrency?: string;
            productId: string;
            recurringInterval?: "month" | "year" | null;
            type?: string;
          }>;
          recurringInterval?: "month" | "year" | null;
        }>
      >;
      listUserSubscriptions: FunctionReference<
        "query",
        "internal",
        { userId: string },
        Array<{
          amount: number | null;
          cancelAtPeriodEnd: boolean;
          checkoutId: string | null;
          createdAt: string;
          currency: string | null;
          currentPeriodEnd: string | null;
          currentPeriodStart: string;
          customerId: string;
          endedAt: string | null;
          id: string;
          metadata: Record<string, any>;
          modifiedAt: string | null;
          priceId: string;
          product: {
            createdAt: string;
            description: string | null;
            id: string;
            isArchived: boolean;
            isRecurring: boolean;
            medias: Array<{
              checksumEtag: string | null;
              checksumSha256Base64: string | null;
              checksumSha256Hex: string | null;
              createdAt: string;
              id: string;
              isUploaded: boolean;
              lastModifiedAt: string | null;
              mimeType: string;
              name: string;
              organizationId: string;
              path: string;
              publicUrl: string;
              service?: string;
              size: number;
              sizeReadable: string;
              storageVersion: string | null;
              version: string | null;
            }>;
            modifiedAt: string | null;
            name: string;
            organizationId: string;
            prices: Array<{
              amountType?: string;
              createdAt: string;
              id: string;
              isArchived: boolean;
              modifiedAt: string | null;
              priceAmount?: number;
              priceCurrency?: string;
              productId: string;
              recurringInterval?: "month" | "year" | null;
              type?: string;
            }>;
            recurringInterval?: "month" | "year" | null;
          } | null;
          productId: string;
          recurringInterval: "month" | "year" | null;
          startedAt: string | null;
          status: string;
        }>
      >;
      updateProduct: FunctionReference<
        "mutation",
        "internal",
        {
          product: {
            createdAt: string;
            description: string | null;
            id: string;
            isArchived: boolean;
            isRecurring: boolean;
            medias: Array<{
              checksumEtag: string | null;
              checksumSha256Base64: string | null;
              checksumSha256Hex: string | null;
              createdAt: string;
              id: string;
              isUploaded: boolean;
              lastModifiedAt: string | null;
              mimeType: string;
              name: string;
              organizationId: string;
              path: string;
              publicUrl: string;
              service?: string;
              size: number;
              sizeReadable: string;
              storageVersion: string | null;
              version: string | null;
            }>;
            modifiedAt: string | null;
            name: string;
            organizationId: string;
            prices: Array<{
              amountType?: string;
              createdAt: string;
              id: string;
              isArchived: boolean;
              modifiedAt: string | null;
              priceAmount?: number;
              priceCurrency?: string;
              productId: string;
              recurringInterval?: "month" | "year" | null;
              type?: string;
            }>;
            recurringInterval?: "month" | "year" | null;
          };
        },
        any
      >;
      updateSubscription: FunctionReference<
        "mutation",
        "internal",
        {
          subscription: {
            amount: number | null;
            cancelAtPeriodEnd: boolean;
            checkoutId: string | null;
            createdAt: string;
            currency: string | null;
            currentPeriodEnd: string | null;
            currentPeriodStart: string;
            customerId: string;
            endedAt: string | null;
            id: string;
            metadata: Record<string, any>;
            modifiedAt: string | null;
            priceId: string;
            productId: string;
            recurringInterval: "month" | "year" | null;
            startedAt: string | null;
            status: string;
          };
        },
        any
      >;
      upsertCustomer: FunctionReference<
        "mutation",
        "internal",
        { customerId: string; userId: string },
        string
      >;
    };
  };
};
