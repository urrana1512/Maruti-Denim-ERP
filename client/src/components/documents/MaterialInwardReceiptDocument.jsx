import React, { useState, useEffect } from 'react';
import { safeFormatDate } from '../../utils/dateUtils';
import { formatINR } from '../../utils/gstCalculator';
import { useAuth } from '../../context/AuthContext';

const ApprovedStamp = () => (
  <div
    className="approved-stamp-seal"
    style={{
      position: 'absolute',
      top: '115px',
      right: '35px',
      zIndex: 50,
      transform: 'rotate(-12deg)',
      opacity: 0.88,
      pointerEvents: 'none',
      filter: 'drop-shadow(0px 2px 4px rgba(0,0,0,0.12))'
    }}
  >
    <svg width="135" height="135" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      {/* Outer Double Circle Rings */}
      <circle cx="100" cy="100" r="92" fill="none" stroke="#DC2626" strokeWidth="4.5" />
      <circle cx="100" cy="100" r="84" fill="none" stroke="#DC2626" strokeWidth="1.8" />
      <circle cx="100" cy="100" r="58" fill="none" stroke="#DC2626" strokeWidth="1.8" />

      {/* Top Arc Text */}
      <path id="topArcPath" d="M 26,100 A 74,74 0 1,1 174,100" fill="none" />
      <text fill="#DC2626" fontSize="13" fontWeight="900" letterSpacing="3.5" textAnchor="middle">
        <textPath href="#topArcPath" startOffset="50%">
          APPROVED
        </textPath>
      </text>

      {/* Bottom Arc Text */}
      <path id="bottomArcPath" d="M 174,100 A 74,74 0 0,1 26,100" fill="none" />
      <text fill="#DC2626" fontSize="11.5" fontWeight="900" letterSpacing="3.2" textAnchor="middle">
        <textPath href="#bottomArcPath" startOffset="50%">
          VERIFIED & VALID
        </textPath>
      </text>

      {/* Side Dots */}
      <circle cx="25" cy="100" r="3" fill="#DC2626" />
      <circle cx="175" cy="100" r="3" fill="#DC2626" />

      {/* Center Banner Box */}
      <rect x="6" y="75" width="188" height="50" fill="#FFFFFF" rx="2" stroke="#DC2626" strokeWidth="3" />
      <line x1="6" y1="80" x2="194" y2="80" stroke="#DC2626" strokeWidth="1.2" />
      <line x1="6" y1="120" x2="194" y2="120" stroke="#DC2626" strokeWidth="1.2" />

      {/* Center Main Text */}
      <text
        x="100"
        y="110"
        fill="#DC2626"
        fontSize="27"
        fontWeight="950"
        fontFamily="Impact, 'Arial Black', sans-serif"
        letterSpacing="2.5"
        textAnchor="middle"
      >
        APPROVED
      </text>
    </svg>
  </div>
);

const MaterialInwardReceiptDocument = ({ materialInward: directRecord, data }) => {
  const { selectedCompany } = useAuth();
  const rawData = directRecord || data;
  const materialInward = rawData?.materialInward || rawData;

  const resolveCompanyInfo = () => {
    const code = (materialInward?.companyCode || selectedCompany?.code || 'maruti_nandan').toLowerCase().trim();
    let name = materialInward?.companyName || selectedCompany?.name;
    let logoPath = selectedCompany?.logoUrl;

    if (!logoPath) {
      if (code.includes('shri')) logoPath = '/Shri%20Ram%20logo.png';
      else if (code.includes('balaji')) logoPath = '/balaji%20polycot%20logo.png';
      else logoPath = '/Maruti%20denim%20logo.png';
    }

    if (!name) {
      if (code.includes('shri')) name = 'SHRI RAM COT FAB';
      else if (code.includes('balaji')) name = 'BALAJI POLYCOT PVT. LTD.';
      else name = 'MARUTI NANDAN DENIM PVT LTD';
    }

    return { name, logoPath };
  };

  const compInfo = resolveCompanyInfo();
  const [logoBase64, setLogoBase64] = useState(compInfo.logoPath);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const loadLogoAsBase64 = async () => {
      try {
        const response = await fetch(compInfo.logoPath);
        const blob = await response.blob();
        const reader = new FileReader();
        reader.onloadend = () => {
          if (reader.result) {
            setLogoBase64(reader.result);
          }
          setIsReady(true);
        };
        reader.readAsDataURL(blob);
      } catch (err) {
        console.warn('Base64 logo conversion fallback');
        setIsReady(true);
      }
    };
    loadLogoAsBase64();
  }, [compInfo.logoPath]);

  const isConsolidated = Boolean(
    materialInward.isConsolidated ||
    (materialInward.items && materialInward.items.some(it => it.inwardNumber && it.inwardNumber !== materialInward.inwardNumber))
  );

  const isApproved = Boolean(
    materialInward.status === 'Approved' ||
    materialInward.approvedAt ||
    materialInward.isApproved ||
    (isConsolidated && materialInward.gatePassStatus === 'CLOSED')
  );

  const vendorAddress = materialInward.vendorAddress || materialInward.vendorId?.address || materialInward.gatePassId?.vendorAddress || materialInward.gatePassId?.vendorId?.address;
  const vendorCity = materialInward.vendorCity || materialInward.vendorId?.city || materialInward.gatePassId?.vendorCity || materialInward.gatePassId?.vendorId?.city;
  const vendorPincode = materialInward.vendorPincode || materialInward.vendorId?.pincode || materialInward.gatePassId?.vendorPincode || materialInward.gatePassId?.vendorId?.pincode;

  const fullVendorAddress = [vendorAddress, vendorCity, vendorPincode].filter(Boolean).join(', ');
  const vendorGstin = materialInward.vendorGstin || materialInward.vendorId?.gstin || materialInward.gatePassId?.vendorGstin || materialInward.gatePassId?.vendorId?.gstin;
  const vendorPanCard = materialInward.vendorPanCard || materialInward.vendorId?.panCard || materialInward.gatePassId?.vendorPanCard || materialInward.gatePassId?.vendorId?.panCard;

  return (
    <div
      className="material-inward-document w-[210mm] min-h-[280mm] bg-white text-black font-sans box-border relative flex flex-col justify-between"
      data-ready={isReady ? 'true' : 'false'}
      style={{
        width: '210mm',
        minHeight: '280mm',
        padding: '8mm 10mm',
        backgroundColor: '#ffffff',
        color: '#000000',
        fontFamily: 'Arial, Helvetica, sans-serif',
        boxSizing: 'border-box'
      }}
    >
      {isApproved && <ApprovedStamp />}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 0mm;
          }
        }
      `}</style>
      <div>
        {/* Header */}
        <div className="flex items-start justify-between pb-3 mb-3" style={{ borderBottom: '2px solid #0F2A47' }}>
          <div className="flex-shrink-0 mr-4">
            <img
              src={logoBase64}
              alt={`${compInfo.name} Logo`}
              style={{ height: '75px', width: 'auto', objectFit: 'contain' }}
            />
          </div>

          <div className="text-right flex-1">
            <h1 style={{ fontSize: '23px', fontWeight: 900, color: '#DC2626', margin: 0, letterSpacing: '0.5px' }}>
              {compInfo.name}
            </h1>
            <p style={{ fontSize: '12px', fontWeight: 600, color: '#1e293b', marginTop: '3px' }}>
              Corporate Gate Pass & Material Inward Receipt System
            </p>
          </div>
        </div>

        {/* Title Banner */}
        <div className="text-center my-3 flex justify-center">
          <h2
            style={{
              borderBottom: '2px solid #0F2A47',
              backgroundColor: '#F8FAFC',
              color: '#0F2A47',
              fontSize: '16px',
              fontWeight: 'bold',
              letterSpacing: '1.5px',
              padding: '0 22px',
              height: '36px',
              lineHeight: '36px',
              display: 'inline-block',
              textAlign: 'center',
              textTransform: 'uppercase'
            }}
          >
            {isConsolidated ? 'CONSOLIDATED MATERIAL INWARD RECEIPT' : 'MATERIAL INWARD RECEIPT'}
          </h2>
        </div>

        {/* Document Information Grid */}
        <div style={{ border: '1px solid #cbd5e1', borderRadius: '4px', padding: '10px 14px', marginBottom: '14px', backgroundColor: '#ffffff' }}>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2" style={{ fontSize: '12.5px' }}>
            <div>
              <span style={{ color: '#64748b', fontWeight: 600 }}>Inward No.:</span>{' '}
              <strong style={{ color: '#0F2A47', fontSize: '13.5px' }}>{materialInward.inwardNumber}</strong>
            </div>
            <div>
              <span style={{ color: '#64748b', fontWeight: 600 }}>
                {isConsolidated ? 'Consolidated As On:' : 'Inward Date & Time:'}
              </span>{' '}
              <strong style={{ color: '#1e293b' }}>
                {safeFormatDate(materialInward.inwardDate || materialInward.createdAt, 'dd/MM/yyyy, hh:mm a')}
              </strong>
            </div>
            <div>