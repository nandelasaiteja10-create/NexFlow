export type Role = "admin" | "finance" | "employee";

export type Department =
  | "Engineering"
  | "Operations"
  | "Marketing"
  | "Sales"
  | "Finance"
  | "HR";

export type NavTab =
  | "overview"
  | "assistant"
  | "approvals"
  | "invoices"
  | "leave"
  | "support"
  | "purchase-orders"
  | "reports";

export interface UserProfile {
  id: string;
  name: string;
  title: string;
  email: string;
  company?: string;
  role: Role;
  department: Department;
  avatarInitials: string;
  avatarColor: string;
  avatarUrl?: string | null;
  authProvider?: "email" | "google" | "linkedin_oidc" | "facebook";
}

export interface RegisteredAccount {
  email: string;
  password: string;
  name: string;
  company: string;
  department: Department;
  role: Role;
  createdAt: string;
}

export type InvoiceStatus =
  | "pending"
  | "approved"
  | "paid"
  | "flagged"
  | "rejected"
  | "overdue";

export interface InvoiceLineItem {
  description: string;
  qty: number;
  unitPrice: number;
}

export interface Invoice {
  id: string;
  vendor: string;
  vendorEmail: string;
  department: Department;
  amount: number;
  tax: number;
  total: number;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  poRef?: string;
  ocrConfidence: number; // 0-100
  duplicateOf?: string;
  duplicateScore?: number;
  aiSummary: string;
  lineItems: InvoiceLineItem[];
  paidDate?: string;
  approvedBy?: string;
  source: "ocr_upload" | "email_ingest" | "manual" | "ai_assistant";
}

export type LeaveStatus = "pending" | "approved" | "rejected";
export type LeaveType = "Annual" | "Sick" | "Personal" | "Parental";

export interface LeaveRequest {
  id: string;
  employeeName: string;
  employeeId: string;
  department: Department;
  type: LeaveType;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: LeaveStatus;
  balanceRemaining: number;
  teamOverlap?: string;
  aiRecommendation: "approve" | "review";
  aiNote: string;
  reviewedBy?: string;
  submittedAt: string;
}

export type POStatus = "draft" | "pending" | "approved" | "fulfilled" | "rejected";

export interface PurchaseOrder {
  id: string;
  vendor: string;
  item: string;
  quantity: number;
  unitPrice: number;
  total: number;
  department: Department;
  requestedBy: string;
  status: POStatus;
  budgetRemaining: number;
  createdAt: string;
  expectedDelivery: string;
  aiRiskScore: "Low" | "Medium" | "High";
  approvedBy?: string;
}

export type TicketStatus = "open" | "in_progress" | "escalated" | "resolved";
export type TicketPriority = "Low" | "Medium" | "High" | "Urgent";
export type TicketSentiment = "Positive" | "Neutral" | "Frustrated";

export interface SupportTicket {
  id: string;
  customer: string;
  company: string;
  email: string;
  subject: string;
  message: string;
  category: "Billing" | "Technical" | "Account" | "Shipping" | "Refund";
  priority: TicketPriority;
  sentiment: TicketSentiment;
  status: TicketStatus;
  createdAt: string;
  slaMinutesLeft: number;
  aiDraftReply: string;
  aiConfidence: number;
  lastReply?: string;
  resolvedBy?: string;
}

export interface PaymentRecord {
  id: string;
  invoiceId: string;
  vendor: string;
  amount: number;
  method: "ACH Transfer" | "Corporate Card" | "Wire" | "Virtual Card";
  date: string;
  status: "Settled" | "Processing" | "Scheduled" | "Blocked";
  reference: string;
}

export type AuditOutcome = "executed" | "denied" | "flagged" | "drafted" | "reverted";

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: Role;
  channel: "AI Assistant" | "Manual UI" | "OCR Engine" | "Workflow Rule";
  action: string;
  target: string;
  department?: Department;
  outcome: AuditOutcome;
  details: string;
}

export interface WorkflowNotification {
  id: string;
  title: string;
  subtitle: string;
  type: "alert" | "approval" | "success" | "info";
  timestamp: string;
  read: boolean;
  targetTab: NavTab;
}

export interface NexFlowState {
  currentUser: UserProfile;
  invoices: Invoice[];
  leaveRequests: LeaveRequest[];
  purchaseOrders: PurchaseOrder[];
  tickets: SupportTicket[];
  payments: PaymentRecord[];
  auditLog: AuditEntry[];
  notifications: WorkflowNotification[];
  hoursSaved: number;
  tasksAutomated: number;
}

/* ---------- AI Assistant Types ---------- */

export interface TraceStep {
  label: string;
  value: string;
  status: "ok" | "warn" | "denied" | "info";
}

export interface DuplicatePair {
  primary: Invoice;
  duplicate: Invoice;
  similarity: number;
  matchedFields: string[];
}

export interface ChartDataPoint {
  name: string;
  value: number;
  secondary?: number;
}

export interface AssistantAction {
  id: string;
  label: string;
  variant: "primary" | "danger" | "secondary";
  type:
    | "approve_invoice"
    | "reject_invoice"
    | "pay_invoice"
    | "flag_duplicate"
    | "approve_leave"
    | "reject_leave"
    | "approve_po"
    | "reject_po"
    | "resolve_ticket"
    | "send_ticket_reply"
    | "create_invoice_from_ocr"
    | "create_po"
    | "submit_leave"
    | "bulk_approve_invoices"
    | "switch_role"
    | "navigate"
    | "download_csv"
    | "download_md";
  payload: Record<string, unknown>;
  executed?: boolean;
}

export interface AssistantBlock {
  type:
    | "kpis"
    | "invoices_table"
    | "leave_table"
    | "po_table"
    | "tickets_table"
    | "payments_table"
    | "audit_table"
    | "duplicates"
    | "chart"
    | "confirmation"
    | "ocr_preview"
    | "rbac_denied"
    | "report"
    | "approvals_summary";
  title?: string;
  data: Record<string, unknown>;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  timestamp: string;
  roleSnapshot?: Role;
  intent?: string;
  confidence?: number;
  rbacStatus?: "allowed" | "denied" | "n/a";
  trace?: TraceStep[];
  blocks?: AssistantBlock[];
  actions?: AssistantAction[];
  followUps?: string[];
  undoSnapshot?: {
    label: string;
    entityType: "invoice" | "leave" | "po" | "ticket";
    entityId: string;
    previousStatus: string;
  };
  undone?: boolean;
}
