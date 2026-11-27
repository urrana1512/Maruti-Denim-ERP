const jwt = require('jsonwebtoken');
const ExcelJS = require('exceljs');
const { format } = require('date-fns');
const { getSuperAdminModels, getTenantModels } = require('../config/connectionManager');
const { JWT_SECRET } = require('../middleware/authMiddleware');

/**
 * Mask Email for List View PII Minimization (e.g. a***n@domain.com)
 */
const maskEmail = (emailStr) => {
  if (!emailStr || !emailStr.includes('@')) return 'u****@domain.com';
  const [local, domain] = emailStr.split('@');
  const maskedLocal = local.length > 2 ? `${local[0]}****${local[local.length - 1]}` : `${local[0]}****`;
  return `${maskedLocal}@${domain}`;
};

/**
 * Mask Phone for List View PII Minimization (e.g. 98****3210)
 */
const maskPhone = (phoneStr) => {
  if (!phoneStr || phoneStr.length < 6) return '******';
  const str = String(phoneStr).trim();
  return `${str.slice(0, 2)}****${str.slice(-4)}`;
};

// =========================================================================
// 1. SUPER ADMIN AUTHENTICATION & PROFILE
// =========================================================================

/**
 * @desc Super Admin Login
 * @route POST /api/superadmin/login
 */
exports.superAdminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Super Admin email and password are required.' });
    }

    const { SuperAdminUser, SuperAdminAuditLog } = getSuperAdminModels();
    const cleanEmail = String(email).toLowerCase().trim();

    const user = await SuperAdminUser.findOne({ email: cleanEmail }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid Super Admin credentials.' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid Super Admin credentials.' });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = jwt.sign(
      { id: user._id, role: 'SUPER_ADMIN', tokenVersion: user.tokenVersion || 0 },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    try {
      await SuperAdminAuditLog.create({
        userId: user._id.toString(),
        userName: user.name,
        userEmail: user.email,
        action: 'SUPER_ADMIN_LOGIN',
        module: 'PLATFORM',
        ipAddress: req.ip || req.connection?.remoteAddress
      });
    } catch (auditErr) {
      console.warn('SuperAdmin AuditLog error:', auditErr.message);
    }

    res.status(200).json({
      success: true,
      message: 'Super Admin authenticated successfully',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: 'SUPER_ADMIN'
      }
    });
  } catch (error) {
    console.error('Super Admin login error:', error);
    res.status(500).json({ success: false, message: 'Server error during Super Admin login.', error: error.message });
  }
};

/**
 * @desc Get Super Admin Profile
 * @route GET /api/superadmin/me
 */
exports.getSuperAdminMe = async (req, res) => {
  try {
    const { SuperAdminUser } = getSuperAdminModels();
    const user = await SuperAdminUser.findById(req.superAdmin._id);
    res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: 'SUPER_ADMIN',
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error loading Super Admin profile.' });
  }
};

/**
 * @desc Change Super Admin Password
 * @route POST /api/superadmin/profile/change-password
 */
exports.changeSuperAdminPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ success: false, message: 'All password fields are required.' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'New password and confirm password do not match.' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'New password must be at least 8 characters long.' });
    }

    const { SuperAdminUser, SuperAdminAuditLog } = getSuperAdminModels();
    const user = await SuperAdminUser.findById(req.superAdmin._id).select('+password');

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    await SuperAdminAuditLog.create({
      userId: user._id.toString(),
      userName: user.name,
      userEmail: user.email,
      action: 'SUPER_ADMIN_PASSWORD_CHANGED',
      module: 'SECURITY',
      ipAddress: req.ip || req.connection?.remoteAddress
    });

    res.status(200).json({ success: true, message: 'Super Admin password updated successfully!' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update password.', error: error.message });
  }
};

/**
 * @desc Get Active Super Admin Sessions
 * @route GET /api/superadmin/sessions
 */
exports.getSuperAdminSessions = async (req, res) => {
  try {
    const user = req.superAdmin;
    res.status(200).json({
      success: true,
      sessions: [
        {
          id: 'current-session',
          device: req.headers['user-agent'] || 'Web Browser',
          ipAddress: req.ip || req.connection?.remoteAddress || '127.0.0.1',
          lastActive: new Date(),
          isCurrent: true
        }
      ]
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error loading session data.' });
  }
};

// =========================================================================
// 2. DASHBOARD TELEMETRY & FAN-OUT AGGREGATION
// =========================================================================

/**
 * @desc Get Platform Aggregated Dashboard Stats with Company Filter, Date Filter & Resilience
 * @route GET /api/superadmin/dashboard-stats
 */
exports.getSuperAdminDashboardStats = async (req, res) => {
  try {
    const { companyCode = 'ALL', timeframe = '30d', startDate, endDate } = req.query;
    const { Company, SuperAdminAuditLog } = getSuperAdminModels();

    // 1. Resolve Company Scope Filter
    let companyQuery = {};
    if (companyCode && companyCode.toUpperCase() !== 'ALL') {
      companyQuery.code = companyCode.toLowerCase().trim();
    }
    const companies = await Company.find(companyQuery).sort({ createdAt: 1 });

    // 2. Resolve Date Range Filter
    let start = new Date();
    let end = new Date();
    end.setHours(23, 59, 59, 999);

    if (timeframe === 'today') {
      start.setHours(0, 0, 0, 0);
    } else if (timeframe === '7d') {
      start.setDate(start.getDate() - 6);
      start.setHours(0, 0, 0, 0);
    } else if (timeframe === '30d') {
      start.setDate(start.getDate() - 29);
      start.setHours(0, 0, 0, 0);
    } else if (timeframe === 'this_month') {
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
    } else if (timeframe === 'prev_month') {
      start = new Date(start.getFullYear(), start.getMonth() - 1, 1, 0, 0, 0);
      end = new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59);
    } else if (timeframe === 'custom' && startDate && endDate) {
      start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
    } else {
      // Default to past 30 days for trend analysis
      start.setDate(start.getDate() - 29);
      start.setHours(0, 0, 0, 0);
    }

    const dateFilter = { createdAt: { $gte: start, $lte: end } };

    // 3. Consolidated Metric Aggregators
    let totalUsers = 0;
    let totalGatePassesInPeriod = 0;
    let activeGatePasses = 0;
    let partiallyReturned = 0;
    let closedGatePasses = 0;
    let totalInwardEntries = 0;
    let pendingReturnableCount = 0;
    let overdueReturnableCount = 0;

    let recentGatePasses = [];
    let recentInwardEntries = [];
    let recentActivities = [];
    let pendingReturnableRecords = [];
    let alerts = [];

    // Daily breakdown bucket map (YYYY-MM-DD)
    const dailyMap = {};
    const currDate = new Date(start);
    while (currDate <= end) {
      const dateKey = currDate.toISOString().split('T')[0];
      dailyMap[dateKey] = { date: dateKey, total: 0, maruti: 0, shriRam: 0, balaji: 0 };
      currDate.setDate(currDate.getDate() + 1);
    }

    // 4. Fetch telemetry from each tenant database in parallel with error resilience
    const companyStats = await Promise.all(
      companies.map(async (company) => {
        try {
          const tenantModels = getTenantModels(company.code, company.dbName);

          const [
            uCount,
            gpInPeriod,
            gpActive,
            gpPartial,
            gpClosed,
            miInPeriod,
            gpPendingReturn,
            gpOverdue,
            recentGPs,
            recentInwards,
            recentLogs,
            pendingReturnList,
            passesForTrends
          ] = await Promise.all([
            tenantModels.User.countDocuments(),
            tenantModels.GatePass.countDocuments(dateFilter),
            tenantModels.GatePass.countDocuments({ status: 'active', returnStatus: { $ne: 'FULLY_RETURNED' } }),
            tenantModels.GatePass.countDocuments({ returnStatus: 'PARTIALLY_RETURNED' }),
            tenantModels.GatePass.countDocuments({ $or: [{ status: 'closed' }, { returnStatus: 'FULLY_RETURNED' }] }),
            tenantModels.MaterialInward.countDocuments(dateFilter),
            tenantModels.GatePass.countDocuments({ passType: 'RETURNABLE', returnStatus: { $in: ['PENDING', 'PARTIALLY_RETURNED'] } }),
            tenantModels.GatePass.countDocuments({
              passType: 'RETURNABLE',
              returnStatus: { $in: ['PENDING', 'PARTIALLY_RETURNED'] },
              expectedReturnDate: { $lt: new Date() }
            }),
            tenantModels.GatePass.find(dateFilter)
              .sort({ createdAt: -1 })
              .limit(10)
              .select('gatePassNumber companyName passType returnStatus status createdAt createdBy vehicleNumber partyName items')
              .lean(),
            tenantModels.MaterialInward.find(dateFilter)
              .sort({ createdAt: -1 })
              .limit(10)
              .select('inwardNumber gatePassNumber companyName supplierName challanNo entryDate status totalQuantityReceived createdBy')
              .lean(),
            tenantModels.AuditLog.find({})
              .sort({ createdAt: -1 })
              .limit(10)
              .lean(),
            tenantModels.GatePass.find({ passType: 'RETURNABLE', returnStatus: { $in: ['PENDING', 'PARTIALLY_RETURNED'] } })
              .sort({ createdAt: -1 })
              .limit(5)
              .select('gatePassNumber companyName returnStatus expectedReturnDate createdAt createdBy items')
              .lean(),
            tenantModels.GatePass.find(dateFilter).select('createdAt').lean()
          ]);

          totalUsers += uCount;
          totalGatePassesInPeriod += gpInPeriod;
          activeGatePasses += gpActive;
          partiallyReturned += gpPartial;
          closedGatePasses += gpClosed;
          totalInwardEntries += miInPeriod;
          pendingReturnableCount += gpPendingReturn;
          overdueReturnableCount += gpOverdue;

          // Populate daily trend map
          passesForTrends.forEach((gp) => {
            const dateKey = new Date(gp.createdAt).toISOString().split('T')[0];
            if (dailyMap[dateKey]) {
              dailyMap[dateKey].total += 1;
              if (company.code === 'maruti_nandan') dailyMap[dateKey].maruti += 1;
              else if (company.code === 'shri_ram') dailyMap[dateKey].shriRam += 1;
              else if (company.code === 'balaji_polycot') dailyMap[dateKey].balaji += 1;
            }
          });

          // Collect Recent Gate Passes
          if (recentGPs && recentGPs.length > 0) {
            recentGPs.forEach((gp) => {
              recentGatePasses.push({
                ...gp,
                tenantCode: company.code,
                tenantName: company.name
              });
            });
          }

          // Collect Recent Inward Entries
          if (recentInwards && recentInwards.length > 0) {
            recentInwards.forEach((mi) => {
              recentInwardEntries.push({
                ...mi,
                tenantCode: company.code,
                tenantName: company.name
              });
            });
          }

          // Collect Recent Audit Logs
          if (recentLogs && recentLogs.length > 0) {
            recentLogs.forEach((log) => {
              recentActivities.push({
                ...log,
                tenantCode: company.code,
                tenantName: company.name
              });
            });
          }

          // Collect Pending Returnable Records
          if (pendingReturnList && pendingReturnList.length > 0) {
            pendingReturnList.forEach((pr) => {
              pendingReturnableRecords.push({
                ...pr,
                tenantCode: company.code,
                tenantName: company.name
              });
            });
          }

          // Overdue Returnables Alert
          if (gpOverdue > 0) {
            alerts.push({
              id: `alert-overdue-${company.code}`,
              type: 'OVERDUE_RETURNABLES',
              severity: 'warning',
              title: `Overdue Returnables: ${company.name}`,
              message: `${company.name} has ${gpOverdue} returnable gate pass(es) past expected return date.`,
              companyCode: company.code,
              timestamp: new Date()
            });
          }

          // Inactive Status Alert
          if (company.status === 'INACTIVE') {
            alerts.push({
              id: `alert-inactive-${company.code}`,
              type: 'COMPANY_INACTIVE',
              severity: 'warning',
              title: `Company Inactive: ${company.name}`,
              message: `Company '${company.name}' is currently deactivated by Super Admin.`,
              companyCode: company.code,
              timestamp: company.updatedAt || company.createdAt
            });
          }

          const lastActivityTime = recentGPs[0]?.createdAt || recentLogs[0]?.createdAt || company.updatedAt;

          return {
            _id: company._id,
            name: company.name,
            code: company.code,
            address: company.address,
            gstNo: company.gstNo,
            status: company.status,
            adminEmail: company.adminEmail,
            usersCount: uCount,
            gatePassesInPeriod: gpInPeriod,
            activeGatePasses: gpActive,
            partiallyReturned: gpPartial,
            closedGatePasses: gpClosed,
            inwardInPeriod: miInPeriod,
            pendingReturnable: gpPendingReturn,
            overdueReturnables: gpOverdue,
            lastActivityAt: lastActivityTime,
            isAvailable: true,
            dbConnected: true
          };
        } catch (err) {
          console.warn(`[SuperAdmin Stats Warning] Database connection/query failed for tenant ${company.code}: ${err.message}`);

          alerts.push({
            id: `alert-db-error-${company.code}`,
            type: 'DATABASE_CONNECTIVITY',
            severity: 'danger',
            title: `Database Connection Issue: ${company.name}`,
            message: `Unable to connect to tenant database '${company.dbName}'.`,
            companyCode: company.code,
            timestamp: new Date()
          });

          return {
            _id: company._id,
            name: company.name,
            code: company.code,
            address: company.address,
            gstNo: company.gstNo,
            status: company.status,
            adminEmail: company.adminEmail,
            usersCount: 0,
            gatePassesInPeriod: 0,
            activeGatePasses: 0,
            partiallyReturned: 0,
            closedGatePasses: 0,
            inwardInPeriod: 0,
            pendingReturnable: 0,
            overdueReturnables: 0,
            lastActivityAt: null,
            isAvailable: false,
            dbConnected: false,
            errorNotice: `Data for ${company.name} is currently unavailable.`
          };
        }
      })
    );

    // 5. Total registered companies count across platform
    const allCompaniesList = await Company.find({}).select('code name status');
    const totalCompaniesCount = allCompaniesList.length;

    // Sort recent combined lists
    recentGatePasses.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    recentGatePasses = recentGatePasses.slice(0, 10);

    recentInwardEntries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    recentInwardEntries = recentInwardEntries.slice(0, 10);

    recentActivities.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    recentActivities = recentActivities.slice(0, 12);

    pendingReturnableRecords.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    pendingReturnableRecords = pendingReturnableRecords.slice(0, 10);

    // 6. Trend Chart Data Array
    const trendSeries = Object.values(dailyMap);

    // 7. Status Breakdown Distribution for Donut Chart
    const statusDistribution = [
      { label: 'Active / Open', count: activeGatePasses, color: '#3B82F6' },
      { label: 'Partially Returned', count: partiallyReturned, color: '#F59E0B' },
      { label: 'Closed / Completed', count: closedGatePasses, color: '#10B981' }
    ];

    res.status(200).json({
      success: true,
      asOf: new Date().toISOString(),
      filters: {
        companyCode: companyCode.toUpperCase(),
        timeframe,
        startDate: start.toISOString(),
        endDate: end.toISOString()
      },
      stats: {
        totalCompanies: totalCompaniesCount,
        totalUsers,
        totalGatePassesInPeriod,
        activeGatePasses,
        partiallyReturned,
        closedGatePasses,
        totalInwardEntries,
        pendingReturnableCount,
        overdueReturnableCount
      },
      companies: companyStats,
      trends: trendSeries,
      statusDistribution,
      inwardOverview: {
        totalInwardEntries,
        pendingReturnableCount,
        overdueReturnableCount,
        pendingRecords: pendingReturnableRecords
      },
      recentGatePasses,
      recentInwardEntries,
      recentActivities,
      alerts
    });
  } catch (error) {
    console.error('Error fetching Super Admin stats:', error);
    res.status(500).json({ success: false, message: 'Server error loading Super Admin dashboard.', error: error.message });
  }
};

// =========================================================================
// 3. COMPANY CATALOG & PROVISIONING
// =========================================================================

/**
 * @desc Get All Companies
 * @route GET /api/superadmin/companies
 */
exports.getCompanies = async (req, res) => {
  try {
    const { search = '', status = 'ALL', page = 1, limit = 20 } = req.query;
    const { Company } = getSuperAdminModels();

    const query = {};
    if (status && status.toUpperCase() !== 'ALL') {
      query.status = status.toUpperCase();
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ name: regex }, { code: regex }, { adminEmail: regex }];
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const companies = await Company.find(query).sort({ createdAt: 1 }).skip(skip).limit(limitNum);
    const total = await Company.countDocuments(query);

    // Attach live tenant stats
    const enrichedCompanies = await Promise.all(
      companies.map(async (comp) => {
        try {
          const tenantModels = getTenantModels(comp.code, comp.dbName);
          const [usersCount, gpCount, activeGp, pendingApprovals] = await Promise.all([
            tenantModels.User.countDocuments(),
            tenantModels.GatePass.countDocuments(),
            tenantModels.GatePass.countDocuments({ status: 'active' }),
            tenantModels.User.countDocuments({ status: 'PENDING_APPROVAL' })