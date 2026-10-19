/**
 * Maruti Denim Enterprise Gate Pass System — Centralized Permissions Catalog
 * Defines fixed, queryable module:action permissions for RBAC enforcement.
 */

const PERMISSION_CATALOG = [
  {
    module: 'Dashboard',
    moduleKey: 'dashboard',
    actions: [
      { key: 'dashboard:view', legacyKey: 'admin_access', label: 'View Dashboard Analytics', description: 'Access operational dashboard and metrics' }
    ]
  },
  {
    module: 'Gate Pass',
    moduleKey: 'gatepass',
    actions: [
      { key: 'gatepass:view', legacyKey: 'gate_pass_read', label: 'View Gate Passes', description: 'View returnable & non-returnable gate passes' },
      { key: 'gatepass:create', legacyKey: 'gate_pass_create', label: 'Create Gate Pass', description: 'Draft and submit new gate pass requests' },
      { key: 'gatepass:edit', legacyKey: 'gate_pass_update', label: 'Edit Gate Pass', description: 'Modify details of existing gate passes' },
      { key: 'gatepass:delete', legacyKey: 'gate_pass_delete', label: 'Delete / Cancel Gate Pass', description: 'Cancel or soft-delete gate pass records' },
      { key: 'gatepass:approve', legacyKey: 'gate_pass_approve', label: 'Approve / Reject Gate Pass', description: 'Authorize or reject pending gate pass dispatches' },
      { key: 'gatepass:close', legacyKey: 'gate_pass_close', label: 'Force Close Gate Pass', description: 'Close completed or overdue returnable passes' },
      { key: 'gatepass:export', legacyKey: 'reports_export', label: 'Export Gate Passes', description: 'Download PDF / Excel pass records' }
    ]
  },
  {
    module: 'Inward & Returnable Receipts',
    moduleKey: 'inward',
    actions: [
      { key: 'inward:view', legacyKey: 'material_inward_read', label: 'View Inward Receipts', description: 'Inspect incoming material records' },
      { key: 'inward:create', legacyKey: 'material_inward_create', label: 'Record Material Inward', description: 'Process material entry receipts' },
      { key: 'inward:edit', legacyKey: 'material_inward_create', label: 'Edit Inward Receipt', description: 'Modify inward entry quantities and items' },
      { key: 'inward:delete', legacyKey: 'material_inward_delete', label: 'Delete Inward Receipt', description: 'Remove inward entry records' }
    ]
  },
  {
    module: 'Master Data',
    moduleKey: 'masterdata',
    actions: [
      { key: 'masterdata:view', legacyKey: 'master_data_read', label: 'View Item & Vendor Master', description: 'View system item catalogs and vendors' },
      { key: 'masterdata:create', legacyKey: 'master_data_manage', label: 'Create Master Item / Vendor', description: 'Add new item or vendor definitions' },
      { key: 'masterdata:edit', legacyKey: 'master_data_manage', label: 'Edit Master Item / Vendor', description: 'Update existing item or vendor details' },
      { key: 'masterdata:delete', legacyKey: 'master_data_manage', label: 'Delete Master Records', description: 'Remove items or vendors from master registry' }
    ]
  },
  {
    module: 'User Management',
    moduleKey: 'user_management',
    actions: [
      { key: 'user_management:view', legacyKey: 'user_management', label: 'View Employee Accounts', description: 'View company staff directory and status' },
      { key: 'user_management:create', legacyKey: 'user_management', label: 'Register / Add User', description: 'Initiate account creation for employees' },
      { key: 'user_management:edit', legacyKey: 'user_management', label: 'Edit User Profile', description: 'Update department, designation, and contact details' },
      { key: 'user_management:approve', legacyKey: 'user_management', label: 'Approve / Reject Accounts', description: 'Approve or reject pending registration requests' },
      { key: 'user_management:deactivate', legacyKey: 'user_management', label: 'Deactivate Accounts', description: 'Deactivate or restore employee access' },
      { key: 'user_management:assign_role', legacyKey: 'rbac_management', label: 'Assign Roles to Users', description: 'Change employee role assignments' }
    ]
  },
  {
    module: 'Roles & Permissions (RBAC)',
    moduleKey: 'rbac',
    actions: [
      { key: 'rbac:view', legacyKey: 'rbac_management', label: 'View Roles & Matrix', description: 'View enterprise roles and permission matrix' },
      { key: 'rbac:create', legacyKey: 'rbac_management', label: 'Create Custom Roles', description: 'Build new custom company roles' },
      { key: 'rbac:edit', legacyKey: 'rbac_management', label: 'Edit Role Permissions', description: 'Modify permissions for existing custom/system roles' },
      { key: 'rbac:delete', legacyKey: 'rbac_management', label: 'Delete Custom Roles', description: 'Remove custom roles from company database' },
      { key: 'rbac:assign', legacyKey: 'rbac_management', label: 'Bulk Assign Roles', description: 'Assign roles to multiple employees at once' }
    ]
  },
  {
    module: 'MIS Reports & Analytics',
    moduleKey: 'reports',
    actions: [
      { key: 'reports:view', legacyKey: 'reports_view', label: 'View MIS Reports', description: 'Access audit summaries and material reports' },
      { key: 'reports:export', legacyKey: 'reports_export', label: 'Export Reports (Excel/PDF)', description: 'Download raw report exports' }
    ]
  },
  {
    module: 'Notifications & Alerts',
    moduleKey: 'notifications',
    actions: [
      { key: 'notifications:view', legacyKey: 'gate_pass_read', label: 'View Notifications', description: 'Receive and inspect system alert notifications' }
    ]
  },
  {
    module: 'Audit Logs',
    moduleKey: 'audit',
    actions: [
      { key: 'audit:view', legacyKey: 'admin_access', label: 'View Enterprise Audit Logs', description: 'Inspect immutable system security and activity logs' }
    ]
  }
];

// Flat list of all valid canonical permission keys
const ALL_CANONICAL_PERMISSIONS = PERMISSION_CATALOG.flatMap(m => m.actions.map(a => a.key));

// Map legacy permissions to canonical permissions
const LEGACY_TO_CANONICAL = {
  admin_access: ['dashboard:view', 'audit:view'],
  user_management: ['user_management:view', 'user_management:create', 'user_management:edit', 'user_management:approve', 'user_management:deactivate'],
  rbac_management: ['rbac:view', 'rbac:create', 'rbac:edit', 'rbac:delete', 'rbac:assign', 'user_management:assign_role'],
  gate_pass_read: ['gatepass:view', 'notifications:view'],
  gate_pass_create: ['gatepass:create'],
  gate_pass_update: ['gatepass:edit'],
  gate_pass_delete: ['gatepass:delete'],
  gate_pass_approve: ['gatepass:approve'],
  gate_pass_close: ['gatepass:close'],
  material_inward_read: ['inward:view'],
  material_inward_create: ['inward:create', 'inward:edit'],
  material_inward_delete: ['inward:delete'],
  master_data_read: ['masterdata:view'],
  master_data_manage: ['masterdata:create', 'masterdata:edit', 'masterdata:delete'],
  reports_view: ['reports:view'],
  reports_export: ['reports:export', 'gatepass:export']
};

/**
 * Normalizes a list of permissions (handling both canonical module:action and legacy strings)
 */
function normalizePermissions(permList = []) {
  if (!Array.isArray(permList)) return [];
  if (permList.includes('*') || permList.includes('admin_access')) {
    return Array.from(new Set([...ALL_CANONICAL_PERMISSIONS, '*']));
  }
  const result = new Set();
  for (const p of permList) {
    if (ALL_CANONICAL_PERMISSIONS.includes(p)) {
      result.add(p);
    } else if (LEGACY_TO_CANONICAL[p]) {
      LEGACY_TO_CANONICAL[p].forEach(c => result.add(c));
    }
  }
  return Array.from(result);
}

/**
 * Checks if user's granted permissions satisfy required permission key
 */
function hasPermissionCheck(userPermissions = [], requiredPerm) {
  if (!requiredPerm) return true;
  if (!Array.isArray(userPermissions)) return false;
  if (userPermissions.includes('*') || userPermissions.includes('admin_access')) return true;

  const normalizedUserPerms = normalizePermissions(userPermissions);
  if (normalizedUserPerms.includes(requiredPerm)) return true;

  // Check alias / legacy equivalence
  for (const [legacyKey, canonicalKeys] of Object.entries(LEGACY_TO_CANONICAL)) {
    if (userPermissions.includes(legacyKey) && canonicalKeys.includes(requiredPerm)) {
      return true;
    }
  }

  return false;
}

module.exports = {
  PERMISSION_CATALOG,
  ALL_CANONICAL_PERMISSIONS,
  LEGACY_TO_CANONICAL,
  normalizePermissions,
  hasPermissionCheck
};
