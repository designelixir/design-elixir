'use client';

import { useEffect, useState } from 'react';
import { fetchInvoicesAction } from '@/app/admin/actions/invoiceActions';
import { Invoice } from '@/app/admin/types/globalTypes';
import Link from 'next/link';

interface InvoiceListProps {
  clientId?: string;
  projectId?: string;
  showCreateButton?: boolean;
}

type FilterType = 'all' | 'paid' | 'unpaid';

export default function InvoiceList({ clientId, projectId, showCreateButton = true }: InvoiceListProps) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FilterType>('unpaid');

  useEffect(() => {
    fetchInvoices();
  }, [activeFilter, clientId, projectId]);

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const data = await fetchInvoicesAction({ clientId, projectId, filterPaid: activeFilter });
      setInvoices(data || []);
    } catch (err) {
      console.error('Error fetching invoices:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number): string => {
    if (!seconds) return '00:00:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const calculateTimeTotal = (invoice: Invoice): number => {
    if (!invoice.project_hourly || !invoice.time_entries_sum) return 0;
    return (invoice.time_entries_sum / 3600) * invoice.project_hourly;
  };

  const calculateGrandTotal = (invoice: Invoice): number => {
    return calculateTimeTotal(invoice)
      + (invoice.line_items_total || 0)
      + (invoice.project_costs || 0)
      + (invoice.adjustments || 0)
      - (invoice.fees || 0);
  };

  const filters: { id: FilterType; label: string }[] = [
    { id: 'unpaid', label: 'Unpaid' },
    { id: 'paid', label: 'Paid' },
    { id: 'all', label: 'All' },
  ];

  const filteredInvoices = invoices.filter(inv => {
    if (activeFilter === 'paid') return inv.paid;
    if (activeFilter === 'unpaid') return !inv.paid;
    return true;
  });

  return (
    <div className="flex-start-start flex-column full-width">

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0', borderBottom: '2px solid var(--white-1, #e0e0e0)', marginBottom: '24px' }}>
        {filters.map(f => (
          <button
            key={f.id}
            onClick={() => setActiveFilter(f.id)}
            className={activeFilter === f.id ? 'tab-button tab-button-active' : 'tab-button'}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div>Loading invoices...</div>
      ) : filteredInvoices.length === 0 ? (
        <p style={{ opacity: 0.5 }}>No invoices found.</p>
      ) : (
        <table className="full-width">
          <thead>
            <tr>
              <th>Invoice ID</th>
              <th>Client</th>
              <th>Project</th>
              <th>Time Total</th>
              <th>Time Amount</th>
              <th>Line Items</th>
              <th>Grand Total</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredInvoices.map((invoice) => {
              const timeTotal = calculateTimeTotal(invoice);
              const grandTotal = calculateGrandTotal(invoice);
              return (
                <tr key={invoice.id} style={{ opacity: invoice.paid ? 0.6 : 1 }}>
                  <td>
                    <Link href={`/invoices/${invoice.id}`}>
                      <strong>{invoice.id}</strong>
                    </Link>
                  </td>
                  <td>{invoice.client_first} {invoice.client_last}</td>
                  <td>{invoice.project_name || 'N/A'}</td>
                  <td><strong>{formatTime(invoice.time_entries_sum)}</strong></td>
                  <td>
                    {invoice.project_hourly
                      ? <span style={{ color: 'green' }}>${timeTotal.toFixed(2)}</span>
                      : <span>N/A</span>
                    }
                  </td>
                  <td>
                    <span style={{ color: 'green' }}>${invoice.line_items_total?.toFixed(2) || '0.00'}</span>
                  </td>
                  <td>
                    <strong style={{ color: 'green', fontSize: '16px' }}>${grandTotal.toFixed(2)}</strong>
                  </td>
                  <td>
                    {invoice.paid
                      ? <span style={{ color: 'green', fontWeight: 'bold' }}>✓ Paid</span>
                      : <span style={{ color: 'orange', fontWeight: 'bold' }}>Unpaid</span>
                    }
                  </td>
                  <td>
                    <Link href={`/invoices/${invoice.id}`}>
                      <button className="system-button">View</button>
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}