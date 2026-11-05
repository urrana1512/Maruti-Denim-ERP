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