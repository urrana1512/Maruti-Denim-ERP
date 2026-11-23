const mongoose = require('mongoose');

// Import Tenant Models
const User = require('../models/User');
const Role = require('../models/Role');
const GatePass = require('../models/GatePass');
const MaterialInward = require('../models/MaterialInward');
const Otp = require('../models/Otp');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');
const ItemMaster = require('../models/ItemMaster');
const VendorMaster = require('../models/VendorMaster');
const MasterDataAudit = require('../models/MasterDataAudit');
const GatePassAudit = require('../models/GatePassAudit');

// Import Super Admin Schemas
const companySchema = require('../models/superadmin/Company');
const superAdminUserSchema = require('../models/superadmin/SuperAdminUser');
const superAdminAuditLogSchema = require('../models/superadmin/SuperAdminAuditLog');
const superAdminNotificationSchema = require('../models/superadmin/SuperAdminNotification');

// Connection & Model Cache Maps
const tenantConnections = {};
const tenantModelCache = {};
let superAdminConnection = null;
let superAdminModels = null;

// Company DB Mapping Dictionary (Default initial 3 companies)
const DEFAULT_COMPANY_DB_MAP = {
  maruti_nandan: 'maruti_nandan_db',
  shri_ram: 'shri_ram_cot_fab_db',
  balaji_polycot: 'balaji_polycot_db'
};

/**
 * Construct Database URI replacing database name cleanly
 */
function getDatabaseUri(dbName) {
  let uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/maruti_denim';
  const queryIndex = uri.indexOf('?');
  let queryStr = '';
  if (queryIndex !== -1) {
    queryStr = uri.substring(queryIndex);
    uri = uri.substring(0, queryIndex);
  }
  const lastSlash = uri.lastIndexOf('/');
  let base = uri;
  if (lastSlash > uri.indexOf('://') + 2) {
    base = uri.substring(0, lastSlash);
  }
  return `${base}/${dbName}${queryStr}`;
}

/**
 * Get or initialize Super Admin database connection
 */
function getSuperAdminConnection() {
  if (superAdminConnection && superAdminConnection.readyState === 1) {
    return superAdminConnection;
  }
  const uri = getDatabaseUri('gatepass_superadmin_db');
  superAdminConnection = mongoose.createConnection(uri, { serverSelectionTimeoutMS: 5000 });
  
  superAdminConnection.on('error', (err) => {
    console.error(`[ConnectionManager] SuperAdmin DB error: ${err.message}`);
  });
  
  return superAdminConnection;
}

/**
 * Get Super Admin Mongoose models bound to Super Admin connection
 */
function getSuperAdminModels() {
  if (superAdminModels) {
    return superAdminModels;
  }
  const conn = getSuperAdminConnection();
  superAdminModels = {
    Company: conn.models.Company || conn.model('Company', companySchema),