import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import { roleService } from '../../services/roleService';
import { decryptText, decryptUserFields } from '../../utils/decryption';
import { toast } from 'sonner';
import {
  Users,
  Search,
  Filter,
  UserCheck,
  UserX,
  Edit,
  Trash2,
  Shield,
  Phone,
  Mail,
  Building2,
  AlertTriangle,
  X,
  RefreshCw
} from 'lucide-react';

const DEPARTMENTS = ['ALL', 'Store', 'Purchase', 'Maintenance', 'Accounts', 'Operations', 'Quality Control', 'IT', 'HR & Admin', 'Admin'];

const AdminUsersPage = () => {
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') || 'ALL';

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');

  // Modals state
  const [approveModalUser, setApproveModalUser] = useState(null);
  const [selectedRoleId, setSelectedRoleId] = useState('');

  const [rejectModalUser, setRejectModalUser] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const [editModalUser, setEditModalUser] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '', department: '', designation: '', roleId: '' });

  const [deleteModalUser, setDeleteModalUser] = useState(null);
  const [assignRoleModalUser, setAssignRoleModalUser] = useState(null);
  const [assignRoleId, setAssignRoleId] = useState('');

  const fetchUsersAndRoles = async () => {
    setLoading(true);
    try {
      const [uRes, rRes] = await Promise.all([
        adminService.getUsers({ search, status: statusFilter, department: deptFilter, role: roleFilter }),
        roleService.getRoles()
      ]);
      if (uRes && uRes.success) {
        const rawList = Array.isArray(uRes.users) ? uRes.users : (Array.isArray(uRes.data) ? uRes.data : []);
        setUsers(rawList.map(u => decryptUserFields(u)));
      }
      if (rRes && rRes.success) setRoles(Array.isArray(rRes.roles) ? rRes.roles : (Array.isArray(rRes.data) ? rRes.data : []));
    } catch (err) {
      toast.error('Error fetching user accounts or roles.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsersAndRoles();
  }, [statusFilter, deptFilter, roleFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchUsersAndRoles();
  };

  const handleApprove = async () => {
    if (!approveModalUser) return;
    try {
      const res = await adminService.approveUser(approveModalUser._id, selectedRoleId);
      if (res.success) {
        toast.success(res.message);
        setApproveModalUser(null);
        fetchUsersAndRoles();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Approval failed.');
    }
  };

  const handleReject = async () => {
    if (!rejectModalUser) return;
    try {
      const res = await adminService.rejectUser(rejectModalUser._id, rejectionReason);
      if (res.success) {
        toast.success(res.message);
        setRejectModalUser(null);
        fetchUsersAndRoles();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Rejection failed.');
    }
  };

  const handleToggleStatus = async (user, newStatus) => {
    try {
      const res = await adminService.toggleUserStatus(user._id, newStatus);
      if (res.success) {
        toast.success(res.message);
        fetchUsersAndRoles();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status toggle failed.');
    }
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    if (!editModalUser) return;
    try {
      const res = await adminService.updateUser(editModalUser._id, editForm);
      if (res.success) {
        toast.success(res.message);
        setEditModalUser(null);
        fetchUsersAndRoles();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error updating user.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModalUser) return;
    try {
      const res = await adminService.deleteUser(deleteModalUser._id);
      if (res.success) {
        toast.success(res.message);
        setDeleteModalUser(null);
        fetchUsersAndRoles();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'User deletion failed.');
    }
  };

  const openEditModal = (user) => {
    setEditModalUser(user);
    setEditForm({
      name: user.name,
      email: user.email,
      phone: user.phone,
      department: user.department,
      designation: user.designation,
      roleId: user.role?._id || ''
    });
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'APPROVED':
      case 'ACTIVE':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">Active</span>;
      case 'PENDING_APPROVAL':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-amber-100 text-amber-800 border border-amber-300 animate-pulse">Pending Approval</span>;
      case 'REJECTED':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-rose-100 text-rose-800 border border-rose-300">Rejected</span>;
      case 'INACTIVE':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-slate-200 text-slate-700 border border-slate-300">Deactivated</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-slate-100 text-slate-800">{status}</span>;
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 min-w-0 max-w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-brand-navy">Enterprise User Management</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">Approve registrations, assign RBAC roles, edit profiles, and activate accounts</p>
        </div>
        <button
          onClick={fetchUsersAndRoles}
          className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold rounded-md border border-border-subtle shadow-sm transition-colors flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw size={16} /> Refresh List
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-surface-card p-3 sm:p-4 rounded-xl border border-border-subtle shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-1 items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, phone, or designation..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-border-subtle rounded-md focus:ring-1 focus:ring-brand-denim outline-none"
            />
          </div>
          <button type="submit" className="px-4 py-2 bg-brand-navy text-white text-xs sm:text-sm font-semibold rounded-md hover:bg-slate-800">
            Search
          </button>
        </form>
