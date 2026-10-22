import React from 'react';
import { ShieldAlert, Lock, X } from 'lucide-react';

const AccessRestrictedModal = ({ isOpen, onClose, actionName, roleName }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-rose-100 text-center relative overflow-hidden">
        {/* Top Decorative Ambient Glow */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-rose-500 via-amber-500 to-rose-600" />

        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4 shadow-inner">
          <ShieldAlert size={36} />
        </div>

        <h3 className="text-xl font-bold text-slate-900 mb-1">Access Restricted</h3>
        
        <p className="text-xs sm:text-sm text-slate-600 mb-4 leading-relaxed">
          Your current assigned role <strong className="text-rose-700 font-bold">[{roleName || 'Employee'}]</strong> does not have permission to <strong className="text-slate-900">{actionName || 'perform this operational action'}</strong>.
        </p>

        <div className="p-3.5 bg-rose-50 rounded-xl border border-rose-200 text-left text-xs text-rose-900 space-y-1 mb-5">
          <div className="font-bold text-rose-950 flex items-center gap-1.5">
            <Lock size={14} className="text-rose-600" /> Operational Security Policy
          </div>
          <p className="text-slate-600 text-[11px]">
            Permissions are dynamically controlled by your Company Administrator via the Roles & RBAC Matrix panel.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-md transition-all text-sm cursor-pointer shadow-3d-hover"
        >
          Understand & Close
        </button>
      </div>
    </div>
  );
};

export default AccessRestrictedModal;
