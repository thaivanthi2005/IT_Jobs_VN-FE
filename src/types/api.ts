/* Shared API contracts — mirrors Product_JOB_BE (Express + Mongo) */
import type { CurrencyCode } from "@/lib/currency";

export type ApiCode = "success" | "error" | string;

export interface ApiResponse<T = unknown> {
  code: ApiCode;
  message?: string;
  data?: T;
}

export interface InfoUser {
  id: string;
  fullName: string;
  email: string;
  avatar?: string;
  phone?: string;
}

export interface InfoCompany {
  id: string;
  companyName: string;
  email: string;
  city?: string;
  address?: string;
  companyModel?: string;
  companyEmployees?: string;
  workingTime?: string;
  workOvertime?: string;
  description?: string;
  logo?: string;
  phone?: string;
}

export interface City {
  _id: string;
  name: string;
  id?: string;
}

export interface JobCard {
  id: string;
  companyLogo?: string;
  title: string;
  companyName: string;
  salaryMin: number;
  salaryMax: number;
  currency?: CurrencyCode;
  position: string;
  workingForm: string;
  companyCity?: string;
  technologies: string[];
  /* Tin đang đẩy TOP (boostUntil > now) — dùng để hiện badge TOP */
  boosted?: boolean;
  boostUntil?: string | null;
  /* Thông tin quản lý tin của nhà tuyển dụng */
  status?: "active" | "expired" | "removed";
  durationDays?: number;
  postingCredits?: number;
  expiresAt?: string | null;
  createdAt?: string;
  boostMode?: "none" | "daily" | "prepaid";
  boostStartedAt?: string | null;
  boostPackageDays?: number;
  boostCreditsPaid?: number;
  autoRenewBoost?: boolean;
}

export interface JobDetail {
  id: string;
  title: string;
  companyName: string;
  salaryMin: number;
  salaryMax: number;
  currency?: CurrencyCode;
  images: string[];
  position: string;
  workingForm: string;
  companyAddress: string;
  technologies: string[];
  description: string;
  companyLogo: string;
  companyId: string;
  companyModel: string;
  companyEmployees: string;
  companyWorkingTime: string;
  companyWorkOvertime: string;
}

export interface CompanyCard {
  id: string;
  logo?: string;
  companyName: string;
  cityName: string;
  totalJob: number;
}

export interface CompanyDetail {
  id: string;
  logo?: string;
  companyName: string;
  address?: string;
  companyModel?: string;
  companyEmployees?: string;
  workingTime?: string;
  workOvertime?: string;
  description?: string;
}

export interface CvCompanyItem {
  id: string;
  jobTitle: string;
  fullName: string;
  email: string;
  phone: string;
  jobSalaryMin: number;
  jobSalaryMax: number;
  jobCurrency?: CurrencyCode;
  jobPosition: string;
  jobWorkingForm: string;
  viewed: boolean;
  status: string;
}

export interface CvUserItem {
  id: string;
  jobTitle: string;
  companyName: string;
  jobSalaryMin: number;
  jobSalaryMax: number;
  jobCurrency?: CurrencyCode;
  jobPosition: string;
  jobWorkingForm: string;
  status: string;
}

export interface CvDetailInfo {
  fullName: string;
  email: string;
  phone: string;
  fileCV: string;
}

export interface CvDetailJob {
  id: string;
  title: string;
  salaryMin: number;
  salaryMax: number;
  currency?: CurrencyCode;
  position: string;
  workingForm: string;
  technologies: string[];
}

export interface SearchResult {
  jobs: JobCard[];
  totalPage: number;
  totalRecord: number;
}

/* ---------------- Tuyển dụng hai chiều ---------------- */

/** Hồ sơ tìm việc công khai — không chứa email/phone/file CV. */
export interface CandidateProfileDto {
  id: string;
  displayName: string;
  avatar?: string;
  headline: string;
  summary: string;
  technologies: string[];
  position: string;
  yearsExperience: number;
  city: string;
  cityName: string;
  workingForm: string;
  expectedSalaryMin: number;
  expectedSalaryMax: number;
  expectedSalaryCurrency?: CurrencyCode;
  isDiscoverable: boolean;
  updatedAt?: string | null;
}

export interface CandidateCard extends CandidateProfileDto {
  matchedSkills?: string[];
  reason?: string;
}

export interface RecommendedCompany {
  id: string;
  companyName: string;
  logo?: string;
  cityName: string;
  totalJob: number;
  matchedJobCount: number;
  matchedSkills: string[];
  reason: string;
  sampleJob?: { id: string; title: string } | null;
}

export type InvitationStatus = "pending" | "accepted" | "declined" | "withdrawn";

export interface CandidateInvitation {
  id: string;
  message: string;
  status: InvitationStatus;
  createdAt: string | null;
  respondedAt: string | null;
  company: { id: string; companyName: string; logo?: string } | null;
  job: {
    id: string;
    title: string;
    position: string;
    workingForm: string;
    salaryMin: number;
    salaryMax: number;
    currency?: CurrencyCode;
  } | null;
}

export interface CompanyInvitation {
  id: string;
  message: string;
  status: InvitationStatus;
  createdAt: string | null;
  respondedAt: string | null;
  job: { id: string; title: string } | null;
  candidate: { displayName: string; avatar?: string };
}

export interface CompanyJobOption {
  id: string;
  title: string;
  position?: string;
}

/* ------------------------------------------------------------------ */
/* Quản trị (Admin)                                                     */
/* ------------------------------------------------------------------ */

export interface AdminInfo {
  id: string;
  fullName: string;
  email: string;
  role: string;
  roleLabel: string;
  permissions: string[];
}

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatar: string;
  isActive: boolean;
  locked: boolean;
  lockedAt: string | null;
  lockedReason: string;
  lockedBy: string;
  loginAttempts: number;
  lockUntil: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCompany {
  id: string;
  companyName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  logo: string;
  isActive: boolean;
  locked: boolean;
  lockedAt: string | null;
  lockedReason: string;
  lockedBy: string;
  loginAttempts: number;
  lockUntil: string | null;
  createdAt: string;
  updatedAt: string;
  walletBalance?: number;
  jobCount?: number;
  removedJobCount?: number;
  paidOrders?: number;
  paidAmountVnd?: number;
  paidCredits?: number;
}

export type AdminOrderStatus = "pending" | "paid" | "failed" | "cancelled";

export interface AdminOrderTransaction {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
}

export interface AdminOrder {
  id: string;
  companyId: string;
  companyName: string;
  companyEmail: string;
  packId: string;
  packName: string;
  credits: number;
  amountVnd: number;
  status: AdminOrderStatus | string;
  txnRef: string;
  vnpTransactionNo: string;
  vnpResponseCode: string;
  vnpBankCode: string;
  vnpCreateDate: string;
  vnpPayDate: string;
  paidAt: string | null;
  expiresAt: string | null;
  cancelledAt: string | null;
  cancelReason: string;
  reconcileStatus: string;
  lastReconciledAt: string | null;
  reconcileNote: string;
  createdAt: string;
  updatedAt: string;
  transaction?: AdminOrderTransaction | null;
}

export interface AdminTransaction {
  id: string;
  companyId: string;
  companyName: string;
  companyEmail: string;
  type: string;
  direction: "in" | "out" | string;
  amount: number;
  signedAmount: number;
  balanceAfter: number;
  description: string;
  jobId: string | null;
  orderId: string | null;
  meta: Record<string, unknown>;
  createdAt: string;
}

export interface AdminJob {
  id: string;
  title: string;
  companyId: string;
  companyName: string;
  companyEmail: string;
  companyLogo: string;
  salaryMin: number;
  salaryMax: number;
  currency: CurrencyCode;
  position: string;
  workingForm: string;
  technologies: string[];
  status: "active" | "expired" | "removed" | string;
  rawStatus: string;
  removedBy: "" | "company" | "admin" | string;
  removalReason: string;
  removedAt: string | null;
  moderatedBy: string;
  moderatedAt: string | null;
  durationDays: number;
  postingCredits: number;
  expiresAt: string | null;
  boosted: boolean;
  boostMode: string;
  boostStartedAt: string | null;
  boostUntil: string | null;
  boostPackageDays: number;
  boostCreditsPaid: number;
  autoRenewBoost: boolean;
  createdAt: string;
  updatedAt: string;
  description?: string;
  images?: string[];
}

export interface AdminAuditLog {
  id: string;
  adminId: string;
  adminEmail: string;
  adminRole: string;
  action: string;
  targetType: string;
  targetId: string;
  description: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AdminDashboardMetrics {
  users: { total: number; active: number; locked: number };
  companies: { total: number; active: number; locked: number };
  jobs: { total: number; active: number; expired: number; removed: number; boosted: number };
  orders: {
    all: number;
    pending: number;
    paid: number;
    failed: number;
    cancelled: number;
    pendingAmountVnd: number;
  };
  revenue: {
    totalVnd: number;
    totalOrders: number;
    totalCredits: number;
    todayVnd: number;
    todayOrders: number;
    monthVnd: number;
    monthOrders: number;
    byPack: Array<{ packId: string; packName: string; orders: number; amountVnd: number; credits: number }>;
    byDay: Array<{ date: string; amountVnd: number; orders: number; credits: number }>;
  };
  credits: {
    walletBalanceTotal: number;
    wallets: number;
    topupTotal: number;
    spentOnJobs: number;
    spentOnBoost: number;
    spentTotal: number;
    boostRefundTotal: number;
    adminRefundTotal: number;
    refundTotal: number;
    byType: Record<string, number>;
  };
  topCompanies: Array<{
    companyId: string;
    companyName: string;
    companyEmail: string;
    amountVnd: number;
    credits: number;
    orders: number;
  }>;
  generatedAt: string;
}
