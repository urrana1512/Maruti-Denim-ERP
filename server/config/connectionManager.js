
const { DEFAULT_COMPANY_DB_MAP } = require('./connectionManager_old');
const FirebaseMongooseMock = require('./firebaseMock');
const bcrypt = require('bcryptjs');

const authMethods = {
  matchPassword: async function(enteredPassword) {
    if (!this.password) return false;
    return await bcrypt.compare(enteredPassword, this.password);
  }
};

function getTenantModels(companyCode, customDbName = null) {
  const code = (companyCode || 'maruti_nandan').toLowerCase().trim();
  const prefix = `companies/${code}`;
  
  return {
    User: new FirebaseMongooseMock(`${prefix}/users`, authMethods),
    Role: new FirebaseMongooseMock(`${prefix}/roles`),
    GatePass: new FirebaseMongooseMock(`${prefix}/gate_passes`),
    MaterialInward: new FirebaseMongooseMock(`${prefix}/material_inward`),
    Otp: new FirebaseMongooseMock(`${prefix}/otps`),
    AuditLog: new FirebaseMongooseMock(`${prefix}/audit_logs`),
    Notification: new FirebaseMongooseMock(`${prefix}/notifications`),
    ItemMaster: new FirebaseMongooseMock(`${prefix}/item_master`),
    VendorMaster: new FirebaseMongooseMock(`${prefix}/vendor_master`),
    MasterDataAudit: new FirebaseMongooseMock(`${prefix}/master_data_audit`),
    GatePassAudit: new FirebaseMongooseMock(`${prefix}/gate_pass_audit`)
  };
}

function getSuperAdminModels() {
  return {
    Company: new FirebaseMongooseMock('superadmin_companies'),
    SuperAdminUser: new FirebaseMongooseMock('superadmin_users', authMethods),
    SuperAdminAuditLog: new FirebaseMongooseMock('superadmin_audit_logs'),
    SuperAdminNotification: new FirebaseMongooseMock('superadmin_notifications')
  };
}

function resolveModels(req) {
  const rawCode = req?.companyCode || req?.user?.companyCode || req?.body?.companyCode || req?.headers?.['x-company-code'] || 'maruti_nandan';
  const companyCode = String(rawCode).toLowerCase().trim();
  return getTenantModels(companyCode);
}

module.exports = {
  getSuperAdminModels,
  getTenantModels,
  resolveModels,
  DEFAULT_COMPANY_DB_MAP: { maruti_nandan: 'maruti_nandan_db' }
};
