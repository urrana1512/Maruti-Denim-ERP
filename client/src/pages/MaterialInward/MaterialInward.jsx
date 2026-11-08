import React, { useState, useMemo, useEffect } from 'react';
import { ArrowLeft, Save, Eye, RefreshCw, CheckCircle2, AlertTriangle, FileText, Calendar, Download, Printer, Edit2, Clock, Ban, Lock } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import GatePassSearch from '../../components/material-inward/GatePassSearch';
import GatePassSummary from '../../components/material-inward/GatePassSummary';
import ReturnableItemsTable from '../../components/material-inward/ReturnableItemsTable';
import InwardDetailsForm from '../../components/material-inward/InwardDetailsForm';
import InwardTotals from '../../components/material-inward/InwardTotals';
import MaterialInwardPreviewModal from '../../components/material-inward/MaterialInwardPreviewModal';
import InwardHistoryModal from '../../components/material-inward/InwardHistoryModal';
import ApproveInwardConfirmModal from '../../components/material-inward/ApproveInwardConfirmModal';
import EditInwardModal from '../../components/material-inward/EditInwardModal';
import { calculateInwardTotals, calculateLineItemGST, calculateDocumentTotals, formatINR } from '../../utils/gstCalculator';
import { safeFormatDate } from '../../utils/dateUtils';
import { createMaterialInward, fetchGatePassByNumber, getInwardHistoryByGatePass } from '../../services/materialInwardService';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const MaterialInward = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  // Search / Active Gate Pass State
  const [selectedGatePass, setSelectedGatePass] = useState(null);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [inwardHistory, setInwardHistory] = useState([]);
  const [approvingInward, setApprovingInward] = useState(null);
  const [editingInward, setEditingInward] = useState(null);

  // Form Details State
  const [inwardDetails, setInwardDetails] = useState({
    gateEntryNumber: '',
    inwardDate: new Date().toISOString().split('T')[0],
    challanInvoiceNumber: '',
    documentType: 'Challan',
    remarks: ''
  });

  // Items State array for items user is currently returning
  const [itemRows, setItemRows] = useState([]);
  
  // Tax Type State
  const [taxType, setTaxType] = useState('CGST_SGST');

  // UI state
  const [submitting, setSubmitting] = useState(false);
  const [createdInwardRecord, setCreatedInwardRecord] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  const loadHistoryForGatePass = async (gpNumber) => {
    if (!gpNumber) {
      setInwardHistory([]);
      return;
    }
    try {
      const res = await getInwardHistoryByGatePass(gpNumber);
      const list = res.data?.history || res.history || res.data || [];
      setInwardHistory(Array.isArray(list) ? list : []);
    } catch (err) {
      console.warn('Failed to load inward history section:', err);
      setInwardHistory([]);
    }
  };

  // Robust Universal Gate Pass Selection Handler
  const handleSelectGatePass = (inputData) => {
    if (!inputData) {
      setSelectedGatePass(null);
      setItemRows([]);
      setInwardHistory([]);
      return;
    }

    const payload = inputData.data ? inputData.data : inputData;
    const gpInfo = payload.gatePass ? payload.gatePass : payload;
    
    setSelectedGatePass(gpInfo);
    setCreatedInwardRecord(null);

    loadHistoryForGatePass(gpInfo.gatePassNumber || gpInfo._id);

    const rawReturnableItems = payload.returnableItems || payload.items || gpInfo.items || [];
    
    const mappedRows = rawReturnableItems.map((item, idx) => {
      const origQty = item.originalQuantity ?? item.quantity ?? 0;
      const prevRec = item.previouslyReceivedQuantity ?? item.receivedQuantitySoFar ?? item.receivedQuantity ?? 0;
      const pending = item.pendingQuantity ?? Math.max(0, origQty - prevRec);
      const catStr = String(item.category || '');
      const isOnCost = catStr.includes('On Cost Repair') || catStr.includes('OCR');

      return {
        originalItemId: item._id || `item-${idx}`,
        serialNumber: item.serialNumber || (idx + 1),
        description: item.description || '',
        category: item.category || '',
        originalQuantity: origQty,
        previouslyReceivedQuantity: prevRec,
        pendingQuantity: pending,
        unit: item.uom || item.unit || 'Nos',
        receiveQty: 0,
        rate: Number(item.rate) || 0,
        gstPercentage: 18,
        gstType: taxType || 'CGST_SGST'
      };
    });

    setItemRows(mappedRows);
  };

  // Search Gate Pass Handler
  const handleSearchGatePass = async (gpNumber) => {
    if (!gpNumber || !gpNumber.trim()) return;
    try {
      setLoadingSearch(true);
      const res = await fetchGatePassByNumber(gpNumber.trim());
      if (res.success && res.data) {
        handleSelectGatePass(res.data);
        const passNo = res.data.gatePass?.gatePassNumber || res.data.gatePassNumber || gpNumber;
        toast.success(`Gate Pass ${passNo} loaded successfully!`);
      } else {
        toast.error(res.message || 'Gate Pass not found.');
      }
    } catch (err) {
      console.error('Fetch Gate Pass Error:', err);
      toast.error(err.response?.data?.message || err.message || `Failed to fetch Gate Pass "${gpNumber}"`);
    } finally {
      setLoadingSearch(false);
    }
  };

  // Auto-load Gate Pass if passed via navigation state or URL query
  useEffect(() => {
    const passedNumber =
      location.state?.gatePassNumber ||
      new URLSearchParams(location.search).get('gp') ||
      new URLSearchParams(location.search).get('gatePassNumber');
    if (passedNumber) {
      handleSearchGatePass(passedNumber);
    }
  }, [location.state, location.search]);

  // Handle individual item row updates
  const handleItemChange = (index, field, value) => {
    setItemRows(prev => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [field]: value
      };
      return updated;
    });
  };

  // Live Totals calculation
  const totals = useMemo(() => {
    return calculateInwardTotals(itemRows, taxType);
  }, [itemRows, taxType]);

  // Validation before submit
  const validateForm = () => {
    if (!selectedGatePass) {
      toast.error('Please select a Returnable Gate Pass.');
      return false;
    }

    if (selectedGatePass.gatePassStatus === 'CANCELLED' || selectedGatePass.status === 'cancelled') {
      toast.error(`Gate Pass ${selectedGatePass.gatePassNumber} is cancelled. Material Inward process cannot continue.`);
      return false;
    }

    if (selectedGatePass.approvalStatus === 'Pending') {
      toast.error(`Gate Pass ${selectedGatePass.gatePassNumber} is pending approval. Please approve it first.`);
      return false;
    }

    if (!inwardDetails.gateEntryNumber.trim()) {
      toast.error('Gate Entry Number is required.');
      return false;
    }

    if (!inwardDetails.challanInvoiceNumber.trim()) {
      toast.error('Challan / Invoice Number is required.');
      return false;
    }

    const activeItems = itemRows.filter(r => Number(r.receiveQty) > 0);
    if (activeItems.length === 0) {
      toast.error('At least one item must have a Receive Quantity greater than 0.');
      return false;
    }

    for (const item of activeItems) {
      if (Number(item.receiveQty) > item.pendingQuantity) {
        toast.error(`Receive Quantity for "${item.description}" exceeds pending quantity (${item.pendingQuantity}).`);
        return false;
      }
    }

    return true;
  };

  // Handle Form Submission
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!validateForm()) return;

    try {
      setSubmitting(true);

      const activeItems = itemRows
        .filter(r => Number(r.receiveQty) > 0)
        .map(r => {
          const recQty = Number(r.receiveQty);
          const rateVal = Number(r.rate) || 0;
          const gstPerc = Number(r.gstPercentage) || 0;
          const gstCalc = calculateLineItemGST({
            receivedQuantity: recQty,
            rate: rateVal,
            gstType: r.gstType || taxType || 'CGST_SGST',
            gstPercentage: gstPerc
          });

          return {
            originalItemId: r.originalItemId,
            serialNumber: r.serialNumber,
            description: r.description,
            category: r.category || '',
            originalQuantity: r.originalQuantity,
            receivedQuantity: recQty,
            unit: r.unit,
            rate: rateVal,
            gstPercentage: gstPerc,
            gstType: r.gstType || taxType || 'CGST_SGST',
            taxableAmount: gstCalc.taxableAmount,
            cgstPercentage: gstCalc.cgstPercentage,
            sgstPercentage: gstCalc.sgstPercentage,
            igstPercentage: gstCalc.igstPercentage,
            cgstAmount: gstCalc.cgstAmount,
            sgstAmount: gstCalc.sgstAmount,
            igstAmount: gstCalc.igstAmount,
            gstAmount: gstCalc.gstAmount,
            totalAmount: gstCalc.totalAmount
          };
        });

      const docTotals = calculateDocumentTotals(activeItems);

      const payload = {
        gatePassId: selectedGatePass._id,
        gatePassNumber: selectedGatePass.gatePassNumber,
        gateEntryNumber: inwardDetails.gateEntryNumber,
        inwardDate: inwardDetails.inwardDate,
        challanInvoiceNumber: inwardDetails.challanInvoiceNumber,
        documentType: inwardDetails.documentType,
        partyName: selectedGatePass.partyName || selectedGatePass.companyName,
        taxType,
        remarks: inwardDetails.remarks,
        items: activeItems,
        subtotal: docTotals.subtotal,
        totalTaxAmount: docTotals.totalGst,
        taxAmount: docTotals.totalGst,
        totalCgst: docTotals.totalCgst,
        totalSgst: docTotals.totalSgst,
        totalIgst: docTotals.totalIgst,
        grandTotal: docTotals.grandTotal,
        totalReceivedQty: docTotals.totalReceivedQty,
        createdBy: user?.name || user?.username || 'Store Executive',
        createdByDesignation: user?.designation || user?.roleName || ''
      };

      const res = await createMaterialInward(payload);
      const inwardRecord = res.data?.materialInward || res.data;

      toast.success(`Material Inward ${inwardRecord.inwardNumber || 'Voucher'} recorded successfully!`);
      setCreatedInwardRecord(inwardRecord);
      setShowPreviewModal(true);

      const gpNum = selectedGatePass.gatePassNumber || selectedGatePass._id;

      // Refresh history section
      await loadHistoryForGatePass(gpNum);

      // Refresh the selected gate pass so updated pending quantities are displayed
      if (gpNum) {
        try {
          const freshRes = await fetchGatePassByNumber(gpNum);
          if (freshRes.success && freshRes.data) {
            handleSelectGatePass(freshRes.data);
          }
        } catch (fetchErr) {
          console.warn('Failed to refresh gate pass after inward:', fetchErr);
        }
      }

      setInwardDetails({
        gateEntryNumber: '',
        inwardDate: new Date().toISOString().split('T')[0],
        challanInvoiceNumber: '',
        documentType: 'Challan',
        remarks: ''
      });

    } catch (err) {
      console.error('Material Inward Error:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to record Material Inward.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadSinglePdf = async (inward) => {
    try {
      toast.loading(`Downloading PDF for ${inward.inwardNumber}...`, { id: 'single-pdf-toast' });
      const response = await api.get(`/material-inward/${inward._id}/pdf`, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MarutiDenim_MaterialInwardReceipt_${inward.inwardNumber || 'MI'}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success(`Material Inward ${inward.inwardNumber} downloaded!`, { id: 'single-pdf-toast' });
    } catch (err) {
      console.error('Download PDF Error:', err);
      toast.error('Failed to download PDF receipt.', { id: 'single-pdf-toast' });
    }
  };

  const handleDownloadConsolidatedPdf = async (gatePass) => {
    try {
      toast.loading(`Downloading Master Combined Receipt for ${gatePass.gatePassNumber}...`, { id: 'cons-pdf-toast' });
      const response = await api.get(`/material-inward/consolidated-${gatePass.gatePassNumber}/pdf`, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MarutiDenim_ConsolidatedMaterialInwardReceipt_${gatePass.gatePassNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success(`Master Combined Receipt for ${gatePass.gatePassNumber} downloaded!`, { id: 'cons-pdf-toast' });
    } catch (err) {
      console.error('Download Master PDF Error:', err);
      toast.error('Failed to download Master Combined PDF receipt.', { id: 'cons-pdf-toast' });
    }
  };

  const handlePreviewSingleInward = (inward) => {
    setCreatedInwardRecord(inward);
    setShowPreviewModal(true);
  };

  const handlePreviewConsolidated = (gatePass, historyList) => {
    const sortedHistory = [...historyList].sort((a, b) => new Date(a.inwardDate || a.createdAt) - new Date(b.inwardDate || b.createdAt));
    const allItems = [];
    let subtotal = 0;
    let totalCgst = 0;
    let totalSgst = 0;
    let totalIgst = 0;
    let totalGst = 0;
    let grandTotal = 0;
    const remarksList = [];
    let srNo = 1;

    for (const inv of sortedHistory) {
      if (inv.remarks) remarksList.push(`${inv.inwardNumber}: ${inv.remarks}`);
      for (const item of (inv.items || [])) {
        const itemTaxable = Number(item.taxableAmount) || (Number(item.receivedQuantity || 0) * Number(item.rate || 0));
        const itemGst = Number(item.gstAmount) || 0;
        const itemTotal = Number(item.totalAmount) || (itemTaxable + itemGst);

        allItems.push({
          ...item,
          serialNumber: srNo++,
          inwardDate: item.inwardDate || inv.inwardDate || inv.createdAt,
          inwardNumber: item.inwardNumber || inv.inwardNumber,
          challanInvoiceNumber: item.challanInvoiceNumber || inv.challanInvoiceNumber,
          gateEntryNumber: item.gateEntryNumber || inv.gateEntryNumber,
          taxableAmount: itemTaxable,
          gstAmount: itemGst,
          totalAmount: itemTotal
        });
      }
      subtotal += Number(inv.subtotal || 0);
      totalCgst += Number(inv.totalCgst || 0);
      totalSgst += Number(inv.totalSgst || 0);
      totalIgst += Number(inv.totalIgst || 0);
      totalGst += Number(inv.totalGst || 0);
      grandTotal += Number(inv.grandTotal || 0);
    }

    const latest = sortedHistory[sortedHistory.length - 1];

    const consolidatedDoc = {
      _id: `consolidated-${gatePass.gatePassNumber}`,
      inwardNumber: `MI-CONSOLIDATED-${gatePass.gatePassNumber}`,
      gatePassId: gatePass._id,
      gatePassNumber: gatePass.gatePassNumber,
      gateEntryNumber: latest ? (latest.gateEntryNumber || 'CONSOLIDATED') : 'CONSOLIDATED',
      inwardDate: latest ? (latest.inwardDate || latest.createdAt) : new Date(),
      documentType: 'Consolidated Receipt',
      challanInvoiceNumber: `CONSOLIDATED (${sortedHistory.length} Vouchers)`,
      partyName: gatePass.partyName || gatePass.companyName || (latest ? latest.partyName : ''),
      items: allItems,
      subtotal,
      totalCgst,
      totalSgst,
      totalIgst,
      totalGst,
      grandTotal,
      remarks: remarksList.join(' | ') || 'Master Consolidated Material Inward Receipt',
      createdBy: latest ? (latest.createdBy || 'Admin') : 'Admin',
      isConsolidated: true,
      inwardCount: sortedHistory.length,
      gatePassStatus: gatePass.gatePassStatus || gatePass.status,
      returnStatus: gatePass.returnStatus
    };

    setCreatedInwardRecord(consolidatedDoc);
    setShowPreviewModal(true);
  };

  const isGatePassCancelled = Boolean(
    selectedGatePass &&
    (selectedGatePass.gatePassStatus === 'CANCELLED' || selectedGatePass.status === 'cancelled')
  );

  const isGatePassUnapproved = Boolean(
    selectedGatePass && selectedGatePass.approvalStatus === 'Pending' && !isGatePassCancelled
  );

  const isAllInwardCompleted = useMemo(() => {
    if (!selectedGatePass) return false;
    const returnStatus = String(selectedGatePass.returnStatus || '').toUpperCase();
    const gpStatus = String(selectedGatePass.gatePassStatus || '').toUpperCase();
    if (returnStatus === 'FULLY_RETURNED' || returnStatus === 'COMPLETED' || gpStatus === 'CLOSED' || selectedGatePass.isClosed === true) {
      return true;
    }
    if (itemRows && itemRows.length > 0) {
      return itemRows.every(r => (Number(r.pendingQuantity) || 0) <= 0);
    }
    return false;
  }, [itemRows, selectedGatePass]);

  const isGatePassClosed = Boolean(
    selectedGatePass &&
    (selectedGatePass.returnStatus === 'FULLY_RETURNED' || selectedGatePass.gatePassStatus === 'CLOSED' || isAllInwardCompleted) &&
    !isGatePassCancelled
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <button
            onClick={() => navigate('/gate-pass/manage')}
            className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-brand-navy mb-2 transition-colors"
          >
            <ArrowLeft size={14} className="mr-1" /> Back to Gate Pass List
          </button>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-navy tracking-tight">
            Material Inward Entry
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            Record incoming materials received against Returnable Gate Passes
          </p>
        </div>
      </div>

      {/* Step 1: Gate Pass Search / Selection */}
      <GatePassSearch 
        onSearch={handleSearchGatePass}
        onSelectDirect={handleSelectGatePass}
        loading={loadingSearch}
        selectedGatePass={selectedGatePass}
      />

      {/* Active Gate Pass Content */}
      {selectedGatePass && (
        <div className="space-y-6 animate-fadeIn">
          {/* Step 2: Gate Pass Details Summary */}
          <GatePassSummary 
            gatePass={selectedGatePass}
            onHistoryClick={() => setShowHistoryModal(true)} 
          />

          {/* Warning if Gate Pass is cancelled, unapproved, or closed */}
          {isGatePassCancelled ? (
            <div className="bg-rose-50 border border-rose-300 text-rose-900 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm shadow-sm">
              <div className="flex items-center gap-3">
                <Ban className="text-rose-600 flex-shrink-0" size={24} />
                <div>
                  <strong className="block font-bold text-rose-950 text-base">Gate Pass Cancelled — Inward Process Cannot Continue</strong>
                  Gate Pass <span className="font-extrabold text-rose-900">{selectedGatePass.gatePassNumber}</span> has been cancelled, so the material inward process cannot be continued.
                  {selectedGatePass.cancelReason && (
                    <span className="block text-xs mt-1 text-rose-700 font-medium">
                      Reason: <span className="font-semibold text-rose-900">{selectedGatePass.cancelReason}</span>
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/gate-pass/manage')}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg whitespace-nowrap transition-colors"
              >
                Manage Gate Passes
              </button>
            </div>
          ) : isGatePassUnapproved ? (
            <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm shadow-sm">
              <div className="flex items-center gap-3">
                <AlertTriangle className="text-amber-600 flex-shrink-0" size={24} />
                <div>
                  <strong className="block font-bold text-amber-950 text-base">Gate Pass Pending Approval</strong>
                  Gate Pass <span className="font-extrabold text-brand-denim">{selectedGatePass.gatePassNumber}</span> is not approved yet. Material Inward can only be processed after the Gate Pass is approved.
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/gate-pass/manage')}
                className="px-4 py-2 bg-brand-denim text-white font-bold text-xs rounded-lg hover:bg-brand-navy whitespace-nowrap transition-colors"
              >
                Go to Manage Gate Pass to Approve
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Alert Banner */}
              {isAllInwardCompleted ? (
                <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm shadow-sm">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="text-emerald-600 flex-shrink-0" size={24} />
                    <div>
                      <strong className="block font-bold text-emerald-950 text-base">Gate Pass Fully Received / Closed</strong>
                      All returnable material items for Gate Pass <span className="font-extrabold text-brand-denim">{selectedGatePass.gatePassNumber}</span> have been completely received and verified. No items are remaining to inward.
                    </div>
                  </div>
                  <span className="inline-flex items-center px-3.5 py-1.5 rounded-lg text-xs font-extrabold bg-emerald-600 text-white shadow-sm whitespace-nowrap">
                    <CheckCircle2 size={14} className="mr-1.5" /> Fully Returned
                  </span>
                </div>
              ) : (
                <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm shadow-sm">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="text-emerald-600 flex-shrink-0" size={24} />
                    <div>
                      <strong className="block font-bold text-emerald-950 text-base">Gate Pass Approved</strong>
                      Gate Pass <span className="font-extrabold text-brand-denim">{selectedGatePass.gatePassNumber}</span> is approved. Material Inward process can be logged below.
                    </div>
                  </div>
                  <span className="inline-flex items-center px-3.5 py-1.5 rounded-lg text-xs font-extrabold bg-emerald-600 text-white shadow-sm whitespace-nowrap">
                    <CheckCircle2 size={14} className="mr-1.5" /> Approved
                  </span>
                </div>
              )}

              {/* Step 3: Returnable Items Entry Table */}
              <ReturnableItemsTable 
                items={itemRows} 
                onItemChange={handleItemChange} 
                taxType={taxType}
              />

              {/* Step 4 & 5: Material Inward Transaction Details & Live Totals (Automatically removed when all items are inwarded) */}
              {!isAllInwardCompleted ? (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-7">
                      <InwardDetailsForm 
                        details={inwardDetails}
                        setDetails={setInwardDetails}
                      />
                    </div>

                    <div className="lg:col-span-5">
                      <InwardTotals 
                        totals={totals}
                        taxType={taxType}
                        setTaxType={setTaxType}
                        submitting={submitting}
                      />
                    </div>
                  </div>
                </form>
              ) : (
                <div className="bg-emerald-50/80 border border-emerald-300 rounded-xl p-6 text-center space-y-2 shadow-sm animate-fadeIn">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 mb-1 shadow-sm">
                    <CheckCircle2 size={26} />
                  </div>
                  <h4 className="font-extrabold text-emerald-950 text-base sm:text-lg">All Material Items Inwarded & Completed</h4>
                  <p className="text-xs sm:text-sm text-emerald-800 max-w-xl mx-auto">
                    All returnable material items for Gate Pass <span className="font-bold text-brand-navy">{selectedGatePass.gatePassNumber}</span> have been completely received and verified. The Material Inward Transaction Details section has been automatically hidden because no items are remaining.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Inward Receipts & History Section on Main Page */}
          {inwardHistory && inwardHistory.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 sm:p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-brand-navy flex items-center gap-2">
                    <FileText size={20} className="text-brand-denim" />
                    Material Inward Receipts History ({inwardHistory.length} Vouchers Logged)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Gate Pass No: <span className="font-bold text-brand-navy">{selectedGatePass.gatePassNumber}</span> • {selectedGatePass.partyName || selectedGatePass.companyName}
                  </p>
                </div>
              </div>