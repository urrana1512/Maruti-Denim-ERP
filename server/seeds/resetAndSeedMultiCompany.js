const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

dotenv.config({ path: path.join(__dirname, '../.env') });

const {
  getSuperAdminConnection,
  getSuperAdminModels,
  getTenantConnection,
  getTenantModels
} = require('../config/connectionManager');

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

const COMPANIES_SEED = [
  {
    code: 'maruti_nandan',
    name: 'MARUTI NANDAN DENIM PVT LTD',
    address: 'Ahmedabad, Gujarat',
    gstNo: '24AAACM1234F1Z1',
    dbName: 'maruti_nandan_db',
    adminEmail: 'admin@marutidenim.com',
    adminName: 'Maruti Nandan Admin',
    adminPassword: process.env.MARUTI_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || 'CHANGE_ME_ADMIN',
    logoUrl: '/Maruti%20denim%20logo.png'
  },
  {
    code: 'shri_ram',
    name: 'SHRI RAM COT FAB',
    address: '84, Devraj Industrial Park, Piplaj Pirana Road, Ahmedabad - 382405.',
    gstNo: '24ACTFS8487N1ZV',
    dbName: 'shri_ram_cot_fab_db',
    adminEmail: 'admin@shriramcotfab.com',
    adminName: 'Shri Ram Admin',
    adminPassword: process.env.MARUTI_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || 'CHANGE_ME_ADMIN',
    logoUrl: '/Shri%20Ram%20logo.png'
  },
  {
    code: 'balaji_polycot',
    name: 'BALAJI POLYCOT PVT. LTD.',
    address: '82, Devraj Industrial Park, Piplaj Pirana Road, Ahmedabad - 382405.',
    gstNo: '24AAECB8723G1ZT',
    dbName: 'balaji_polycot_db',
    adminEmail: 'admin@balajipolycot.com',
    adminName: 'Balaji Polycot Admin',
    adminPassword: process.env.MARUTI_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || 'CHANGE_ME_ADMIN',
    logoUrl: '/balaji%20polycot%20logo.png'
  }
];

async function resetAndSeedMultiCompanySystem() {
  try {
    console.log('=================================================================');
    console.log('🚀 MULTI-COMPANY SYSTEM DATABASE RESET & SEEDING PROCESS');
    console.log('=================================================================\n');

    // 1. Provision Super Admin Database
    console.log('--- 1. Provisioning Super Admin Database (gatepass_superadmin_db) ---');
    const { Company, SuperAdminUser, SuperAdminAuditLog } = getSuperAdminModels();
    
    // Seed Super Admin Account
    const superAdminEmail = process.env.SUPER_ADMIN_EMAIL || 'superadmin@marutidenim.com';
    const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD || 'CHANGE_ME_SUPER_ADMIN';

    let superAdmin = await SuperAdminUser.findOne({ email: superAdminEmail });
    if (!superAdmin) {
      superAdmin = await SuperAdminUser.create({
        name: 'Platform Super Administrator',
        email: superAdminEmail,
        password: superAdminPassword,
        role: 'SUPER_ADMIN'
      });
      console.log(`✓ Super Admin account created: ${superAdminEmail}`);
    } else {
      console.log(`✓ Super Admin account verified: ${superAdminEmail}`);
    }

    // Seed/Reset Company Catalog Records
    for (const cSeed of COMPANIES_SEED) {
      let company = await Company.findOne({ code: cSeed.code });