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
          >
            <X size={18} />
          </button>
        </div>

        {/* Gate Pass Summary Ribbon */}
        <div className="bg-gradient-to-r from-slate-900 via-brand-navy to-slate-900 text-white p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-slate-400 text-[10px] uppercase font-bold block">Issued Qty</span>
            <span className="text-sm font-extrabold text-white">{gatePass.totalReturnableQty || 0} Units</span>
          </div>
          <div>
            <span className="text-emerald-300 text-[10px] uppercase font-bold block">Total Received</span>
            <span className="text-sm font-black text-emerald-400">{gatePass.totalReceivedQty || 0} Units</span>
          </div>
          <div>
            <span className="text-amber-300 text-[10px] uppercase font-bold block">Remaining Pending</span>
            <span className="text-sm font-black text-amber-400">{gatePass.totalPendingQty || 0} Units</span>
          </div>
          <div>
            <span className="text-slate-400 text-[10px] uppercase font-bold block">Return Status</span>
            <span className="text-xs font-bold text-teal-300 block mt-0.5">{gatePass.returnStatus}</span>
          </div>
        </div>

        {/* Timeline Body */}
        <div className="p-6 max-h-[60vh] overflow-y-auto space-y-4">
          {loading ? (
            <div className="py-12 text-center space-y-2">
              <div className="w-8 h-8 rounded-full border-2 border-brand-denim border-t-transparent animate-spin mx-auto" />
              <p className="text-xs text-slate-500">Loading chronological receipt timeline...</p>
            </div>
          ) : timeline.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 italic">
              No historical events recorded for this gate pass.
            </div>
          ) : (
            <div className="relative pl-6 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 space-y-6">
              {timeline.map((event, idx) => {
                let dotColor = 'bg-blue-500 ring-blue-100';
                if (event.badgeColor === 'emerald') dotColor = 'bg-emerald-500 ring-emerald-100';
                if (event.badgeColor === 'indigo') dotColor = 'bg-indigo-600 ring-indigo-100';
                if (event.badgeColor === 'rose') dotColor = 'bg-rose-500 ring-rose-100';

                return (
                  <div key={event.id || idx} className="relative group">
                    {/* Timeline Node Dot */}
                    <div className={`absolute -left-6 top-1 w-3.5 h-3.5 rounded-full ${dotColor} ring-4 transition-transform group-hover:scale-125`} />

                    {/* Event Content Card */}
                    <div className="bg-slate-50/70 hover:bg-slate-50 rounded-xl p-3.5 border border-slate-200/80 transition-all shadow-2xs space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          {event.title}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                          <Calendar size={11} className="text-slate-400" />
                          {safeFormatDate(event.timestamp, 'dd MMM yyyy, hh:mm a')}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">
                        {event.description}
                      </p>

                      <div className="flex items-center justify-between pt-1 border-t border-slate-200/50 text-[11px] text-slate-500">
                        <span className="flex items-center gap-1">
                          <User size={11} className="text-slate-400" />
                          Logged by: <strong className="text-slate-700">{event.user}</strong>
                        </span>

                        {event.receipt && onPreviewReceipt && (
                          <button
                            type="button"
                            onClick={() => onPreviewReceipt(event.receipt)}
                            className="text-brand-denim hover:text-brand-navy font-bold flex items-center gap-0.5 transition-colors cursor-pointer"
                          >
                            <span>View Receipt</span>
                            <ArrowRight size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-lg transition-colors cursor-pointer"
          >
            Close Timeline
          </button>
        </div>
      </div>
    </div>
  );
};

export default GatePassHistoryTimelineModal;

