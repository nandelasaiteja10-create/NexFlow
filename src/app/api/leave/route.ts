import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { INITIAL_STATE } from "@/data/seed";

const createLeaveSchema = z.object({
  id: z.string().min(3),
  employeeName: z.string().min(2),
  employeeId: z.string().default("EMP-001"),
  department: z.enum(["Engineering", "Operations", "Marketing", "Sales", "Finance", "HR"]),
  type: z.enum(["Annual", "Sick", "Personal", "Parental"]),
  startDate: z.string().min(8),
  endDate: z.string().min(8),
  days: z.number().int().min(1).max(60),
  reason: z.string().min(2),
});

const patchLeaveSchema = z.object({
  id: z.string().min(3),
  status: z.enum(["pending", "approved", "rejected"]),
  reviewedBy: z.string().optional(),
});

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ source: "local-sandbox", data: INITIAL_STATE.leaveRequests });
  }
  const { data, error } = await supabase
    .from("leave_requests")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ source: "supabase-postgres", data });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createLeaveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid leave payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ source: "local-sandbox", data: parsed.data }, { status: 201 });
    }

    const { data: userData } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from("leave_requests")
      .insert({
        id: parsed.data.id,
        user_id: userData.user?.id || null,
        employee_name: parsed.data.employeeName,
        employee_id: parsed.data.employeeId,
        department: parsed.data.department,
        type: parsed.data.type,
        start_date: parsed.data.startDate,
        end_date: parsed.data.endDate,
        days: parsed.data.days,
        reason: parsed.data.reason,
        status: "pending",
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ source: "supabase-postgres", data }, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Bad request" },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = patchLeaveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ source: "local-sandbox", data: parsed.data });
    }

    const { data, error } = await supabase
      .from("leave_requests")
      .update({ status: parsed.data.status, reviewed_by: parsed.data.reviewedBy || null })
      .eq("id", parsed.data.id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ source: "supabase-postgres", data });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Bad request" },
      { status: 400 }
    );
  }
}
