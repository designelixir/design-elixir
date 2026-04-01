'use client';

import dynamic from 'next/dynamic';
import { Document, Page, Text, View, Image as PDFImage, Link } from '@react-pdf/renderer';
import { pdfStyles as s } from '@/app/lib/pdfStyles';
import { InvoiceFields, PDFLineItem } from '../types/globalTypes';
import NextLink from 'next/link';

const PDFViewer = dynamic(() => import('@react-pdf/renderer').then(m => m.PDFViewer), { ssr: false });
const PDFDownloadLink = dynamic(() => import('@react-pdf/renderer').then(m => m.PDFDownloadLink), { ssr: false });

function fmtDate(str: string) {
  if (!str) return '—';
  return new Date(str + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric'
  });
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}

function InvoiceDocument({ fields, items }: { fields: InvoiceFields; items: PDFLineItem[] }) {
  const subtotal = items.reduce((sum, i) => sum + i.qty * i.rate, 0);
  const adjustments = parseFloat(String(fields.adjustments)) || 0;
  const total = subtotal - adjustments;
const visibleItems = items.length >= 5 ? items : [
  ...items,
  ...Array.from({ length: 5 - items.length }, (_, i) => ({
    id: -i,
    desc: '',
    qty: 0,
    qtyDisplay: '',
    rate: 0,
    type: 'other' as const,
  }))
];


  return (
    <Document>
      <Page size="LETTER" style={s.page}>

        {/* ── Header image ── */}
        
        <View style={s.header}>
            <View>
                <Text style={s.headerLabel}>Project Invoice</Text>
            </View>
            <PDFImage src="/DE-Full-Logo.png" style={s.headerImage} />
        </View>

        <View style={s.body}>

          {/* ── Invoice date + number ── */}
          <Text style={s.invoiceDate}>{fmtDate(fields.invDate)}</Text>
          

          {/* ── Bill To / From ── */}
          <View style={s.parties}>
            <View style={{ width: '48%' }}>
              <Text style={s.sectionTitle}>Bill To:</Text>
              <Text style={s.partyCompany}>{fields.invProject || fields.toName || '—'}</Text>
              <Text style={s.partyName}>{fields.toName}</Text>
              {fields.toEmail ? <Text style={s.partyDetail}>{fields.toEmail}</Text> : null}
              {fields.toPhone ? <Text style={s.partyDetail}>{fields.toPhone}</Text> : null}
            </View>
            <View style={{ width: '48%' }}>
              <Text style={s.sectionTitle}>From:</Text>
              <Text style={s.partyCompany}>Design Elixir Studio</Text>
              <Text style={s.partyName}>Megan Byers</Text>
              <Text style={s.partyDetail}>megan@designelixir.studio</Text>
              <Text style={s.partyDetail}>303.960.1941</Text>
            </View>
          </View>

          {/* ── Billing Summary ── */}
          <View>
            <Text style={s.sectionTitle}>Billing Summary</Text>
            <View style={s.tableWrapper}>
                <View style={s.tableHeader}>
                    <Text style={[s.tableHeaderText, s.col45]}>Description</Text>
                    <Text style={[s.tableHeaderText, s.col15]}>Type</Text>
                    <Text style={[s.tableHeaderText, s.col10]}>Qty</Text>
                    <Text style={[s.tableHeaderText, s.col15]}>Price</Text>
                    <Text style={[s.tableHeaderText, s.col15]}>Total</Text>
                </View>
                {visibleItems.map((item, i) => (
  <View key={item.id} style={[s.tableRow, i % 2 === 1 ? s.tableRowAlt : {}]}>
    <Text style={s.col45}>{item.desc || ''}</Text>
    <Text style={s.col15}>{item.desc || item.rate > 0 ? item.type : ''}</Text>
    <Text style={s.col10}>{item.desc || item.rate > 0 ? (item.qtyDisplay ?? item.qty) : ''}</Text>
    <Text style={s.col15}>{item.rate > 0 ? fmt(item.rate) : ''}</Text>
    <Text style={[s.col15, { fontFamily: 'Helvetica-Bold' }]}>{item.rate > 0 ? fmt(item.qty * item.rate) : ''}</Text>
  </View>
))}
            </View>
        </View>

          {/* ── Notes + Totals ── */}
          <View style={s.bottom}>
            
            <View style={s.paymentLeft}>
                <View style={s.totalsRow}>
                    <Text style={s.totalsRowLabel}>Subtotal</Text>
                    <Text>{fmt(subtotal)}</Text>
                </View>
                <View style={s.totalsRow}>
                    <Text style={s.totalsRowLabel}>
                        {fields.adjustmentsDesc ? `Adjustment (${fields.adjustmentsDesc})` : 'Adjustment'}
                    </Text>
                    <Text>−{fmt(adjustments)}</Text>
                </View>
                <View style={s.totalsFinalRow}>
                    <Text style={s.sectionTitle}>Invoice Total</Text>
                    <Text style={s.totalsFinalValue}>{fmt(total)}</Text>
                </View>
                <View style={s.balanceDueRow}>
                    <Text style={s.balanceDueLabel}>Balance Due By</Text>
                    <Text style={s.balanceDueValue}>{fmtDate(fields.invDue)}</Text>
                </View>
                {fields.paid && (
                    <View style={s.paidBadge}>
                    <Text style={s.paidText}>PAID</Text>
                    </View>
                )}
            </View>
            <View style={s.paymentRight}>
              {fields.notes ? (
                <>
                  <Text style={s.noteLabel}>Notes:</Text>
                  <Text style={s.noteText}>{fields.notes}</Text>
                </>
              ) : null}
            </View>
          </View>

          {/* ── Payment section ── */}
          <View style={s.paymentSection}>
            <View style={s.paymentLeft}>
              <Link src="https://buy.stripe.com/8wMbKgfWIbAsbpmcMN" style={s.payOnlineButton}>
                Pay Online
              </Link>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 }}>
                <PDFImage src="/paypal-icon.png" style={{ width: 18.8159, height: 5 }} />
                <Text style={s.paymentDetail}> — mrbyers54@gmail.com</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 }}>
                <PDFImage src="/venmo-icon.png" style={{ width: 26.2577, height: 5 }} />
                <Text style={s.paymentDetail}> — @mrbyers54</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 }}>
                <PDFImage src="/zelle-icon.png" style={{ width: 18.5465, height: 8 }} />
                <Text style={s.paymentDetail}> * — (303) 960-1941</Text>
              </View>
              <Text style={s.paymentNote}>*Preferred Method</Text>
            </View>

            <View style={s.paymentRight}>
              <Text style={s.paymentTitle}>Please make all checks payable to:</Text>
              <Text style={s.paymentDetail}>Megan Byers</Text>
              <Text style={s.paymentDetail}>6451 E Highway 82, Unit D</Text>
              <Text style={s.paymentDetail}>Twin Lakes, CO, 81251</Text>
            </View>
          </View>

        </View>

        {/* ── Footer bar ── */}
        <View style={s.footerBar}>
          <Text style={s.footerText}>
            Happy with your services? Visit bit.ly/leaveDEreview to leave a review for Design Elixir on Google. Thanks!
          </Text>
          <Text style={s.footerCopy}>Copyright Design Elixir {new Date().getFullYear()} ©</Text>
        </View>

      </Page>
    </Document>
  );
}

interface PDFPreviewProps {
  fields: InvoiceFields;
  items: PDFLineItem[];
  show: boolean;
  onToggle: () => void;
}

export default function PDFPreview({ fields, items, show, onToggle }: PDFPreviewProps) {
  const fileName = `invoice-${fields.toName || 'draft'}-${fields.invDate}.pdf`;

  return (
    <div className='flex-start-start full-width flex-column pdf-preview-container'>

      {/* ── Top bar ── */}
      <div className='flex-center-spacebetween no-flex-grow full-width calculated-time-wrapper' style={{ flexShrink: 0 }}>
        <div>
            <h2 className='no-text-spacing'> <NextLink href="/admin/invoices" className='no-link-styling' style={{ opacity: 0.5 }}>Invoices</NextLink> {' / '}Create Invoice </h2>
            <p className='no-text-spacing' style={{ fontSize: '13px', opacity: 0.6, marginTop: '2px' }}>
                {fields.toName ? `Invoice for ${fields.toName}` : 'No client selected'}
                {fields.invNumber ? ` · #${fields.invNumber}` : ''}
            </p>
        </div>
        <div className='flex-center-end' style={{ gap: '8px' }}>
          <PDFDownloadLink document={<InvoiceDocument fields={fields} items={items} />} fileName={fileName} >
            {({ loading }) => (
              <button disabled={loading}>
                {loading ? 'Preparing…' : '⬇ Download PDF'}
              </button>
            )}
          </PDFDownloadLink>
        </div>
      </div>

      {/* ── PDF Viewer ── */}
      <div className="pdf-size">
          <PDFViewer width="100%" height="100%" showToolbar={false}>
            <InvoiceDocument fields={fields} items={items} />
          </PDFViewer>
        </div>

    </div>
  );
}