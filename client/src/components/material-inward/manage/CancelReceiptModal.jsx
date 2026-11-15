import React, { useState } from 'react';
import { X, AlertTriangle, Ban } from 'lucide-react';
import { toast } from 'sonner';
import { materialInwardManageService } from '../../../services/materialInwardManageService';
import { useAuth } from '../../../context/AuthContext';

const CancelReceiptModal = ({ receipt, onClose, onSuccess }) => {
  const { user } = useAuth();
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!receipt) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast.error('Please enter a cancellation reason.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await materialInwardManageService.cancelReceipt(receipt._id || receipt.inwardNumber, {
        reason: reason.trim(),
        cancelledBy: user?.name || user?.username || 'Store Manager'
      });

      if (res.success || res.data) {
        toast.success(`Receipt ${receipt.inwardNumber} cancelled successfully.`);
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err) {
      console.error('Cancel receipt error:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to cancel receipt.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fadeIn"
      onClick={(e) => {
        if (!submitting && e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-rose-50/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shadow-2xs">
              <Ban size={18} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Cancel Material Inward Receipt
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Voucher Ref: <span className="font-bold text-slate-700">{receipt.inwardNumber}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-xl text-rose-800 space-y-1">
            <div className="flex items-center gap-1.5 font-bold">
              <AlertTriangle size={14} className="text-rose-600 shrink-0" />
              <span>Permanent Cancellation Warning</span>
            </div>
            <p className="text-[11px] text-rose-700 leading-relaxed">
              Cancelling this receipt will deduct its received quantities ({receipt.totalQuantity || 0} units) from the parent Gate Pass return totals and reopen pending quantities. This action cannot be reversed.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Reason for Cancellation <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Inward logged against incorrect gate pass, wrong items or duplicate entry..."
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer disabled:opacity-60"
            >
              <Ban size={14} />
              <span>{submitting ? 'Cancelling...' : 'Confirm Cancellation'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CancelReceiptModal;

