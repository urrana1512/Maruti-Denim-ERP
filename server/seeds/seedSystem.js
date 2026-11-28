const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

dotenv.config({ path: path.join(__dirname, '../.env') });

const Role = require('../models/Role');
const User = require('../models/User');
const ItemMaster = require('../models/ItemMaster');
const VendorMaster = require('../models/VendorMaster');
const AuditLog = require('../models/AuditLog');

const ALL_PERMISSIONS = [
  'admin_access',
  'user_management',
  'rbac_management',
  'gate_pass_read',
  'gate_pass_create',
  'gate_pass_update',
  'gate_pass_delete',
  'gate_pass_approve',
  'gate_pass_close',
  'material_inward_read',
  'material_inward_create',
  'material_inward_delete',
  'master_data_read',
  'master_data_manage',
  'reports_view',
  'reports_export'
];

const DEFAULT_ROLES = [
  {
    name: 'Admin',
    code: 'admin',
    description: 'Full enterprise access to all modules, RBAC, user management, and audit logs',
    permissions: ALL_PERMISSIONS,
    isSystemRole: true,
    status: 'ACTIVE'
  },
  {
    name: 'Purchase Manager',
    code: 'purchase_manager',
    description: 'Manages gate passes, vendors, items, and department reports',
    permissions: [
      'gate_pass_read',
      'gate_pass_create',
      'gate_pass_update',
      'gate_pass_approve',
      'master_data_read',
      'master_data_manage',
      'reports_view',
      'reports_export'
    ],
    isSystemRole: true,
    status: 'ACTIVE'
  },
  {
    name: 'Store Manager',
    code: 'store_manager',
    description: 'Full control over gate passes and material inward receipts',
    permissions: [
      'gate_pass_read',
      'gate_pass_create',
      'gate_pass_update',
      'gate_pass_approve',
      'gate_pass_close',
      'material_inward_read',
      'material_inward_create',
      'master_data_read',
      'reports_view',
      'reports_export'
    ],
    isSystemRole: true,
    status: 'ACTIVE'
  },
  {
    name: 'Store Executive',
    code: 'store_executive',
    description: 'Processes material inward receipts and views gate pass status',
    permissions: [
      'gate_pass_read',
      'material_inward_read',
      'material_inward_create',
      'master_data_read',
      'reports_view'
    ],
    isSystemRole: true,
    status: 'ACTIVE'
  },
  {
    name: 'Department Staff',
    code: 'department_staff',
    description: 'Creates and tracks department returnable and non-returnable gate passes',
    permissions: [
      'gate_pass_read',
      'gate_pass_create',
      'master_data_read',
      'reports_view'
    ],
    isSystemRole: true,
    status: 'ACTIVE'
  }
];

const seedSystem = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/maruti_denim';
    console.log(`Connecting to MongoDB at: ${mongoUri}`);
    await mongoose.connect(mongoUri);
