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