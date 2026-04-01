'use client';

import { useState, useEffect } from 'react';
import { InvoiceFields, PDFLineItem, SelectedClientData } from '../types/globalTypes';
import SearchAndSelectClient from '../components/SearchAndSelectClient';
import PDFPreview from './PDFPreview';
import { createClient } from '@/app/utils/supabase/client';

type Tab = 'details' | 'items';

const TABS: { id: Tab; label: string }[] = [
  { id: 'details', label: 'Details' },
  { id: 'items', label: 'Line Items & Notes' },
];

let nextId = 4;

function generateInvoiceNumber(clientId: string | number): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const shortId = String(clientId).slice(0, 6).toUpperCase();
  return `${year}${month}${day}-${shortId}`;
}

const DEFAULT_FIELDS: InvoiceFields = {
  fromName: 'Design Elixir Studio',
  fromEmail: 'megan@designelixir.studio',
  fromPhone: '303.960.1941',
  fromAddress: '6451 E Highway 82, Unit D\nTwin Lakes, CO 81251',
  toName: '',
  toEmail: '',
  toPhone: '',
  toDetails: '',
  invNumber: '',
  invDate: new Date().toISOString().split('T')[0],
  invDue: '',
  invProject: '',
  paid: false,
  paidDate: '',
  notes: 'Thank you for your business!',
  terms: '',
  footer: '',
  adjustments: 0,
  adjustmentsDesc: '',
};

export default function PDFToolbar() {
    const [tab, setTab] = useState<Tab>('details');
    const [showPreview, setShowPreview] = useState(false);
    const [selectedClient, setSelectedClient] = useState<SelectedClientData | null>(null);
    const [items, setItems] = useState<PDFLineItem[]>([
  { id: 1, desc: '', qty: 1, qtyDisplay: '1', rate: 0, type: 'hourly' },
  { id: 2, desc: '', qty: 1, qtyDisplay: '1', rate: 0, type: 'hourly' },
  { id: 3, desc: '', qty: 1, qtyDisplay: '1', rate: 0, type: 'hourly' },
]);
  const [fields, setFields] = useState<InvoiceFields>(DEFAULT_FIELDS);

useEffect(() => {
  if (!selectedClient) return;
  const fetchClientDetails = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('clients')
      .select('client_email, client_phone, client_billable_rate')
      .eq('id', selectedClient.client_id)
      .single();

    const billingRate = data?.client_billable_rate || 0;

    setFields(prev => ({
    ...prev,
    toName: `${selectedClient.client_first} ${selectedClient.client_last}`,
    toEmail: data?.client_email || '',
    toPhone: data?.client_phone || '',
    invNumber: generateInvoiceNumber(selectedClient.client_id),
    invProject: selectedClient.project_name || '',  // ← add this
    }));

    // Set billing rate as default on all existing line items
    if (billingRate > 0) {
      setItems(prev => prev.map(item => ({
        ...item,
        rate: item.rate === 0 ? billingRate : item.rate,
      })));
    }
  };
  fetchClientDetails();
}, [selectedClient]);

  const set = (key: keyof InvoiceFields, val: string | boolean | number) =>
  setFields(prev => ({ ...prev, [key]: val }));

  const updateItem = (id: number, patch: Partial<PDFLineItem>) =>
    setItems(prev => prev.map(i => i.id === id ? { ...i, ...patch } : i));

const addItem = () => setItems(prev => [...prev, { id: nextId++, desc: '', qty: 1, qtyDisplay: '1', rate: 0, type: 'hourly' }]);
  const removeItem = (id: number) => setItems(prev => prev.filter(i => i.id !== id));

  const subtotal = items.reduce((s, i) => s + i.qty * i.rate, 0);

  const clearClient = () => {
    setSelectedClient(null);
    setFields(prev => ({ ...prev, toName: '', toEmail: '', toPhone: '', invNumber: '' }));
  };

  return (
    <div className='flex-start-start full-width' style={{ height: 'calc(100vh - 80px)', gap: 0 }}>

      {/* Preview */}
      <PDFPreview
        fields={fields}
        items={items}
        show={showPreview}
        onToggle={() => setShowPreview(p => !p)}
      />

      {/* Right Panel */}
      <div style={{ width: '340px', minWidth: '340px', borderLeft: '0.5px solid var(--border)', display: 'flex', flexDirection: 'column', overflow: 'hidden', height: '100%' }}>

        {/* Tabs */}
        <div style={{ display: 'flex', borderBottom: '0.5px solid var(--border)' }}>
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={tab === t.id ? 'tab-button tab-button-active' : 'tab-button'}
              style={{ flex: 1, fontSize: '12px' }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className='pdf-tab-container'>

          {/* DETAILS TAB */}
          {tab === 'details' && (
            <>
              {/* Client */}
              <p className='no-text-spacing' style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em', paddingBottom: '8px', borderBottom: '0.5px solid var(--border)' }}>
                Client
              </p>

              <SearchAndSelectClient
                selectedClient={selectedClient}
                onClientSelect={(client) => {
                  if (!client) { clearClient(); return; }
                  setSelectedClient(client);
                }}
              />

              {!selectedClient && 
                <>
                  <p className='no-text-spacing' style={{ fontSize: '11px', opacity: 0.5 }}>Or enter manually:</p>
                  {([['toName', 'Name'], ['toEmail', 'Email'], ['toPhone', 'Phone']] as [keyof InvoiceFields, string][]).map(([key, label]) => (
                    <div key={key} className='flex-start-start flex-column form-input-wrapper'>
                      <label>{label}</label>
                      <input value={fields[key] as string} onChange={e => set(key, e.target.value)} placeholder={label} />
                    </div>
                  ))}
                </>
              }

              {/* Invoice details */}
              <p className='no-text-spacing' style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em', paddingBottom: '8px', borderBottom: '0.5px solid var(--border)', marginTop: '4px' }}>
                Invoice
              </p>

              <div className='flex-start-start flex-column form-input-wrapper'>
                <label>Invoice number</label>
                <input value={fields.invNumber} onChange={e => set('invNumber', e.target.value)} placeholder='Auto-generated on client select' />
              </div>
              <div className='flex-start-start flex-column form-input-wrapper'>
                <label>Invoice date</label>
                <input type='date' value={fields.invDate} onChange={e => set('invDate', e.target.value)} />
              </div>
              <div className='flex-start-start flex-column form-input-wrapper'>
                <label>Due date</label>
                <input type='date' value={fields.invDue} onChange={e => set('invDue', e.target.value)} />
              </div>

              <div className='flex-start-start flex-column form-input-wrapper'>
                <label>Status</label>
                <div className='flex-center-start' style={{ gap: '8px' }}>
                  <label className='switch'>
                    <input type='checkbox' checked={fields.paid} onChange={e => set('paid', e.target.checked)} />
                    <span className='slider'></span>
                  </label>
                  <span style={{ fontSize: '12px' }}>{fields.paid ? 'Paid' : 'Unpaid'}</span>
                </div>
              </div>
              {fields.paid && (
                <div className='flex-start-start flex-column form-input-wrapper'>
                  <label>Date paid</label>
                  <input type='date' value={fields.paidDate} onChange={e => set('paidDate', e.target.value)} />
                </div>
              )}
            </>
          )}

          {/* LINE ITEMS + NOTES TAB */}
          {tab === 'items' && (
            <>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                <tr>
                    <th style={{ textAlign: 'left', fontSize: '10px', color: 'var(--color-text-secondary)', paddingBottom: '6px', fontWeight: 500 }}>Description</th>
                    <th style={{ textAlign: 'left', fontSize: '10px', color: 'var(--color-text-secondary)', paddingBottom: '6px', fontWeight: 500, width: '70px' }}>Type</th>
                    <th style={{ textAlign: 'right', fontSize: '10px', color: 'var(--color-text-secondary)', paddingBottom: '6px', fontWeight: 500, width: '48px' }}>Qty</th>
                    <th style={{ textAlign: 'right', fontSize: '10px', color: 'var(--color-text-secondary)', paddingBottom: '6px', fontWeight: 500, width: '70px' }}>Rate</th>
                    <th style={{ textAlign: 'right', fontSize: '10px', color: 'var(--color-text-secondary)', paddingBottom: '6px', fontWeight: 500, width: '64px' }}>Total</th>
                    <th style={{ width: '24px' }}></th>
                </tr>
                </thead>
                <tbody>
                  {items.map(item => (
                    <tr key={item.id}>
                      <td style={{ padding: '3px 2px' }}>
                        <input value={item.desc} onChange={e => updateItem(item.id, { desc: e.target.value })} placeholder='Description' style={{ width: '100%' }} />
                      </td>
                      <td style={{ padding: '3px 2px' }}>
                        <select
                            value={item.type}
                            onChange={e => updateItem(item.id, { type: e.target.value as PDFLineItem['type'] })}
                            style={{ width: '68px', fontSize: '12px' }}
                        >
                            <option value="hourly">Hourly</option>
                            <option value="fixed">Fixed</option>
                            <option value="other">Other</option>
                        </select>
                        </td>
                      <td style={{ padding: '3px 2px' }}>
                        <input
                            value={item.qtyDisplay}
                            onChange={e => {
                            const raw = e.target.value;
                            if (/^\d*\.?\d?$/.test(raw)) {
                                updateItem(item.id, {
                                qtyDisplay: raw,
                                qty: parseFloat(raw) || 0,
                                });
                            }
                            }}
                            placeholder='1'
                            style={{ width: '44px', textAlign: 'right' }}
                        />
                        </td>
                      <td style={{ padding: '3px 2px' }}>
                        <input type='number' value={item.rate || ''} onChange={e => updateItem(item.id, { rate: parseFloat(e.target.value) || 0 })} placeholder='0' style={{ width: '64px', textAlign: 'right' }} />
                      </td>
                      <td style={{ textAlign: 'right', fontSize: '12px', padding: '3px 4px', whiteSpace: 'nowrap' }}>
                        ${(item.qty * item.rate).toFixed(2)}
                      </td>
                      <td>
                        <button onClick={() => removeItem(item.id)} className='icon-button' style={{ opacity: 0.4, fontSize: '14px' }}>×</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <button onClick={addItem} className='system-button' style={{ width: '100%', border: '0.5px dashed', padding: '8px' }}>
                + Add line item
              </button>

              <div style={{ paddingTop: '8px', borderTop: '0.5px solid var(--border)', display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
  <span>Subtotal</span>
  <strong>${subtotal.toFixed(2)}</strong>
</div>

<div style={{ paddingTop: '8px', borderTop: '0.5px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
  <div className='flex-center-spacebetween'>
    <span style={{ fontSize: '13px' }}>Adjustments</span>
    <div className='flex-center-end' style={{ gap: '6px' }}>
      <span style={{ fontSize: '12px', opacity: 0.5 }}>−</span>
      <input
        type='number'
        value={fields.adjustments ?? ''}
        onChange={e => set('adjustments', e.target.value)}
        placeholder='0.00'
        style={{ width: '80px', textAlign: 'right' }}
      />
    </div>
  </div>
  <input
    value={fields.adjustmentsDesc}
    onChange={e => set('adjustmentsDesc', e.target.value)}
    placeholder='Adjustment description…'
    style={{ width: '100%', fontSize: '12px' }}
  />
</div>

<div style={{ paddingTop: '8px', borderTop: '0.5px solid var(--border)', display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
  <strong>Total</strong>
  <strong>${(subtotal - (parseFloat(String(fields.adjustments)) || 0)).toFixed(2)}</strong>
</div>

              {/* Notes */}
              <div className='flex-start-start flex-column form-input-wrapper' style={{ marginTop: '8px' }}>
                <label>Notes</label>
                <textarea value={fields.notes} onChange={e => set('notes', e.target.value)} rows={4} placeholder='Visible to client…' />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}