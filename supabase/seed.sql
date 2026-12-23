-- Optional seed data for NexFlow AI (run after schema.sql)

insert into public.invoices (id, vendor, vendor_email, department, amount, tax, total, issue_date, due_date, status, po_ref, ocr_confidence, ai_summary, source)
values
  ('INV-1042', 'CloudScale Infrastructure', 'billing@cloudscale.io', 'Engineering', 8200, 656, 8856, '2026-12-10', '2026-12-30', 'pending', 'PO-2088', 99.1, 'Monthly GPU cluster hosting & auto-scaling compute.', 'ocr_upload'),
  ('INV-1043', 'SwiftLogistics Freight', 'ar@swiftlogistics.com', 'Operations', 3450, 276, 3726, '2026-11-22', '2026-12-15', 'overdue', 'PO-2075', 97.4, 'Express warehouse fulfillment batch #44. Payment overdue.', 'email_ingest'),
  ('INV-1044', 'CloudScale Infrastructure', 'billing@cloudscale.io', 'Engineering', 8200, 656, 8856, '2026-12-11', '2026-12-30', 'flagged', 'PO-2088', 98.7, 'DUPLICATE ALERT: Matches INV-1042.', 'email_ingest'),
  ('INV-1046', 'DataPulse Security', 'finance@datapulse.sec', 'Engineering', 14200, 1136, 15336, '2026-12-16', '2027-01-15', 'pending', 'PO-2092', 99.6, 'Annual SOC 2 Type II penetration testing renewal.', 'ocr_upload')
on conflict (id) do nothing;

insert into public.leave_requests (id, employee_name, employee_id, department, type, start_date, end_date, days, reason, status, balance_remaining, ai_recommendation, ai_note)
values
  ('LV-301', 'Elena Vance', 'EMP-108', 'Engineering', 'Annual', '2026-12-28', '2027-01-01', 4, 'Family year-end trip', 'pending', 14, 'approve', 'Sufficient balance; no sprint blocker.'),
  ('LV-302', 'Marcus Chen', 'EMP-114', 'Engineering', 'Sick', '2026-12-29', '2026-12-30', 2, 'Dental recovery', 'pending', 9, 'review', 'Overlaps with LV-301 in Engineering.')
on conflict (id) do nothing;

insert into public.purchase_orders (id, vendor, item, quantity, unit_price, total, department, requested_by, status, budget_remaining, ai_risk_score)
values
  ('PO-2091', 'TechGear Pro', 'MacBook Pro 14" M4 (32GB)', 5, 2150, 10750, 'Engineering', 'Elena Vance', 'pending', 42000, 'Low'),
  ('PO-2093', 'Summit Events Co.', 'Q1 Customer Summit Booth & AV', 1, 7800, 7800, 'Marketing', 'Sofia Patel', 'pending', 19400, 'Medium')
on conflict (id) do nothing;

insert into public.support_tickets (id, customer, company, email, subject, message, category, priority, sentiment, status, sla_minutes_left, ai_draft_reply, ai_confidence)
values
  ('TKT-882', 'Jordan Lee', 'Helios Retail', 'jordan@heliosretail.com', 'Duplicate charge on December subscription', 'Our card shows two identical $1,490 charges on Dec 19.', 'Refund', 'Urgent', 'Frustrated', 'escalated', 38, 'Hi Jordan, I verified the double charge and initiated an immediate refund.', 96)
on conflict (id) do nothing;
