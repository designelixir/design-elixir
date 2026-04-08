'use client';

import { useState, useRef } from 'react';
import { InvoiceFields, PDFLineItem, SelectedClientData } from '../types/globalTypes';
import SearchAndSelectClient from '../components/SearchAndSelectClient';
import PaymentFields from './PaymentEntry';
import { PaymentEntry } from './PaymentEntry';
import TimeTrackedList from '../time-tracking/TimeTrackedList';

type Tab = 'details' | 'items' | 'time' | 'payments';

const TABS: { id: Tab; label: string }[] = [
  { id: 'details', label: 'Details' },
  { id: 'items', label: 'Line Items' },
  { id: 'time', label: 'Time' },
  { id: 'payments', label: 'Payments' },
];

function emptyDraft(rate = 0): Omit<PDFLineItem, 'id'> {
  return { desc: '', qty: 1, qtyDisplay: '1', rate, type: 'hourly' };
}

interface PDFToolbarProps {
  fields: InvoiceFields;
  items: PDFLineItem[];
  selectedClient: SelectedClientData | null;
  onFieldChange: (key: keyof InvoiceFields, val: string | boolean | number) => void;
  onItemUpdate: (id: number, patch: Partial<PDFLineItem>) => void;
  onItemAdd: (item: Omit<PDFLineItem, 'id'>) => void;
  onItemRemove: (id: number) => void;
  onClientSelect: (client: SelectedClientData | null) => void;
  onClientClear: () => void;
  invoiceTotal: number;
  payments: PaymentEntry[];
  onPaymentsChange: (payments: PaymentEntry[]) => void;
  defaultRate?: number;
  onTimeEntrySelectionChange: (ids: string[]) => void;
}

export default function PDFToolbar({
  fields,
  items,
  selectedClient,
  onFieldChange,
  onItemUpdate,
  onItemAdd,
  onItemRemove,
  onClientSelect,
  onClientClear,
  invoiceTotal,
  payments,
  onPaymentsChange,
  onTimeEntrySelectionChange,
  defaultRate = 0,
}: PDFToolbarProps) {
  const [tab, setTab] = useState<Tab>('details');
  const [draft, setDraft] = useState<Omit<PDFLineItem, 'id'>>(emptyDraft(defaultRate));
  const [selectedTimeEntryIds, setSelectedTimeEntryIds] = useState<string[]>([]);

  const updateDraft = (patch: Partial<Omit<PDFLineItem, 'id'>>) =>
    setDraft(prev => ({ ...prev, ...patch }));

  const commitDraft = () => {
    if (!draft.desc.trim()) return;
    onItemAdd(draft);
    setDraft(emptyDraft(defaultRate));
  };

  const handleTimeSelection = (ids: string[]) => {
    setSelectedTimeEntryIds(ids);
    onTimeEntrySelectionChange(ids);
  };

  const subtotal = items.reduce((s, i) => s + i.qty * i.rate, 0);

  return (
    <div className="pdf-toolbar-wrapper">

      {/* Tabs */}
      <div className='pdf-toolbar-tabs-wrapper flex-center-start'>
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
            <div className='flex-start-start flex-column form-input-wrapper'>
              <label>Client</label>
              <SearchAndSelectClient
                selectedClient={selectedClient}
                onClientSelect={(client) => {
                  if (!client) { onClientClear(); return; }
                  onClientSelect(client);
                }}
              />
            </div>
            <div className='flex-start-start flex-column form-input-wrapper'>
              <label>Invoice date</label>
              <input type='date' value={fields.invDate} onChange={e => onFieldChange('invDate', e.target.value)} />
            </div>
            <div className='flex-start-start flex-column form-input-wrapper'>
              <label>Due date</label>
              <input type='date' value={fields.invDue} onChange={e => onFieldChange('invDue', e.target.value)} />
            </div>
            <div className='flex-start-start flex-column form-input-wrapper'>
              <label>Notes</label>
              <textarea value={fields.notes} onChange={e => onFieldChange('notes', e.target.value)} rows={4} placeholder='Visible to client…' />
            </div>
          </>
        )}

        {/* LINE ITEMS TAB */}
        {tab === 'items' && (
          <>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr className='pdf-line-items-table'>
                  <th>Description</th>
                  <th style={{ textAlign: 'left', width: '70px' }}>Type</th>
                  <th style={{ textAlign: 'right', width: '48px' }}>Qty</th>
                  <th style={{ textAlign: 'right', width: '70px' }}>Rate</th>
                  <th style={{ textAlign: 'right', width: '64px' }}>Total</th>
                  <th style={{ width: '28px' }}></th>
                </tr>
              </thead>
              <tbody>

                {/* Committed items */}
                {items.map(item => (
                  <tr className='pdf-line-items-table' key={item.id}>
                    <td>
                      <input value={item.desc} onChange={e => onItemUpdate(item.id, { desc: e.target.value })} placeholder='Description' style={{ width: '100%' }} />
                    </td>
                    <td>
                      <select
                        value={item.type}
                        onChange={e => onItemUpdate(item.id, { type: e.target.value as PDFLineItem['type'] })}
                        style={{ width: '68px', fontSize: '12px' }}
                      >
                        <option value="hourly">Hourly</option>
                        <option value="fixed">Fixed</option>
                        <option value="other">Other</option>
                      </select>
                    </td>
                    <td>
                      <input
                        value={item.qtyDisplay}
                        onChange={e => {
                          const raw = e.target.value;
                          if (/^\d*\.?\d?$/.test(raw)) {
                            onItemUpdate(item.id, { qtyDisplay: raw, qty: parseFloat(raw) || 0 });
                          }
                        }}
                        placeholder='1'
                        style={{ width: '44px', textAlign: 'right' }}
                      />
                    </td>
                    <td style={{ padding: '3px 2px' }}>
                      <input
                        type='number'
                        value={item.rate || ''}
                        onChange={e => onItemUpdate(item.id, { rate: parseFloat(e.target.value) || 0 })}
                        placeholder='0'
                        style={{ width: '64px', textAlign: 'right' }}
                      />
                    </td>
                    <td style={{ textAlign: 'right', fontSize: '12px', padding: '3px 4px', whiteSpace: 'nowrap' }}>
                      ${(item.qty * item.rate).toFixed(2)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        onClick={() => onItemRemove(item.id)}
                        className='button'
                        style={{ opacity: 0.4, fontSize: '24px', fontWeight: '200', padding: '5px 10px', lineHeight: '24px' }}
                      >×</button>
                    </td>
                  </tr>
                ))}

                {/* Draft row */}
                <tr>
                  <td style={{ padding: '3px 2px' }}>
                    <input
                      value={draft.desc}
                      onChange={e => updateDraft({ desc: e.target.value })}
                      placeholder='Description'
                      style={{ width: '100%' }}
                    />
                  </td>
                  <td style={{ padding: '3px 2px' }}>
                    <select
                      value={draft.type}
                      onChange={e => updateDraft({ type: e.target.value as PDFLineItem['type'] })}
                      style={{ width: '68px', fontSize: '12px' }}
                    >
                      <option value="hourly">Hourly</option>
                      <option value="fixed">Fixed</option>
                      <option value="other">Other</option>
                    </select>
                  </td>
                  <td style={{ padding: '3px 2px' }}>
                    <input
                      value={draft.qtyDisplay}
                      onChange={e => {
                        const raw = e.target.value;
                        if (/^\d*\.?\d?$/.test(raw)) {
                          updateDraft({ qtyDisplay: raw, qty: parseFloat(raw) || 0 });
                        }
                      }}
                      placeholder='1'
                      style={{ width: '44px', textAlign: 'right' }}
                    />
                  </td>
                  <td style={{ padding: '3px 2px' }}>
                    <input
                      type='number'
                      value={draft.rate || ''}
                      onChange={e => updateDraft({ rate: parseFloat(e.target.value) || 0 })}
                      placeholder='0'
                      style={{ width: '64px', textAlign: 'right' }}
                    />
                  </td>
                  <td style={{ textAlign: 'right', fontSize: '12px', padding: '3px 4px', whiteSpace: 'nowrap', opacity: 0.4 }}>
                    ${(draft.qty * draft.rate).toFixed(2)}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      onClick={commitDraft}
                      className='button'
                      title='Add to invoice'
                      style={{ fontSize: '24px', fontWeight: '200', padding: '5px 10px', lineHeight: '24px' }}
                    >+</button>
                  </td>
                </tr>

              </tbody>
            </table>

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
                    onChange={e => onFieldChange('adjustments', e.target.value)}
                    placeholder='0.00'
                    style={{ width: '80px', textAlign: 'right' }}
                  />
                </div>
              </div>
              <input
                value={fields.adjustmentsDesc}
                onChange={e => onFieldChange('adjustmentsDesc', e.target.value)}
                placeholder='Adjustment description…'
                style={{ width: '100%', fontSize: '12px' }}
              />
            </div>

            <div style={{ paddingTop: '8px', borderTop: '0.5px solid var(--border)', display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
              <strong>Total</strong>
              <strong>${(subtotal - (parseFloat(String(fields.adjustments)) || 0)).toFixed(2)}</strong>
            </div>
          </>
        )}

        {/* TIME TAB */}
        {tab === 'time' && (
          <TimeTrackedList
            showCalculations={false}
            allowProjectSelection={!selectedClient}
            loadStyle='byWeeks'
            selectedEntries={selectedTimeEntryIds}
            onSelectionChange={handleTimeSelection}
            filterProjectIds={selectedClient ? [selectedClient.project_id] : undefined}
          />
        )}

        {/* PAYMENTS TAB */}
        {tab === 'payments' && (
          <PaymentFields
            invoice={{ paid: fields.paid } as any}
            invoiceTotal={invoiceTotal}
            initialPayments={payments}
            onChange={onPaymentsChange}
          />
        )}

      </div>
    </div>
  );
}