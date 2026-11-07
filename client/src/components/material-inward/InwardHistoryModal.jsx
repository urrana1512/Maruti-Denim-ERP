import React, { useState, useEffect } from 'react';
import { X, Calendar, Package, Download, Eye, FileText, Clock, CheckCircle2, Edit2, Lock } from 'lucide-react';
import { getInwardHistoryByGatePass } from '../../services/materialInwardService';
import MaterialInwardPreviewModal from './MaterialInwardPreviewModal';
import ApproveInwardConfirmModal from './ApproveInwardConfirmModal';
import EditInwardModal from './EditInwardModal';
import { formatINR } from '../../utils/gstCalculator';
import { safeFormatDate } from '../../utils/dateUtils';

const InwardHistoryModal = ({ gatePass, onClose }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedInward, setSelectedInward] = useState(null);
  const [approvingInward, setApprovingInward] = useState(null);
  const [editingInward, setEditingInward] = useState(null);

  useEffect(() => {
    const fetchHistory = async () => {
      if (!gatePass?._id && !gatePass?.gatePassNumber) return;
      try {
        setLoading(true);
        const data = await getInwardHistoryByGatePass(gatePass.gatePassNumber || gatePass._id);
        const list = data.data?.history || data.history || data.data || [];
        setHistory(Array.isArray(list) ? list : []);
      } catch (err) {
        console.error('Failed to load inward history:', err);
        setError(err.message || 'Failed to fetch inward history.');
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [gatePass]);

  const handleOpenConsolidated = () => {
    if (!history || history.length === 0) return;

    const sortedHistory = [...history].sort((a, b) => new Date(a.inwardDate || a.createdAt) - new Date(b.inwardDate || b.createdAt));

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
      _id: `consolidated-${gatePass?.gatePassNumber || gatePass?._id}`,
      inwardNumber: `MI-CONSOLIDATED-${gatePass?.gatePassNumber}`,
      gatePassId: gatePass?._id,
      gatePassNumber: gatePass?.gatePassNumber,
      gateEntryNumber: latest.gateEntryNumber || 'CONSOLIDATED',
      inwardDate: latest.inwardDate || latest.createdAt,
      documentType: 'Consolidated Receipt',
      challanInvoiceNumber: `CONSOLIDATED (${sortedHistory.length} Vouchers)`,
      partyName: gatePass?.partyName || gatePass?.companyName || latest.partyName,
      items: allItems,
      subtotal,
      totalCgst,
      totalSgst,
      totalIgst,
      totalGst,
      grandTotal,
      remarks: remarksList.join(' | ') || 'Master Consolidated Material Inward Receipt',
      createdBy: latest.createdBy || 'Admin',
      isConsolidated: true,
      inwardCount: sortedHistory.length,
      gatePassStatus: gatePass?.gatePassStatus || gatePass?.status,
      returnStatus: gatePass?.returnStatus
    };

    setSelectedInward(consolidatedDoc);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-slate-100 bg-slate-50/50 rounded-t-xl">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-brand-denim/10 text-brand-denim rounded-lg">
              <FileText size={20} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-base sm:text-lg">
                Material Inward Receipts & Timeline
              </h3>
              <p className="text-xs text-slate-500">
                Gate Pass No: <span className="font-bold text-brand-navy">{gatePass?.gatePassNumber}</span> • {gatePass?.partyName || gatePass?.companyName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Gate Pass Status Banner */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-slate-400 block font-medium">Return Status</span>
              <span className={`font-bold inline-block px-2.5 py-0.5 rounded text-[11px] mt-1 ${
                gatePass?.returnStatus === 'FULLY_RETURNED' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                gatePass?.returnStatus === 'PARTIALLY_RETURNED' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                'bg-slate-100 text-slate-700'
              }`}>
                {gatePass?.returnStatus || 'PENDING'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Gate Pass Status</span>
              <span className={`font-bold inline-block px-2.5 py-0.5 rounded text-[11px] mt-1 ${
                gatePass?.gatePassStatus === 'CLOSED' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-blue-100 text-blue-800 border border-blue-200'
              }`}>
                {gatePass?.gatePassStatus || 'OPEN'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Inward Vouchers Logged</span>
              <span className="font-extrabold text-slate-800 text-sm mt-0.5 block">{history.length} Receipts</span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">Gate Pass Issue Date</span>
              <span className="font-semibold text-slate-800 text-xs mt-0.5 block">
                {safeFormatDate(gatePass?.date || gatePass?.createdAt, 'dd MMM yyyy')}
              </span>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12 text-slate-400">
              <Clock className="w-8 h-8 animate-spin mx-auto mb-2 text-brand-denim" />
              Loading inward receipts timeline...
            </div>
          ) : error ? (
            <div className="bg-rose-50 text-rose-600 p-4 rounded-lg text-sm text-center">
              {error}
            </div>
          ) : history.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-xl">
              <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-600 font-medium text-sm">No Material Inwards Recorded Yet</p>
              <p className="text-xs text-slate-400 mt-1">When materials are received against this returnable gate pass, inward receipts will be stored here.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Inward Receipts History ({history.length})</h4>
                {history.length > 0 && (
                  <button
                    onClick={handleOpenConsolidated}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all"
                  >
                    <FileText size={14} /> Preview Master Consolidated Receipt ({history.length} Vouchers)
                  </button>
                )}
              </div>
              {history.map((inward, index) => {
                const isApproved = String(inward.status || '').toUpperCase() === 'APPROVED' || Boolean(inward.approvedAt) || inward.isApproved === true;

                return (
                  <div 
                    key={inward._id || index}
                    className="border border-slate-200 rounded-xl p-4 bg-white hover:border-brand-denim/40 transition-all shadow-sm space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3">