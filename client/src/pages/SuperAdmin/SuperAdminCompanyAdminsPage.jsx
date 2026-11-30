import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import {
  ShieldCheck,
  Building2,
  RefreshCw,
  UserCheck,
  Lock,
  XCircle,
  AlertTriangle,
  Mail,
  Phone
} from 'lucide-react';
import { superAdminService } from '../../services/superAdminService';

const SuperAdminCompanyAdminsPage = () => {
  const [loading, setLoading] = useState(true);
  const [admins, setAdmins] = useState([]);

  // Reassign Modal
  const [showReassignModal, setShowReassignModal] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchAdmins = async () => {
    setLoading(true);
    try {
      const res = await superAdminService.getCompanyAdmins();
      if (res.success) {
        setAdmins(res.admins || []);
      }
    } catch (err) {
      toast.error('Failed to load company administrators.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleOpenReassignModal = (admin) => {
    setSelectedAdmin(admin);
    setNewAdminName(admin.adminName || '');
    setNewAdminEmail(admin.adminEmail || '');
    setNewAdminPassword('');
    setConfirmPassword('');
    setReason('');
    setShowReassignModal(true);
  };

  const handleReassignSubmit = async (e) => {
    e.preventDefault();
    if (!newAdminEmail || !confirmPassword) {
      toast.error('Admin email and Super Admin password confirmation are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await superAdminService.reassignCompanyAdmin({
        companyCode: selectedAdmin.companyCode,
        adminName: newAdminName,
        adminEmail: newAdminEmail,
        adminPassword: newAdminPassword,
        confirmPassword,
        reason
      });

      if (res.success) {
        toast.success(res.message);
        setShowReassignModal(false);
        fetchAdmins();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reassign company admin.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Company Administrator Management</h1>
          <p className="text-sm text-slate-500 font-medium mt-0.5">
            Monitor assigned corporate Company Administrators and execute secure admin reassignment workflows.
          </p>
        </div>

        <button
          onClick={fetchAdmins}
          className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 transition-all cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh List
        </button>
      </div>

      {/* Admin Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 bg-slate-200 rounded-2xl"></div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {admins.map((adm) => (
            <div key={adm.companyCode} className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <img
                      src={adm.logoUrl || '/Maruti denim logo.png'}
                      alt={adm.companyName}
                      className="h-9 w-9 object-contain p-1 bg-slate-50 border rounded-lg"
                    />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 leading-snug">{adm.companyName}</h3>
                      <p className="text-[10px] font-mono text-slate-400 font-bold uppercase">{adm.companyCode}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {adm.status}
                  </span>
                </div>
