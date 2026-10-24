import React, { useState, useEffect, useMemo } from 'react';
import { roleService } from '../../services/roleService';
import { adminService } from '../../services/adminService';
import { toast } from 'sonner';
import {
  Shield,
  ShieldCheck,
  Plus,
  Edit,
  Trash2,
  Users,
  Search,
  CheckSquare,
  Square,
  ChevronDown,
  ChevronUp,
  X,
  AlertTriangle,
  Copy,
  Info,
  Sparkles,
  Check,
  UserCheck
} from 'lucide-react';

const PERMISSION_CATALOG = [
  {
    module: 'Dashboard',
    moduleKey: 'dashboard',
    actions: [
      { key: 'dashboard:view', label: 'View Dashboard Analytics', description: 'Access operational dashboard and metrics' }
    ]
  },
  {
    module: 'Gate Pass Module',
    moduleKey: 'gatepass',
    actions: [
      { key: 'gatepass:view', label: 'View Gate Passes', description: 'View returnable & non-returnable gate passes' },
      { key: 'gatepass:create', label: 'Create Gate Pass', description: 'Draft and submit new gate pass requests' },
      { key: 'gatepass:edit', label: 'Edit Gate Pass', description: 'Modify details of existing gate passes' },
      { key: 'gatepass:delete', label: 'Delete / Cancel Gate Pass', description: 'Cancel or soft-delete gate pass records' },
      { key: 'gatepass:approve', label: 'Approve / Reject Gate Pass', description: 'Authorize or reject pending gate pass dispatches' },
      { key: 'gatepass:close', label: 'Force Close Gate Pass', description: 'Close completed or overdue returnable passes' },
      { key: 'gatepass:export', label: 'Export Gate Passes', description: 'Download PDF / Excel pass records' }
    ]
  },
  {
    module: 'Inward & Returnable Receipts',
    moduleKey: 'inward',
    actions: [
      { key: 'inward:view', label: 'View Inward Receipts', description: 'Inspect incoming material records' },
      { key: 'inward:create', label: 'Record Material Inward', description: 'Process material entry receipts' },
      { key: 'inward:edit', label: 'Edit Inward Receipt', description: 'Modify inward entry quantities and items' },
      { key: 'inward:delete', label: 'Delete Inward Receipt', description: 'Remove inward entry records' }
    ]
  },
  {
    module: 'Master Data',
    moduleKey: 'masterdata',
    actions: [
      { key: 'masterdata:view', label: 'View Item & Vendor Master', description: 'View system item catalogs and vendors' },
      { key: 'masterdata:create', label: 'Create Master Records', description: 'Add new item or vendor definitions' },
      { key: 'masterdata:edit', label: 'Edit Master Records', description: 'Update existing item or vendor details' },
      { key: 'masterdata:delete', label: 'Delete Master Records', description: 'Remove items or vendors from master registry' }
    ]
  },
  {
    module: 'User Management',
    moduleKey: 'user_management',
    actions: [
      { key: 'user_management:view', label: 'View Employee Directory', description: 'View company staff directory and status' },
      { key: 'user_management:create', label: 'Add / Register Employee', description: 'Initiate account creation for employees' },
      { key: 'user_management:edit', label: 'Edit Employee Profile', description: 'Update department, designation, and contact details' },
      { key: 'user_management:approve', label: 'Approve / Reject Accounts', description: 'Approve or reject pending registration requests' },
      { key: 'user_management:deactivate', label: 'Deactivate / Restore Accounts', description: 'Deactivate or restore employee access' },
      { key: 'user_management:assign_role', label: 'Assign Roles to Users', description: 'Change employee role assignments' }
    ]
  },
  {
    module: 'Roles & Permissions (RBAC)',
    moduleKey: 'rbac',
    actions: [
      { key: 'rbac:view', label: 'View Roles & Matrix', description: 'View enterprise roles and permission matrix' },
      { key: 'rbac:create', label: 'Create Custom Roles', description: 'Build new custom company roles' },
      { key: 'rbac:edit', label: 'Edit Role Permissions', description: 'Modify permissions for existing custom/system roles' },
      { key: 'rbac:delete', label: 'Delete Custom Roles', description: 'Remove custom roles from company database' },
      { key: 'rbac:assign', label: 'Bulk Assign Roles', description: 'Assign roles to multiple employees at once' }
    ]
  },
  {
    module: 'MIS Reports & Analytics',
    moduleKey: 'reports',
    actions: [
      { key: 'reports:view', label: 'View MIS Reports', description: 'Access audit summaries and material reports' },
      { key: 'reports:export', label: 'Export Reports (Excel/PDF)', description: 'Download raw report exports' }
    ]
  },
  {
    module: 'Notifications & Alerts',
    moduleKey: 'notifications',
    actions: [
      { key: 'notifications:view', label: 'View Notifications', description: 'Receive and inspect system alert notifications' }
    ]
  },
  {
    module: 'Audit Logs',
    moduleKey: 'audit',
    actions: [
      { key: 'audit:view', label: 'View Enterprise Audit Logs', description: 'Inspect immutable system security and activity logs' }
    ]
  }
];

const AdminRolesPage = () => {
  const [roles, setRoles] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('ALL'); // ALL, SYSTEM, CUSTOM
  const [viewMode, setViewMode] = useState('cards'); // 'cards' or 'matrix'

  // Modal States
  const [modalRole, setModalRole] = useState(null); // null when closed
  const [roleName, setRoleName] = useState('');
  const [roleDesc, setRoleDesc] = useState('');
  const [selectedPerms, setSelectedPerms] = useState([]);
  const [collapsedModules, setCollapsedModules] = useState({});

  // Assign Users Modal State
  const [assignModalRole, setAssignModalRole] = useState(null);
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);
  const [employeeSearch, setEmployeeSearch] = useState('');

  // Reassignment & Delete Confirmation Modal State
  const [deleteConfirmationRole, setDeleteConfirmationRole] = useState(null);
  const [reassignTargetRoleId, setReassignTargetRoleId] = useState('');

  const fetchRolesAndUsers = async () => {
    setLoading(true);
    try {
      const [rolesRes, usersRes] = await Promise.all([
        roleService.getRoles().catch(() => ({ success: false, roles: [] })),
        adminService.getUsers().catch(() => ({ success: false, users: [] }))
      ]);

      if (rolesRes && rolesRes.success) {
        setRoles(Array.isArray(rolesRes.roles) ? rolesRes.roles : []);
      }
      if (usersRes && usersRes.success) {
        setEmployees(Array.isArray(usersRes.users) ? usersRes.users : (Array.isArray(usersRes.data) ? usersRes.data : []));
      }
    } catch (err) {
      toast.error('Failed to load roles or employee records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRolesAndUsers();
  }, []);

  const filteredRoles = useMemo(() => {
    return roles.filter((r) => {
      const matchSearch =
        r.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.code?.toLowerCase().includes(searchTerm.toLowerCase());

      if (filterType === 'SYSTEM') return matchSearch && r.isSystemRole;
      if (filterType === 'CUSTOM') return matchSearch && !r.isSystemRole;
      return matchSearch;
    });
  }, [roles, searchTerm, filterType]);

  // Open Create Role Modal
  const openCreateModal = () => {
    setModalRole({});
    setRoleName('');
    setRoleDesc('');
    setSelectedPerms(['gatepass:view', 'masterdata:view', 'reports:view']);
    setCollapsedModules({});
  };

  // Open Edit Role Modal
  const openEditModal = (role) => {
    setModalRole(role);
    setRoleName(role.name);
    setRoleDesc(role.description || '');
    const currentPerms = role.permissions || [];
    if (currentPerms.includes('*') || currentPerms.includes('admin_access')) {
      const allKeys = PERMISSION_CATALOG.flatMap((m) => m.actions.map((a) => a.key));
      setSelectedPerms(allKeys);
    } else {
      setSelectedPerms(currentPerms);
    }
    setCollapsedModules({});
  };

  // Open Duplicate Role Modal
  const openDuplicateModal = (role) => {
    setModalRole({});
    setRoleName(`${role.name} (Copy)`);
    setRoleDesc(`Custom role duplicated from ${role.name}`);
    setSelectedPerms(role.permissions || []);
    setCollapsedModules({});
  };

  // Toggle single permission
  const togglePermission = (permKey) => {
    if (selectedPerms.includes(permKey)) {
      setSelectedPerms(selectedPerms.filter((p) => p !== permKey));
    } else {
      setSelectedPerms([...selectedPerms, permKey]);
    }
  };

  // Module Level Select All / Clear
  const selectAllInModule = (moduleKey) => {
    const mod = PERMISSION_CATALOG.find((m) => m.moduleKey === moduleKey);
    if (!mod) return;
    const modKeys = mod.actions.map((a) => a.key);
    const updated = Array.from(new Set([...selectedPerms, ...modKeys]));
    setSelectedPerms(updated);
  };

  const clearModule = (moduleKey) => {
    const mod = PERMISSION_CATALOG.find((m) => m.moduleKey === moduleKey);
    if (!mod) return;
    const modKeys = new Set(mod.actions.map((a) => a.key));
    setSelectedPerms(selectedPerms.filter((p) => !modKeys.has(p)));
  };

  const toggleModuleCollapse = (moduleKey) => {
    setCollapsedModules((prev) => ({ ...prev, [moduleKey]: !prev[moduleKey] }));
  };

  // Generate Plain Language Summary
  const livePreviewSummary = useMemo(() => {
    if (selectedPerms.length === 0) return 'This role has no active permissions.';
    if (selectedPerms.includes('*') || selectedPerms.length >= 25) return 'This role possesses full, unrestricted Company Admin capabilities across all modules.';

    const grantedModules = [];
    PERMISSION_CATALOG.forEach((mod) => {
      const granted = mod.actions.filter((a) => selectedPerms.includes(a.key));
      if (granted.length > 0) {
        const actionNames = granted.map((a) => a.label.replace(/^View |^Create |^Edit |^Delete /, '').toLowerCase()).join(', ');
        grantedModules.push(`${mod.module} (${actionNames})`);
      }
    });

    return `This role grants access to: ${grantedModules.join(' • ')}.`;
  }, [selectedPerms]);

  // Handle Save Role
  const handleSaveRole = async (e) => {
    e.preventDefault();
    if (!roleName.trim()) {
      toast.error('Role name is required.');
      return;
    }
    if (selectedPerms.length === 0) {
      toast.error('At least one permission selection is required.');
      return;
    }

    try {
      if (modalRole._id) {
        const res = await roleService.updateRole(modalRole._id, {
          name: roleName.trim(),
          description: roleDesc.trim(),
          permissions: selectedPerms
        });
        if (res.success) {
          toast.success(res.message);
          setModalRole(null);
          window.dispatchEvent(new Event('maruti-rbac-updated'));
          fetchRolesAndUsers();
        }
      } else {
        const res = await roleService.createRole({
          name: roleName.trim(),
          description: roleDesc.trim(),
          permissions: selectedPerms
        });
        if (res.success) {
          toast.success(res.message);
          setModalRole(null);
          window.dispatchEvent(new Event('maruti-rbac-updated'));
          fetchRolesAndUsers();
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save role permissions.');
    }
  };

  // Handle Delete Role
  const handleDeleteRoleClick = async (role) => {
    if (role.isSystemRole) {
      toast.error('System roles are protected and cannot be deleted.');
      return;
    }

    try {
      const res = await roleService.deleteRole(role._id);
      if (res.success) {
        toast.success(res.message);
        fetchRolesAndUsers();
      }
    } catch (err) {
      if (err.response?.data?.requiresReassignment) {
        setDeleteConfirmationRole({
          role,
          userCount: err.response.data.userCount,
          assignedUsers: err.response.data.assignedUsers || []
        });
        const otherRoles = roles.filter((r) => r._id !== role._id);
        if (otherRoles.length > 0) setReassignTargetRoleId(otherRoles[0]._id);
      } else {
        toast.error(err.response?.data?.message || 'Error deleting role.');
      }
    }
  };

  // Confirm Guided Reassignment & Delete
  const handleConfirmReassignAndDelete = async () => {
    if (!deleteConfirmationRole || !reassignTargetRoleId) {
      toast.error('Please select a target role for employee reassignment.');
      return;
    }

    try {
      const res = await roleService.deleteRole(deleteConfirmationRole.role._id, reassignTargetRoleId);
      if (res.success) {
        toast.success(res.message);
        setDeleteConfirmationRole(null);
        fetchRolesAndUsers();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reassign employees and delete role.');
    }
  };

  // Open Assign Employees Modal
  const openAssignModal = (role) => {
    setAssignModalRole(role);
    const currentlyAssigned = employees
      .filter((e) => e.role === role._id || e.role?._id === role._id || e.roleName === role.name)
      .map((e) => e._id);
    setSelectedEmployeeIds(currentlyAssigned);
    setEmployeeSearch('');
  };

  // Toggle single employee for assignment
  const toggleEmployeeSelection = (empId) => {
    if (selectedEmployeeIds.includes(empId)) {
      setSelectedEmployeeIds(selectedEmployeeIds.filter((id) => id !== empId));
    } else {
      setSelectedEmployeeIds([...selectedEmployeeIds, empId]);
    }
  };

  // Filtered employees for assign modal
  const filteredEmployeesForAssign = useMemo(() => {
    return employees.filter((e) => {
      const name = e.name || '';
      const email = e.email || '';
      const dept = e.department || '';
      const query = employeeSearch.toLowerCase();
      return name.toLowerCase().includes(query) || email.toLowerCase().includes(query) || dept.toLowerCase().includes(query);
    });
  }, [employees, employeeSearch]);

  // Submit Bulk Role Assignment
  const handleSaveRoleAssignments = async () => {
    if (!assignModalRole) return;
    try {
      const res = await roleService.assignRoleToUsers(assignModalRole._id, selectedEmployeeIds);
      if (res.success) {
        toast.success(res.message);
        setAssignModalRole(null);
        fetchRolesAndUsers();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update role assignments.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-card p-6 rounded-xl border border-border-subtle shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="text-brand-navy" size={24} />
            <h1 className="text-xl sm:text-2xl font-bold text-brand-navy">Roles & Permission Management (RBAC)</h1>
          </div>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            Define granular module-level authorization rules and assign roles to company employees
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-4 py-2.5 bg-brand-navy hover:bg-slate-800 text-white text-xs sm:text-sm font-bold rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus size={18} /> Create Custom Role
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search roles by name or description..."
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-brand-navy bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-semibold">
            <button
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'cards' ? 'bg-white text-brand-navy shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Shield size={14} /> Role Cards
            </button>
            <button
              onClick={() => setViewMode('matrix')}
              className={`px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'matrix' ? 'bg-white text-brand-navy shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CheckSquare size={14} /> Permission Matrix
            </button>
          </div>

          <div className="flex items-center gap-1.5 self-start sm:self-auto bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-semibold">
            {['ALL', 'SYSTEM', 'CUSTOM'].map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                  filterType === type ? 'bg-white text-brand-navy shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {type === 'ALL' ? 'All Roles' : type === 'SYSTEM' ? 'System Roles' : 'Custom Roles'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Skeleton Loading State */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-surface-card p-6 rounded-xl border border-border-subtle animate-pulse space-y-4">
              <div className="h-6 bg-slate-200 rounded w-1/2"></div>
              <div className="h-10 bg-slate-100 rounded w-full"></div>
              <div className="h-24 bg-slate-100 rounded w-full"></div>
            </div>
          ))}
        </div>
      ) : filteredRoles.length === 0 ? (
        /* Empty State */
        <div className="bg-surface-card rounded-xl border border-dashed border-slate-300 p-12 text-center space-y-3">
          <Shield className="mx-auto text-slate-400" size={40} />
          <h3 className="text-base font-bold text-slate-700">No Custom Roles Found</h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            {searchTerm || filterType !== 'ALL'
              ? 'No enterprise roles matched your filter parameters.'
              : 'Create custom roles to assign specific module permissions to your team.'}
          </p>
          {!searchTerm && filterType === 'ALL' && (
            <button
              onClick={openCreateModal}
              className="mt-2 px-4 py-2 bg-brand-navy text-white text-xs sm:text-sm font-bold rounded-lg hover:bg-slate-800"
            >
              + Create First Custom Role
            </button>
          )}
        </div>
      ) : viewMode === 'cards' ? (
        /* Roles Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRoles.map((r) => {
            const isSystem = r.isSystemRole || r.code === 'admin';
            const permCount = r.permissions?.includes('*') ? PERMISSION_CATALOG.flatMap((m) => m.actions).length : r.permissions?.length || 0;

            return (
              <div
                key={r._id}
                className="bg-surface-card rounded-xl border border-border-subtle p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <Shield className={isSystem ? 'text-brand-navy' : 'text-slate-600'} size={20} />
                      <h3 className="font-bold text-brand-navy text-base sm:text-lg">{r.name}</h3>
                    </div>
                    {isSystem ? (
                      <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-blue-50 text-brand-navy border border-blue-200">
                        System Protected
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Custom Role
                      </span>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-slate-500 mb-4 min-h-[36px]">{r.description || 'Enterprise Operational Role'}</p>

                  <div className="flex items-center justify-between py-2.5 px-3 bg-slate-50 rounded-lg border border-slate-100 text-xs mb-4">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                      <Users size={15} className="text-slate-500" />
                      <span>{r.userCount || 0} Assigned Employees</span>
                    </div>
                    <button
                      onClick={() => openAssignModal(r)}
                      className="text-brand-navy hover:underline font-bold text-xs cursor-pointer"
                    >
                      Manage &rarr;
                    </button>
                  </div>

                  <div className="border-t border-slate-100 pt-3">
                    <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center justify-between">
                      <span>Permissions</span>
                      <span className="text-brand-navy font-bold text-xs bg-slate-100 px-2 py-0.5 rounded">
                        {permCount} Granted
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
                      {r.permissions?.includes('*') ? (
                        <span className="px-2 py-1 text-xs font-bold bg-amber-50 text-amber-800 rounded border border-amber-200">
                          ⚡ Full Enterprise Control (*)
                        </span>
                      ) : (
                        r.permissions?.slice(0, 8).map((p) => (
                          <span key={p} className="px-2 py-0.5 text-[11px] font-medium bg-slate-100 text-slate-700 rounded border border-slate-200">
                            {p}
                          </span>
                        ))
                      )}
                      {r.permissions && r.permissions.length > 8 && !r.permissions.includes('*') && (
                        <span className="px-2 py-0.5 text-[11px] font-bold text-slate-400">
                          +{r.permissions.length - 8} more
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => openDuplicateModal(r)}
                    title="Duplicate Role"
                    className="p-1.5 text-slate-500 hover:text-brand-navy hover:bg-slate-100 rounded cursor-pointer transition-colors"
                  >
                    <Copy size={16} />
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditModal(r)}
                      className="px-3 py-1.5 text-xs font-semibold text-brand-navy bg-slate-100 hover:bg-slate-200 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Edit size={14} /> Edit Matrix
                    </button>

                    {!isSystem && (
                      <button
                        onClick={() => handleDeleteRoleClick(r)}
                        className="px-3 py-1.5 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* RBAC PERMISSION MATRIX COMPARISON TABLE */
        <div className="bg-surface-card rounded-xl border border-border-subtle shadow-sm overflow-x-auto">
          <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="text-emerald-400" size={20} />
              <h3 className="font-bold text-sm sm:text-base">Side-by-Side RBAC Permission Matrix</h3>
            </div>
            <span className="text-xs text-slate-300">
              Showing {filteredRoles.length} Enterprise Roles
            </span>
          </div>

          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-bold uppercase tracking-wider">
                <th className="p-3 sticky left-0 bg-slate-100 min-w-[220px] shadow-sm z-10 border-r border-slate-200">
                  Module / Operational Action
                </th>
                {filteredRoles.map((role) => (
                  <th key={role._id} className="p-3 text-center min-w-[140px] border-r border-slate-200">
                    <div className="font-bold text-slate-900 truncate max-w-[130px] mx-auto">{role.name}</div>
                    <div className="text-[10px] text-slate-500 font-normal mt-0.5">
                      {role.userCount || 0} Employees
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {PERMISSION_CATALOG.map((mod) => (
                <React.Fragment key={mod.moduleKey}>
                  <tr className="bg-slate-50/90 font-bold text-slate-900 border-t border-b border-slate-200">
                    <td
                      colSpan={filteredRoles.length + 1}
                      className="p-2.5 px-3 uppercase text-[11px] tracking-wider text-brand-navy bg-blue-50/60"
                    >
                      {mod.module} Module ({mod.actions.length} Actions)
                    </td>
                  </tr>

                  {mod.actions.map((act) => (
                    <tr key={act.key} className="hover:bg-slate-50 transition-colors">
                      <td className="p-2.5 px-3 sticky left-0 bg-white shadow-sm font-medium text-slate-800 border-r border-slate-200 z-10">
                        <div className="font-semibold">{act.label}</div>
                        <div className="text-[10px] text-slate-400 font-normal truncate max-w-[200px]">
                          {act.description}
                        </div>
                      </td>

                      {filteredRoles.map((role) => {
                        const hasPerm =
                          role.permissions?.includes('*') ||
                          role.permissions?.includes(act.key) ||
                          role.permissions?.includes('admin_access');

                        return (
                          <td key={role._id} className="p-2.5 text-center border-r border-slate-200">
                            {hasPerm ? (
                              <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold gap-1 border border-emerald-200">
                                <Check size={13} className="shrink-0 text-emerald-600" /> Granted
                              </span>
                            ) : (
                              <span className="text-slate-300 font-mono text-sm">–</span>