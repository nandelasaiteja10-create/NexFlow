"use client";

import React, { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { useNexFlow } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";
import { Department } from "@/types/nexflow";
import { StatusBadge } from "@/components/StatusBadge";

export function PurchaseOrdersView() {
  const { state, approvePO, rejectPO, createPO } = useNexFlow();
  const [showForm, setShowForm] = useState(false);
  const [vendor, setVendor] = useState("");
  const [item, setItem] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [unitPrice, setUnitPrice] = useState(500);
  const [department, setDepartment] = useState<Department>("Engineering");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendor.trim() || !item.trim()) return;
    createPO({
      vendor: vendor.trim(),
      item: item.trim(),
      quantity,
      unitPrice,
      total: quantity * unitPrice,
      department,
    });
    setVendor("");
    setItem("");
    setQuantity(1);
    setUnitPrice(500);
    setShowForm(false);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Purchase Orders &amp; Procurement</h2>
          <p className="text-xs text-slate-500">
            Automated department budget verification &amp; vendor risk scoring
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-3.5 w-3.5" /> Create Purchase Order
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="grid gap-3 rounded-2xl border border-indigo-200 bg-white p-5 shadow-card sm:grid-cols-5 animate-fade-up"
        >
          <input
            required
            value={vendor}
            onChange={(e) => setVendor(e.target.value)}
            placeholder="Vendor name"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-indigo-400 focus:outline-none"
          />
          <input
            required
            value={item}
            onChange={(e) => setItem(e.target.value)}
            placeholder="Item description"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-indigo-400 focus:outline-none"
          />
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
            placeholder="Qty"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-indigo-400 focus:outline-none"
          />
          <input
            type="number"
            min={1}
            value={unitPrice}
            onChange={(e) => setUnitPrice(Math.max(1, Number(e.target.value)))}
            placeholder="Unit price ($)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-indigo-400 focus:outline-none"
          />
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value as Department)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-indigo-400 focus:outline-none"
          >
            <option>Engineering</option>
            <option>Operations</option>
            <option>Marketing</option>
            <option>Sales</option>
            <option>Finance</option>
            <option>HR</option>
          </select>
          <div className="flex items-center justify-between sm:col-span-5">
            <span className="text-xs font-semibold text-slate-700">
              Total: <span className="text-indigo-700">{formatCurrency(quantity * unitPrice)}</span>
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white"
              >
                Submit PO
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="nf-glass-card overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">PO ID</th>
                <th className="px-4 py-3">Item &amp; Vendor</th>
                <th className="px-4 py-3">Dept</th>
                <th className="px-4 py-3">Risk</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.purchaseOrders.map((po) => (
                <tr key={po.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3.5 font-mono font-bold text-slate-900">{po.id}</td>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-slate-900">
                      {po.quantity}× {po.item}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {po.vendor} · Budget left: {formatCurrency(po.budgetRemaining)}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">{po.department}</td>
                  <td className="px-4 py-3.5">
                    <StatusBadge value={po.aiRiskScore} />
                  </td>
                  <td className="px-4 py-3.5 text-right font-bold text-slate-900">
                    {formatCurrency(po.total)}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge value={po.status} />
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    {po.status === "pending" && (
                      <div className="inline-flex gap-1.5">
                        <button
                          onClick={() => approvePO(po.id, "Manual UI")}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700"
                        >
                          <Check className="h-3 w-3" /> Approve
                        </button>
                        <button
                          onClick={() => rejectPO(po.id, "Manual UI")}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-slate-500 hover:text-rose-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
