import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { INITIAL_STATE } from "@/data/seed";

const createPoSchema = z.object({
  id: z.string().min(3),
  vendor: z.string().min(2),
  item: z.string().min(2),
  quantity: z.number().int().min(1),
  unitPrice: z.number().nonnegative(),
  total: z.number().positive(),
  department: z.enum(["Engineering", "Operations", "Marketing", "Sales", "Finance", "HR"]),
  requestedBy: z.string().min(2),
});

const patchPoSchema = z.object({
  id: z.string().min(3),
  status: z.enum(["draft", "pending", "approved", "fulfilled", "rejected"]),
  approvedBy: z.string().optional(),
});

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ source: "local-sandbox", data: INITIAL_STATE.purchaseOrders });
  }
  const { data, error } = await supabase
    .from("purchase_orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ source: "supabase-postgres", data });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createPoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid PO payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ source: "local-sandbox", data: parsed.data }, { status: 201 });
    }

    const { data: userData } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from("purchase_orders")
      .insert({
        id: parsed.data.id,
        user_id: userData.user?.id || null,
        vendor: parsed.data.vendor,
        item: parsed.data.item,
        quantity: parsed.data.quantity,
        unit_price: parsed.data.unitPrice,
        total: parsed.data.total,
        department: parsed.data.department,
        requested_by: parsed.data.requestedBy,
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
    const parsed = patchPoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ source: "local-sandbox", data: parsed.data });
    }

    const { data, error } = await supabase
      .from("purchase_orders")
      .update({ status: parsed.data.status, approved_by: parsed.data.approvedBy || null })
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
