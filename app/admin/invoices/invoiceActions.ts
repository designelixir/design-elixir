'use server';

import { createAdminClient } from '@/app/utils/supabase/server';
import { InvoiceFields, PDFLineItem, SelectedClientData } from '../types/globalTypes';
import { PaymentEntry } from './PaymentEntry';

export async function saveInvoice(
  fields: InvoiceFields,
  items: PDFLineItem[],
  payments: PaymentEntry[],
  selectedClient: SelectedClientData | null,
) {
  const supabase = await createAdminClient();

  const lineItemsTotal = items.reduce((s, i) => s + i.qty * i.rate, 0);

  // Summarize payments onto the invoice (single method = first, fees = sum)
  const totalFees = payments.reduce((s, p) => s + (p.fees || 0), 0);
  const firstPayment = payments[0];

  const { data, error } = await supabase.from('invoices').upsert({
    id: fields.invNumber || `${new Date().toISOString().split('T')[0].replace(/-/g, '')}_DRAFT`,

    invoice_date: fields.invDate || null,
    invoice_due: fields.invDue || null,

    // Client — pulled from selectedClient where possible
    client_id: selectedClient?.client_id ? Number(selectedClient.client_id) : null,

    client_first: selectedClient?.client_first ?? fields.toName.split(' ')[0] ?? '',
    client_last: selectedClient?.client_last ?? fields.toName.split(' ').slice(1).join(' ') ?? '',
    client_email: fields.toEmail,
    client_phone: fields.toPhone || null,

    // Project
    project_id: selectedClient?.project_id ? Number(selectedClient.project_id) : null,
    project_name: fields.invProject || null,

    // Line items
    line_items: items,
    line_items_total: lineItemsTotal,

    // Adjustments
    adjustments: fields.adjustments || null,
    adjustments_descriptor: fields.adjustmentsDesc || null,

    // Notes
    notes: fields.notes || null,

    // Payment
    paid: fields.paid,
    payment_method: firstPayment?.method ?? null,
    fees: totalFees || null,
    date_payment_received: firstPayment?.date_received ?? null,

    // Always save as draft until explicitly published
    draft: true,
  }, { onConflict: 'id' }).select().single();

  if (error) throw new Error(error.message);
  return data;
}
export async function getInvoice(id: string) {
  const supabase = await createAdminClient();
  const decodedId = decodeURIComponent(id);
  
  const { data, error } = await supabase
    .from('invoices')
    .select('*')
    .eq('id', decodedId)
    .single();
    
  if (error) throw new Error(error.message);
  return data;
}

export async function applyInvoiceToTimeEntries(
  invoiceId: string,
  entryIds: string[],
  projectHourly?: number,
) {
  if (entryIds.length === 0) return;
  const supabase = await createAdminClient();

  // 1. Stamp invoice_id on each time entry
  const { error: updateError } = await supabase
    .from('time-tracking')
    .update({ invoice_id: invoiceId })
    .in('id', entryIds);
  if (updateError) throw new Error(updateError.message);

  // 2. Fetch the entries to sum time_lapsed
  const { data: entries, error: fetchError } = await supabase
    .from('time-tracking')
    .select('time_lapsed')
    .in('id', entryIds);
  if (fetchError) throw new Error(fetchError.message);

  const totalSeconds = entries?.reduce((s, e) => s + (e.time_lapsed || 0), 0) ?? 0;
  const totalHours = totalSeconds / 3600;
  const hourlyRate = projectHourly ?? 50;
  const timeEntriesSum = parseFloat((totalHours * hourlyRate).toFixed(2));

  // 3. Update the invoice with time totals
  const { error: invoiceError } = await supabase
    .from('invoices')
    .update({
      time_entries: entryIds,
      time_entries_sum: timeEntriesSum,
    })
    .eq('id', invoiceId);
  if (invoiceError) throw new Error(invoiceError.message);
}