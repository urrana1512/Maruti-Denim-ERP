const { resolveModels } = require('../config/connectionManager');
const { ALL_CANONICAL_PERMISSIONS, LEGACY_TO_CANONICAL, hasPermissionCheck } = require('../config/permissionsCatalog');

// Helper to validate permission keys
function validatePermissionKeys(permissionsList = []) {
  if (!Array.isArray(permissionsList)) return { valid: false, invalidKeys: [] };
  const validSet = new Set([...ALL_CANONICAL_PERMISSIONS, 'admin_access', '*']);
  Object.keys(LEGACY_TO_CANONICAL).forEach(k => validSet.add(k));

  const invalidKeys = permissionsList.filter(p => !validSet.has(p));
  return {
    valid: invalidKeys.length === 0,
    invalidKeys
  };
}

// @desc    Get all roles with assigned user counts
// @route   GET /api/roles
// @access  Private
exports.getRoles = async (req, res) => {
  try {
    const { Role, User } = resolveModels(req);
    const roles = await Role.find({}).sort({ isSystemRole: -1, name: 1 });
    const users = await User.find({}).select('role roleName appliedRole');

    const DEFAULT_SYSTEM_ROLES = [
      {
        _id: 'r_admin',
        id: 'r_admin',
        code: 'admin',
        name: 'Company Admin',
        description: 'Full enterprise access & administration ceiling across all operational modules',
        permissions: ['*'],
        status: 'ACTIVE',
        isSystemRole: true
      },
      {
        _id: 'r_purchase',
        id: 'r_purchase',
        code: 'purchase_manager',
        name: 'Purchase Manager',
        description: 'Manages vendor & item master, creates, edits & approves gate passes, and views purchase reports',
        permissions: ['dashboard:view', 'gatepass:view', 'gatepass:create', 'gatepass:edit', 'gatepass:delete', 'gatepass:approve', 'gatepass:export', 'inward:view', 'masterdata:view', 'masterdata:create', 'masterdata:edit', 'masterdata:delete', 'reports:view', 'reports:export', 'notifications:view'],
        status: 'ACTIVE',
        isSystemRole: true
      },
      {
        _id: 'r_store',
        id: 'r_store',
        code: 'store_manager',
        name: 'Store Manager',
        description: 'Full control over store inventory, material inward receipts, gate pass verification & returnable pass closing',
        permissions: ['dashboard:view', 'gatepass:view', 'gatepass:create', 'gatepass:edit', 'gatepass:approve', 'gatepass:close', 'gatepass:export', 'inward:view', 'inward:create', 'inward:edit', 'inward:delete', 'masterdata:view', 'masterdata:create', 'masterdata:edit', 'reports:view', 'reports:export', 'notifications:view'],
        status: 'ACTIVE',
        isSystemRole: true
      },
      {
        _id: 'r_store_exec',
        id: 'r_store_exec',
        code: 'store_executive',
        name: 'Store Executive',
        description: 'Processes day-to-day material inward receipts, GRN entries & tracks pending pass statuses',
        permissions: ['dashboard:view', 'gatepass:view', 'inward:view', 'inward:create', 'inward:edit', 'masterdata:view', 'reports:view', 'notifications:view'],
        status: 'ACTIVE',
        isSystemRole: true
      },
      {
        _id: 'r_security',
        id: 'r_security',
        code: 'security_operator',
        name: 'Security / Gate Operator',
        description: 'Main gate entry/exit verification, driver & vehicle checks, pass validation & gate entry logs',
        permissions: ['dashboard:view', 'gatepass:view', 'gatepass:close', 'inward:view', 'inward:create', 'reports:view', 'notifications:view'],
        status: 'ACTIVE',
        isSystemRole: true
      },
      {
        _id: 'r_staff',
        id: 'r_staff',
        code: 'department_staff',
        name: 'Department Staff',
        description: 'Creates and tracks returnable & non-returnable gate pass requests for department materials',
        permissions: ['dashboard:view', 'gatepass:view', 'gatepass:create', 'gatepass:edit', 'masterdata:view', 'reports:view', 'notifications:view'],
        status: 'ACTIVE',
        isSystemRole: true
      },
      {
        _id: 'r_qc',
        id: 'r_qc',
        code: 'qc_manager',
        name: 'Quality Control Manager',
        description: 'Inspects incoming raw material, verifies material inward receipts & generates quality audit reports',
        permissions: ['dashboard:view', 'gatepass:view', 'inward:view', 'inward:edit', 'masterdata:view', 'reports:view', 'reports:export', 'notifications:view'],
        status: 'ACTIVE',
        isSystemRole: true
      },
      {
        _id: 'r_auditor',
        id: 'r_auditor',
        code: 'auditor',
        name: 'Auditor / Management Inspector',
        description: 'Read-only oversight across gate passes, inward entries, audit logs & MIS export reports',
        permissions: ['dashboard:view', 'gatepass:view', 'gatepass:export', 'inward:view', 'masterdata:view', 'user_management:view', 'rbac:view', 'reports:view', 'reports:export', 'audit:view', 'notifications:view'],
        status: 'ACTIVE',
        isSystemRole: true
      }
    ];

    const rolesList = roles.map(r => {
      const roleObj = r.toObject ? r.toObject() : r;
      const count = users.filter(u => {
        if (u.role && u.role.toString() === r._id.toString()) return true;
        if (u.roleName && (u.roleName.toLowerCase() === r.name.toLowerCase() || u.roleName.toLowerCase() === r.code.toLowerCase())) return true;
        if (u.appliedRole && u.appliedRole.toLowerCase() === r.code.toLowerCase()) return true;
        return false;
      }).length;
      return { ...roleObj, userCount: count };
    });

    for (const sysRole of DEFAULT_SYSTEM_ROLES) {
      const foundIndex = rolesList.findIndex(r => r._id === sysRole._id || r.code === sysRole.code);
      const count = users.filter(u => {
        if (u.role && u.role.toString() === sysRole._id) return true;
        if (u.roleName && (u.roleName.toLowerCase() === sysRole.name.toLowerCase() || u.roleName.toLowerCase() === sysRole.code.toLowerCase())) return true;
        if (u.appliedRole && u.appliedRole.toLowerCase() === sysRole.code.toLowerCase()) return true;
        return false;
      }).length;

      if (foundIndex === -1) {
        rolesList.push({ ...sysRole, userCount: count });
      } else {
        rolesList[foundIndex] = { ...sysRole, ...rolesList[foundIndex], userCount: Math.max(rolesList[foundIndex].userCount || 0, count) };
      }
    }

    res.status(200).json({ success: true, roles: rolesList });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching roles.', error: error.message });
  }
};

// @desc    Create new custom role
// @route   POST /api/roles
// @access  Private (Admin / RBAC Write)
exports.createRole = async (req, res) => {
  try {
    const { Role, AuditLog } = resolveModels(req);
    const { name, description, permissions } = req.body;

    if (!name || !permissions || !Array.isArray(permissions) || permissions.length === 0) {
      return res.status(400).json({ success: false, message: 'Role name and at least one permission selection are required.' });
    }

    const cleanName = String(name).trim();
    const code = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '_');

    // Super Admin Guard
    if (code.includes('super_admin') || cleanName.toLowerCase().includes('super admin')) {
      return res.status(403).json({ success: false, message: 'Super Admin role is a platform-level account and cannot be created here.' });
    }

    // Permission catalog key validation
    const keyValidation = validatePermissionKeys(permissions);
    if (!keyValidation.valid) {
      return res.status(400).json({
        success: false,
        message: `Invalid permission keys provided: ${keyValidation.invalidKeys.join(', ')}`
      });
    }

    // Privilege escalation check
    const callerRoleCode = req.user?.role?.code || req.user?.roleCode;
    const callerRoleName = req.user?.roleName || req.user?.role?.name;
    const isCallerAdmin = callerRoleCode === 'admin' || callerRoleName === 'Admin';

    if (!isCallerAdmin) {
      const callerPerms = req.user?.permissions || req.user?.role?.permissions || [];
      const isEscalating = permissions.some(p => !hasPermissionCheck(callerPerms, p));

      if (isEscalating) {
        try {
          await AuditLog.create({
            companyCode: req.companyCode || req.user?.companyCode || 'maruti_nandan',
            userId: req.user._id,
            userName: req.user.name,
            userEmail: req.user.email,
            userRole: req.user.roleName,
            action: 'PRIVILEGE_ESCALATION_BLOCKED',
            module: 'RBAC',
            targetId: 'SECURITY_ALERT',
            details: { attemptedRoleName: cleanName, attemptedPermissions: permissions }
          });
        } catch (e) {}

        return res.status(403).json({
          success: false,
          message: 'Privilege escalation guard: You cannot grant permissions exceeding your own access level.'
        });
      }
    }

    const existingRole = await Role.findOne({ $or: [{ name: cleanName }, { code }] });
    if (existingRole) {
      return res.status(400).json({ success: false, message: 'A role with this name already exists.' });
    }

    const role = await Role.create({
      name: cleanName,
      code,
      description: description || '',
      permissions,
      isSystemRole: false,
      status: 'ACTIVE'
    });

    try {
      await AuditLog.create({
        companyCode: req.companyCode || req.user?.companyCode || 'maruti_nandan',
        userId: req.user._id,
        userName: req.user.name,
        userEmail: req.user.email,
        userRole: req.user.roleName,
        action: 'ROLE_CREATED',
        module: 'RBAC',
        targetId: role._id.toString(),
        details: { roleName: role.name, permissionsCount: permissions.length, permissions }
      });
    } catch (auditErr) {}

    res.status(201).json({ success: true, message: `Role '${role.name}' created successfully.`, role });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error creating role.', error: error.message });
  }
};

// @desc    Update role permissions
// @route   PUT /api/roles/:id
// @access  Private (Admin / RBAC Write)
exports.updateRole = async (req, res) => {
  try {
    const { Role, AuditLog } = resolveModels(req);
    const { id } = req.params;
    const { name, description, permissions } = req.body;

    const role = await Role.findById(id);
    if (!role) {
      return res.status(404).json({ success: false, message: 'Role not found.' });
    }

    if (permissions && (!Array.isArray(permissions) || permissions.length === 0)) {
      return res.status(400).json({ success: false, message: 'An active role must have at least one permission selected.' });
    }

    // Permission catalog key validation
    if (permissions) {
      const keyValidation = validatePermissionKeys(permissions);
      if (!keyValidation.valid) {
        return res.status(400).json({
          success: false,
          message: `Invalid permission keys provided: ${keyValidation.invalidKeys.join(', ')}`
        });
      }
    }

    const callerRoleCode = req.user?.role?.code || req.user?.roleCode;
    const callerRoleName = req.user?.roleName || req.user?.role?.name;
    const isCallerAdmin = callerRoleCode === 'admin' || callerRoleName === 'Admin';

    // Self-escalation check: user editing their own role
    const callerRoleId = req.user?.role?._id?.toString() || req.user?.role?.toString();
    if (callerRoleId === id && !isCallerAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Self-escalation guard: You cannot modify your own currently active role.'
      });
    }

    // Privilege escalation check
    if (!isCallerAdmin && permissions) {
      const callerPerms = req.user?.permissions || req.user?.role?.permissions || [];
      const isEscalating = permissions.some(p => !hasPermissionCheck(callerPerms, p));

      if (isEscalating) {
        try {
          await AuditLog.create({
            companyCode: req.companyCode || req.user?.companyCode || 'maruti_nandan',
            userId: req.user._id,
            userName: req.user.name,
            userEmail: req.user.email,
            userRole: req.user.roleName,
            action: 'PRIVILEGE_ESCALATION_BLOCKED',
            module: 'RBAC',
            targetId: role._id.toString(),
            details: { roleName: role.name, attemptedPermissions: permissions }
          });
        } catch (e) {}

        return res.status(403).json({
          success: false,
          message: 'Privilege escalation guard: You cannot grant permissions exceeding your own access level.'
        });
      }
    }

    // System role protection
    if (role.isSystemRole && role.code === 'admin' && permissions) {
      if (!permissions.includes('admin_access') && !permissions.includes('*')) {
        permissions.push('admin_access');
      }
    }

    if (name && !role.isSystemRole) role.name = String(name).trim();
    if (description !== undefined) role.description = String(description).trim();
    if (permissions) role.permissions = permissions;

    await role.save();

    try {
      await AuditLog.create({
        companyCode: req.companyCode || req.user?.companyCode || 'maruti_nandan',
        userId: req.user._id,
        userName: req.user.name,
        userEmail: req.user.email,
        userRole: req.user.roleName,
        action: 'ROLE_UPDATED',
        module: 'RBAC',
        targetId: role._id.toString(),
        details: { roleName: role.name, permissionsCount: role.permissions.length, permissions: role.permissions }
      });
    } catch (auditErr) {}

    res.status(200).json({ success: true, message: `Role '${role.name}' updated successfully.`, role });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error updating role.', error: error.message });
  }
};

// @desc    Delete custom role (with assignee check & guided reassignment)
// @route   DELETE /api/roles/:id
// @access  Private (Admin / RBAC Write)
exports.deleteRole = async (req, res) => {
  try {
    const { Role, User, AuditLog } = resolveModels(req);
    const { id } = req.params;
    const { reassignToRoleId } = req.body || req.query || {};

    const role = await Role.findById(id);
    if (!role) {
      return res.status(404).json({ success: false, message: 'Role not found.' });
    }

    if (role.isSystemRole) {
      return res.status(400).json({ success: false, message: 'System roles are protected and cannot be deleted.' });
    }

    // Check for users assigned to this role
    const assignedUsers = await User.find({
      $or: [
        { role: id },
        { roleName: role.name }
      ]
    }).select('name email department designation');

    if (assignedUsers.length > 0 && !reassignToRoleId) {
      return res.status(400).json({
        success: false,
        requiresReassignment: true,
        userCount: assignedUsers.length,
        assignedUsers: assignedUsers.map(u => ({ id: u._id, name: u.name, email: u.email })),
        message: `Role '${role.name}' is currently assigned to ${assignedUsers.length} employee(s). Please reassign them before deleting.`
      });
    }

    // Perform guided reassignment if target role supplied
    if (assignedUsers.length > 0 && reassignToRoleId) {
      const targetRole = await Role.findById(reassignToRoleId);
      if (!targetRole) {
        return res.status(400).json({ success: false, message: 'Reassignment target role not found.' });
      }

      await User.updateMany(
        { $or: [{ role: id }, { roleName: role.name }] },
        { role: targetRole._id, roleName: targetRole.name }
      );
    }

    await Role.findByIdAndDelete(id);

    try {
      await AuditLog.create({
        companyCode: req.companyCode || req.user?.companyCode || 'maruti_nandan',
        userId: req.user._id,
        userName: req.user.name,
        userEmail: req.user.email,
        userRole: req.user.roleName,
        action: 'ROLE_DELETED',
        module: 'RBAC',
        targetId: id,
        details: { roleName: role.name, reassignedUserCount: assignedUsers.length, targetRoleId: reassignToRoleId }
      });
    } catch (auditErr) {}

    res.status(200).json({
      success: true,
      message: `Role '${role.name}' deleted successfully${assignedUsers.length > 0 ? ` (${assignedUsers.length} users reassigned)` : ''}.`
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error deleting role.', error: error.message });
  }
};

// @desc    Bulk assign role to employees
// @route   POST /api/roles/:id/assign
// @access  Private (Admin / RBAC Write)
exports.assignRole = async (req, res) => {
  try {
    const { Role, User, AuditLog } = resolveModels(req);
    const { id } = req.params;
    const { userIds } = req.body;

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Please select at least one employee to assign.' });
    }

    const targetRole = await Role.findById(id);
    if (!targetRole) {
      return res.status(404).json({ success: false, message: 'Target role not found.' });
    }

    // Zero-Admin Protection check: ensure we don't demote the last Company Admin
    const adminRole = await Role.findOne({ code: 'admin' });
    const currentAdmins = await User.find({
      status: 'APPROVED',
      $or: [
        { role: adminRole?._id },
        { roleName: 'Admin' },
        { roleName: 'Company Admin' }
      ]
    });

    if (currentAdmins.length === 1 && targetRole.code !== 'admin') {
      const lastAdminId = currentAdmins[0]._id.toString();
      if (userIds.includes(lastAdminId)) {
        return res.status(400).json({
          success: false,
          message: 'Zero-Admin Guard: Cannot reassign the last remaining Company Admin account. Promote another Admin first.'
        });
      }
    }

    await User.updateMany(
      { _id: { $in: userIds } },
      { role: targetRole._id, roleName: targetRole.name }
    );

    try {
      await AuditLog.create({
        companyCode: req.companyCode || req.user?.companyCode || 'maruti_nandan',
        userId: req.user._id,
        userName: req.user.name,
        userEmail: req.user.email,
        userRole: req.user.roleName,
        action: 'ROLE_ASSIGNED_BULK',
        module: 'RBAC',
        targetId: targetRole._id.toString(),
        details: { roleName: targetRole.name, assignedUserCount: userIds.length, userIds }
      });
    } catch (auditErr) {}

    res.status(200).json({
      success: true,
      message: `Role '${targetRole.name}' assigned to ${userIds.length} employee(s) successfully.`
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error assigning role.', error: error.message });
  }
};
