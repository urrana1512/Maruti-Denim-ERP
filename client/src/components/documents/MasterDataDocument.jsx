import React from 'react';
import { format } from 'date-fns';

const MasterDataDocument = ({
  type = 'items', // 'items' or 'vendors'
  title = 'Master Data Report',
  records = [],
  filterInfo = {}
}) => {
  const activeCount = records.filter(r => r.status === 'ACTIVE').length;
  const inactiveCount = records.length - activeCount;

  return (
    <div
      className="master-data-document bg-white text-slate-900 mx-auto"
      style={{
        width: '210mm',
        minHeight: '280mm',
        padding: '8mm 10mm',
        boxSizing: 'border-box',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
      }}
    >
      {/* Printable & Media CSS Rules */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 0mm;
          }
          body {
            background-color: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .master-data-document {
            box-shadow: none !important;
          }
          thead {
            display: table-header-group !important;
          }
          tr {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
        }
      `}</style>

      <div>
        {/* Header Banner */}
        <div className="flex items-center justify-between border-b-2 border-brand-navy pb-3 mb-4">
          <div className="flex items-center gap-3">
            <img
              src="/Maruti denim logo.png"
              alt="Maruti Denim Logo"
              className="h-14 w-auto object-contain"
            />
            <div>
              <h1 style={{ fontSize: '18px', fontWeight: 'bold', color: '#0F2A47', margin: 0 }}>
                MARUTI NANDAN DENIM PVT LTD
              </h1>
              <p style={{ fontSize: '11px', color: '#64748b', margin: '2px 0 0 0' }}>
                Survey No. 206/1, Village: Machchhav, Taluka: Bavla, Dist: Ahmedabad - 382220
              </p>
            </div>
          </div>
          <div className="text-right">
            <div
              style={{
                backgroundColor: '#0F2A47',
                color: '#ffffff',
                padding: '4px 10px',
                borderRadius: '4px',
                fontSize: '11px',
                fontWeight: 'bold',
                letterSpacing: '0.5px'
              }}
            >
              MASTER DATA REPORT
            </div>
            <p style={{ fontSize: '10px', color: '#64748b', marginTop: '4px' }}>
              Generated: {format(new Date(), 'dd/MM/yyyy hh:mm a')}
            </p>
          </div>
        </div>

        {/* Title & Stats Bar */}
        <div
          className="mb-4 p-3 rounded flex justify-between items-center"
          style={{ backgroundColor: '#f8fafc', border: '1px solid #cbd5e1' }}
        >
          <div>
            <h2 style={{ fontSize: '14px', fontWeight: 'bold', color: '#0F2A47', margin: 0 }}>
              {title}
            </h2>
            <p style={{ fontSize: '11px', color: '#475569', margin: '2px 0 0 0' }}>
              Filter: Status ({filterInfo.status || 'ALL'}) | Search ({filterInfo.search || 'None'})
            </p>
          </div>
          <div className="flex gap-4 text-xs font-semibold">
            <div className="text-center">
              <span style={{ color: '#64748b', fontSize: '10px', display: 'block' }}>TOTAL RECORDS</span>
              <span style={{ color: '#0F2A47', fontSize: '13px', fontWeight: 'bold' }}>{records.length}</span>
            </div>
            <div className="text-center">
              <span style={{ color: '#059669', fontSize: '10px', display: 'block' }}>ACTIVE</span>
              <span style={{ color: '#059669', fontSize: '13px', fontWeight: 'bold' }}>{activeCount}</span>
            </div>
            <div className="text-center">