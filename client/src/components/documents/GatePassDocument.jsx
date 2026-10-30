import React, { useState, useEffect } from 'react';
import { safeFormatDate } from '../../utils/dateUtils';
import { useAuth } from '../../context/AuthContext';

const ApprovedStamp = ({ text = "APPROVED" }) => (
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
      <circle cx="100" cy="100" r="92" fill="none" stroke="#DC2626" strokeWidth="4.5" />
      <circle cx="100" cy="100" r="84" fill="none" stroke="#DC2626" strokeWidth="1.8" />
      <circle cx="100" cy="100" r="58" fill="none" stroke="#DC2626" strokeWidth="1.8" />

      <path id="gpTopArcPath" d="M 26,100 A 74,74 0 1,1 174,100" fill="none" />
      <text fill="#DC2626" fontSize="13" fontWeight="900" letterSpacing="3.5" textAnchor="middle">
        <textPath href="#gpTopArcPath" startOffset="50%">
          {text}
        </textPath>
      </text>

      <path id="gpBottomArcPath" d="M 174,100 A 74,74 0 0,1 26,100" fill="none" />
      <text fill="#DC2626" fontSize="11.5" fontWeight="900" letterSpacing="3.2" textAnchor="middle">
        <textPath href="#gpBottomArcPath" startOffset="50%">
          VERIFIED & VALID
        </textPath>
      </text>

      <circle cx="25" cy="100" r="3" fill="#DC2626" />
      <circle cx="175" cy="100" r="3" fill="#DC2626" />

      <rect x="6" y="75" width="188" height="50" fill="#FFFFFF" rx="2" stroke="#DC2626" strokeWidth="3" />
      <line x1="6" y1="80" x2="194" y2="80" stroke="#DC2626" strokeWidth="1.2" />
      <line x1="6" y1="120" x2="194" y2="120" stroke="#DC2626" strokeWidth="1.2" />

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
        {text}
      </text>
    </svg>
  </div>
);

const GatePassDocument = ({ gatePass: directGatePass, data }) => {
  const gatePass = directGatePass || data;
  const { selectedCompany, user } = useAuth();

  const resolveCompanyInfo = () => {
    // Issuing organization must NEVER take gatePass.companyName or gatePass.partyName (which is the vendor/party)
    const company = selectedCompany || user?.company;
    const code = (gatePass?.issuerCompanyCode || gatePass?.companyCode || company?.code || 'maruti_nandan').toLowerCase().trim();
    
    let name = 'MARUTI NANDAN DENIM PVT LTD';
    let logoPath = '/Maruti%20denim%20logo.png';
    let address = 'Block No. 371, PALDI KANKAJ, DASKROI, AHMEDABAD-382425.';
    let email = 'marutidenim2019@gmail.com';
    let gstin = '24AAUCM1319B1ZQ';

    if (code.includes('shri')) {
      name = 'SHRI RAM COT FAB';
      logoPath = '/Shri%20Ram%20logo.png';
      email = 'shriramcotfab@gmail.com';
    } else if (code.includes('balaji')) {
      name = 'BALAJI POLYCOT PVT. LTD.';
      logoPath = '/balaji%20polycot%20logo.png';
      email = 'balajipolycot@gmail.com';
    }

    const vendorParty = gatePass?.companyName || gatePass?.partyName || gatePass?.vendorName;
    if (company?.name && company.name !== vendorParty && !company.name.toLowerCase().includes('parv') && !company.name.toLowerCase().includes('rana')) {
      name = company.name;
    }
    if (company?.logoUrl) {
      logoPath = company.logoUrl;
    }
    if (company?.address) {
      address = company.address;
    }
    if (company?.email) {
      email = company.email;
    }
    if (company?.gstin) {
      gstin = company.gstin;
    }

    return { name, logoPath, address, email, gstin };
  };

  const compInfo = resolveCompanyInfo();
  const [logoBase64, setLogoBase64] = useState(compInfo.logoPath);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const loadLogoAsBase64 = async () => {
      try {
        const response = await fetch(compInfo.logoPath);
        if (response.ok) {
          const blob = await response.blob();
          const reader = new FileReader();
          reader.onloadend = () => {
            if (reader.result) {
              setLogoBase64(reader.result);
            }
            setIsReady(true);
          };
          reader.readAsDataURL(blob);
        } else {
          setLogoBase64(compInfo.logoPath);
          setIsReady(true);
        }
      } catch (err) {
        console.warn('Base64 logo conversion fallback', err);
        setLogoBase64(compInfo.logoPath);
        setIsReady(true);
      }
    };
    loadLogoAsBase64();
  }, [compInfo.logoPath]);

  if (!gatePass) return null;

  const isApproved = Boolean(
    gatePass.approvalStatus === 'Approved' ||
    gatePass.status === 'approved' ||
    gatePass.status === 'APPROVED'
  );
  const isClosed = Boolean(
    gatePass.gatePassStatus === 'CLOSED' ||
    gatePass.status === 'CLOSED' ||
    gatePass.returnStatus === 'FULLY_RETURNED'
  );
  const isApprovedOrClosed = isApproved || isClosed;
  const stampText = isClosed ? 'CLOSED' : 'APPROVED';

  // Dynamic Employee info for Prepared By
  const empName = user?.name || user?.fullName || user?.username || gatePass.createdBy || 'Rajesh Rana';
  const empDesig = user?.designation || user?.roleName || gatePass.createdByDesignation || 'Purchase Manager';
  const preparedByText = `${empName} (${empDesig})`;

  return (
    <div
      className="gate-pass-document-page w-[210mm] min-h-[297mm] bg-white text-black font-sans box-border relative flex flex-col justify-between"
      data-ready={isReady ? 'true' : 'false'}
      style={{
        width: '210mm',
        minHeight: '297mm',
        padding: '10mm 12mm',
        backgroundColor: '#ffffff',
        color: '#000000',
        fontFamily: 'Arial, Helvetica, sans-serif',
        boxSizing: 'border-box'
      }}
    >
      {isApprovedOrClosed && <ApprovedStamp text={stampText} />}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 0mm;
          }
        }
      `}</style>
      <div>
        {/* Header - Matching screenshot layout */}
        <div className="flex items-center justify-between pb-3 mb-3" style={{ borderBottom: '2.5px solid #0F2A47' }}>
          {/* Top-Left Logo */}
          <div className="flex-shrink-0 mr-4">
            <img
              src={logoBase64 || compInfo.logoPath}
              alt={`${compInfo.name} Logo`}
              crossOrigin="anonymous"
              style={{ height: '78px', width: 'auto', objectFit: 'contain' }}
              onError={(e) => {
                e.target.src = '/Maruti%20denim%20logo.png';
              }}
            />
          </div>

          {/* Top-Right Letterhead Title & Company Info */}
          <div className="flex-1 text-left flex flex-col justify-center">
            <h1
              style={{