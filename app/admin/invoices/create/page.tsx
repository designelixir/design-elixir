'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Invoice } from '@/app/admin/types/globalTypes';
import PDFToolbar from '../PDFToolBar';

export default function CreateInvoice() {
  const [invoiceData, setInvoiceData] = useState<Partial<Invoice>>({});

  return (
    <section className="basic-padding full-width">
      
      
        
        <PDFToolbar></PDFToolbar>
        
        
      
    </section>
  );
}