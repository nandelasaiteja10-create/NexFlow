import { Role, UserProfile } from "@/types/nexflow";

export type Permission =
  | "invoice:read_all"
  | "invoice:approve"
  | "invoice:approve_high_value"
  | "invoice:reject"
  | "invoice:pay"
  | "invoice:flag"
  | "invoice:create_ocr"
  | "leave:read_all"
  | "leave:read_own"
  | "leave:approve"
  | "leave:submit"
  | "po:read_all"
  | "po:create"
  | "po:approve"
  | "ticket:read_all"
  | "ticket:resolve"
  | "report:generate"
  | "audit:read"
  | "payment:read_all";

export const ROLE_PROFILES: Record<Role, UserProfile> = {
  admin: {
    id: "USR-001",
    name: "Saiteja Rao",
    title: "VP of Operations",
    email: "saiteja@nexflow.ai",
    role: "admin",
    department: "Operations",
    avatarInitials: "SR",
    avatarColor: "from-indigo-500 to-violet-600",
  },
  finance: {
    id: "USR-002",
    name: "Priya Sharma",
    title: "Finance Manager",
    email: "priya.sharma@nexflow.ai",
    role: "finance",
    department: "Finance",
    avatarInitials: "PS",
    avatarColor: "from-emerald-500 to-teal-600",
  },
  employee: {
    id: "USR-003",
    name: "Alex Rivera",
    title: "Product Designer",
    email: "alex.rivera@nexflow.ai",
    role: "employee",
    department: "Engineering",
    avatarInitials: "AR",
    avatarColor: "from-amber-500 to-orange-600",
  },
};

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  admin: [
    "invoice:read_all",
    "invoice:approve",
    "invoice:approve_high_value",
    "invoice:reject",
    "invoice:pay",
    "invoice:flag",
    "invoice:create_ocr",
    "leave:read_all",
    "leave:read_own",
    "leave:approve",
    "leave:submit",
    "po:read_all",
    "po:create",
    "po:approve",
    "ticket:read_all",
    "ticket:resolve",
    "report:generate",
    "audit:read",
    "payment:read_all",
  ],
  finance: [
    "invoice:read_all",
    "invoice:approve",
    "invoice:approve_high_value",
    "invoice:reject",
    "invoice:pay",
    "invoice:flag",
    "invoice:create_ocr",
    "leave:read_own",
    "leave:submit",
    "po:read_all",
    "po:create",
    "po:approve",
    "ticket:read_all",
    "report:generate",
    "audit:read",
    "payment:read_all",
  ],
  employee: [
    "leave:read_own",
    "leave:submit",
    "po:create",
    "ticket:read_all",
    "ticket:resolve",
    "invoice:create_ocr",
  ],
};

export const ROLE_LABELS: Record<Role, { label: string; badge: string; desc: string }> = {
  admin: {
    label: "Admin (VP Ops)",
    badge: "Full Access",
    desc: "All workflows, approvals, payments, HR, reports & audit logs",
  },
  finance: {
    label: "Finance Manager",
    badge: "Finance Scope",
    desc: "Invoices, POs, payments & reports; HR approvals restricted",
  },
  employee: {
    label: "Employee",
    badge: "Self-Service",
    desc: "Own leave requests, ticket replies & PO drafts; approvals restricted",
  },
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function requiredRoleLabel(permission: Permission): string {
  if (permission.startsWith("leave:approve")) return "Admin (VP of Operations)";
  if (permission.startsWith("invoice:") || permission.startsWith("payment:") || permission.startsWith("po:approve")) {
    return "Finance Manager or Admin";
  }
  if (permission === "audit:read" || permission === "report:generate") {
    return "Finance Manager or Admin";
  }
  return "Admin";
}
