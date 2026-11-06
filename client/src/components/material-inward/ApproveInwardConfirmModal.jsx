import React, { useState } from 'react';
import { X, CheckCircle2, AlertTriangle, Lock, ShieldCheck, FileCheck, Layers } from 'lucide-react';
import { toast } from 'sonner';
import { approveMaterialInward } from '../../services/materialInwardService';
import { formatINR } from '../../utils/gstCalculator';
import { safeFormatDate } from '../../utils/dateUtils';
import { useAuth } from '../../context/AuthContext';

const ApproveInwardConfirmModal = ({ inward, onClose, onSuccess }) => {
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleConfirmApprove = async () => {
    if (!inward?._id && !inward?.inwardNumber) return;
    try {
      setSubmitting(true);
      const res = await approveMaterialInward(inward._id || inward.inwardNumber, {
        approvedBy: user?.name || user?.username || 'Store Manager',
        approvedByDesignation: user?.designation || user?.roleName || ''
      });
      if (res.success || res.data) {
        setIsSuccess(true);
        toast.success(`Material Inward ${inward.inwardNumber} approved successfully! Edit functionality is now locked.`);
        setTimeout(() => {
          if (onSuccess) onSuccess(res.data || res);
          onClose();
        }, 700);
      }
    } catch (err) {
      console.error('Approval Error:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to approve Material Inward.');
      setSubmitting(false);
    }
  };

  const items = Array.isArray(inward.items) ? inward.items : [];
  const totalQty = items.reduce((acc, it) => acc + (Number(it.receivedQuantity ?? it.receiveQty ?? 0)), 0);

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto animate-fadeIn" 
      onClick={(e) => {
        if (!submitting && !isSuccess && e.target === e.currentTarget) onClose();
      }}
    >
      <style>{`
        @keyframes scaleInPop {
          0% {
            opacity: 0;
            transform: scale(0.92) translateY(14px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        @keyframes pulseGlow {
          0%, 100% {
            box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.4);
          }
          50% {
            box-shadow: 0 0 0 14px rgba(16, 185, 129, 0);
          }
        }
        .animate-modal-pop {
          animation: scaleInPop 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-pulse-glow {
          animation: pulseGlow 2s infinite;
        }
      `}</style>

      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200/90 w-full max-w-lg overflow-hidden animate-modal-pop relative">
        {/* Subtle Top Accent Gradient Line */}
        <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-brand-denim" />

        {isSuccess ? (
          /* Animated Success View */
          <div className="p-8 sm:p-10 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner animate-bounce">
              <CheckCircle2 size={36} />
            </div>
            <h3 className="text-xl font-extrabold text-slate-900">
              Approved & Locked!
            </h3>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Receipt <strong className="text-slate-800">{inward.inwardNumber}</strong> is now verified. Edit functionality has been permanently disabled.
            </p>
          </div>
        ) : (
          <>
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-sm animate-pulse-glow">
                    <ShieldCheck size={22} />
                  </div>
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 leading-tight">
                    Confirm Material Inward Approval
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Store Verification & Permanent Record Locking
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-4 text-xs text-slate-700 max-h-[78vh] overflow-y-auto">
              {/* Receipt & Gate Pass Badges */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                    Inward Receipt No
                  </span>
                  <span className="font-extrabold text-sm text-brand-navy">
                    {inward.inwardNumber}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                    Ref Gate Pass No
                  </span>
                  <span className="font-extrabold text-xs text-brand-denim bg-brand-denim/10 px-2.5 py-0.5 rounded border border-brand-denim/20 inline-block mt-0.5">
                    {inward.gatePassNumber}
                  </span>
                </div>
              </div>

              {/* Receipt Quick Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="bg-white border border-slate-200/80 rounded-lg p-2.5">
                  <span className="text-slate-400 font-medium block text-[10px]">Gate Entry No</span>
                  <span className="font-bold text-slate-800 truncate block">
                    {inward.gateEntryNumber || '-'}
                  </span>
                </div>
                <div className="bg-white border border-slate-200/80 rounded-lg p-2.5">
                  <span className="text-slate-400 font-medium block text-[10px]">Challan / Inv No</span>
                  <span className="font-bold text-slate-800 truncate block">
                    {inward.challanInvoiceNumber || '-'}
                  </span>
                </div>
                <div className="bg-white border border-slate-200/80 rounded-lg p-2.5 col-span-2 sm:col-span-1">
                  <span className="text-slate-400 font-medium block text-[10px]">Inward Date</span>
                  <span className="font-bold text-slate-800 block">
                    {safeFormatDate(inward.inwardDate || inward.createdAt, 'dd MMM yyyy')}
                  </span>
                </div>
              </div>

              {/* Items Summary */}
              {items.length > 0 && (
                <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50 space-y-2">
                  <div className="flex justify-between items-center text-[11px] font-bold text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <Layers size={13} className="text-slate-500" />
                      Returned Material Items ({items.length})
                    </span>
                    <span className="text-brand-denim font-extrabold">
                      Total Qty: {totalQty}
                    </span>
                  </div>
                  <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                    {items.map((it, idx) => (
                      <div key={idx} className="flex justify-between items-center bg-white p-2 rounded-lg border border-slate-200/70 text-[11px]">
                        <span className="font-semibold text-slate-800 truncate pr-2">
                          {it.description}
                        </span>
                        <span className="font-extrabold text-brand-navy whitespace-nowrap bg-slate-100 px-2 py-0.5 rounded">
                          {it.receivedQuantity ?? it.receiveQty} {it.unit || 'Nos'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Total & Amounts */}
              <div className="flex items-center justify-between p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-xl">
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-800 tracking-wider block">
                    Verified Receipt Grand Total
                  </span>
                  <span className="text-xs text-emerald-700 font-medium">
                    Including GST & applicable taxes
                  </span>
                </div>
                <span className="text-lg font-black text-emerald-900 tracking-tight">
                  {formatINR(inward.grandTotal)}
                </span>
              </div>

              {/* Critical Locking Notice */}
              <div className="bg-amber-50/90 border border-amber-300/80 rounded-xl p-3.5 flex items-start gap-3 shadow-sm">
                <div className="p-1.5 bg-amber-100 text-amber-700 rounded-lg flex-shrink-0 mt-0.5">
                  <Lock size={15} />
                </div>
                <div className="space-y-0.5 text-[11px] text-amber-900">
                  <strong className="block font-bold text-amber-950">
                    Audit Lock: Edit Functionality Will Be Disabled
                  </strong>
                  <p className="text-amber-800 leading-relaxed">
                    Once approved, all received quantities, prices, taxes, and document numbers will be permanently locked. The <strong>Edit</strong> button will be automatically disabled to comply with store audit integrity.
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Actions Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 rounded-b-2xl">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 text-xs font-semibold hover:bg-white hover:border-slate-400 transition-all shadow-sm disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmApprove}
                disabled={submitting}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 transition-all active:scale-95 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Verifying & Approving...</span>
                  </>
                ) : (
                  <>
                    <Lock size={13} />
                    <span>Confirm & Approve Receipt</span>
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ApproveInwardConfirmModal;
