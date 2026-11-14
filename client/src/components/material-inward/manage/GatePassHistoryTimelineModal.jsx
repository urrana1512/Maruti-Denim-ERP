import React, { useState, useEffect } from 'react';
import { 
  X, 
  History, 
  CheckCircle2, 
  Clock, 
  FileText, 
  Layers, 
  Ban, 
  Calendar, 
  User, 
  Building2, 
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { safeFormatDate } from '../../../utils/dateUtils';
import { materialInwardManageService } from '../../../services/materialInwardManageService';

const GatePassHistoryTimelineModal = ({ gatePass, onClose, onPreviewReceipt }) => {
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      if (!gatePass?._id && !gatePass?.gatePassNumber) return;
      try {
        setLoading(true);
        const res = await materialInwardManageService.getGatePassHistory(gatePass.gatePassNumber || gatePass._id);
        if (res.success && res.data) {
          setTimeline(res.data.timeline || []);
        }
      } catch (err) {
        console.warn('Failed to load gate pass receipt history:', err);
        // Fallback: construct local timeline from gatePass object
        const localEvents = [];
        localEvents.push({
          id: 'gp-create',
          type: 'GATE_PASS_CREATED',
          title: `Gate Pass Created (${gatePass.gatePassNumber})`,
          description: `Issued to ${gatePass.partyName} by ${gatePass.createdBy || 'Staff'}`,
          user: gatePass.createdBy || 'Staff',
          timestamp: gatePass.createdAt || gatePass.date,
          badgeColor: 'blue'
        });

        if (gatePass.approvalStatus === 'Approved') {
          localEvents.push({
            id: 'gp-approve',
            type: 'GATE_PASS_APPROVED',
            title: 'Gate Pass Approved',
            description: `Approved by Store Manager`,
            user: 'Store Manager',
            timestamp: gatePass.date,
            badgeColor: 'emerald'
          });
        }

        (gatePass.receipts || []).forEach((r, idx) => {
          localEvents.push({
            id: `inw-${idx}`,
            type: 'INWARD_CREATED',
            title: `Material Inward Logged (${r.inwardNumber})`,
            description: `Received ${r.totalQuantity || 0} units. Gate Entry: ${r.gateEntryNumber || 'N/A'}, Challan: ${r.challanInvoiceNumber || 'N/A'}. Total: ₹${(r.grandTotal || 0).toLocaleString('en-IN')}`,
            user: r.createdBy || 'Store Executive',
            timestamp: r.createdAt || r.inwardDate,
            badgeColor: 'indigo',
            receipt: r
          });
        });

        localEvents.sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
        setTimeline(localEvents);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [gatePass]);

  if (!gatePass) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto animate-fadeIn"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200/90 w-full max-w-2xl overflow-hidden animate-scale-in my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-navy text-white flex items-center justify-center shadow-sm">
              <History size={20} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 leading-tight">
                Gate Pass Receipt History & Timeline
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Gate Pass: <span className="font-extrabold text-brand-navy">{gatePass.gatePassNumber}</span> • {gatePass.partyName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60"