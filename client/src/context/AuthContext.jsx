import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';
import AccessRestrictedModal from '../components/common/AccessRestrictedModal';
import { decryptText } from '../utils/decryption';

const AuthContext = createContext(null);

const cleanCompanyObj = (comp) => {
  if (!comp) return comp;
  return {
    ...comp,
    name: decryptText(comp.name)
  };
};

const cleanUserObj = (usr) => {
  if (!usr || typeof usr !== 'object') return usr;
  const rawName = usr.name || usr.fullName || usr.displayName;
  const cleanName = rawName ? decryptText(rawName) : (usr.email ? usr.email.split('@')[0] : 'User');
  return {
    ...usr,
    name: cleanName,
    company: cleanCompanyObj(usr.company)
  };
};

export const AuthProvider = ({ children }) => {
  const [user, setUserState] = useState(() => {
    const saved = localStorage.getItem('maruti_user_data');
    return saved ? cleanUserObj(JSON.parse(saved)) : null;
  });

  const setUser = (u) => {
    if (typeof u === 'function') {
      setUserState((prev) => {
        const result = u(prev);
        return cleanUserObj(result);
      });
    } else {
      setUserState(cleanUserObj(u));
    }
  };

  const [selectedCompany, setSelectedCompanyState] = useState(() => {
    const saved = localStorage.getItem('maruti_selected_company');
    if (saved) {
      try {
        return cleanCompanyObj(JSON.parse(saved));
      } catch (e) {
        // Fallback default
      }
    }
    return {
      code: 'MARUTI_NANDAN',
      name: 'MARUTI NANDAN DENIM PVT LTD',
      shortCode: 'MND',
      dbName: 'maruti_nandan_db'
    };
  });

  const [superAdmin, setSuperAdmin] = useState(() => {
    const saved = localStorage.getItem('maruti_superadmin_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [loading, setLoading] = useState(true);

  const setSelectedCompany = (companyObj) => {
    const cleaned = cleanCompanyObj(companyObj);
    setSelectedCompanyState(cleaned);
    if (cleaned) {
      localStorage.setItem('maruti_selected_company', JSON.stringify(cleaned));
    } else {
      localStorage.removeItem('maruti_selected_company');
    }
  };

  // Hydrate user profile on page reload
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('maruti_auth_token');
      if (token) {
        try {
          const res = await authService.getMe();
          if (res.success && res.user) {
            if (res.user.status === 'INACTIVE' || res.user.status === 'DEACTIVATED' || res.user.status === 'REJECTED') {
              console.warn('Account status is INACTIVE. Access revoked.');
              localStorage.removeItem('maruti_auth_token');
              localStorage.removeItem('maruti_user_data');
              setUser(null);
              window.location.href = '/register?account_deactivated=true';
              return;
            }
            setUser(res.user);
            localStorage.setItem('maruti_user_data', JSON.stringify(res.user));
            if (res.user.company) {
              setSelectedCompany(res.user.company);
            }
          }
        } catch (err) {
          console.warn('Session hydration failed:', err?.message || err);
          const isDeactivated = err.response?.data?.accountDeactivated;
          localStorage.removeItem('maruti_auth_token');
          localStorage.removeItem('maruti_user_data');
          setUser(null);
          if (isDeactivated) {
            window.location.href = '/register?account_deactivated=true';
          }
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    };

    checkAuth();
  }, []);

  // Periodic active session verification for employees to kick out deactivated accounts in real-time
  useEffect(() => {
    if (!user || user.roleCode === 'admin' || superAdmin) return;

    const interval = setInterval(async () => {
      try {
        const res = await authService.getMe();
        if (!res.success || res.accountDeactivated || res.accountDeleted || res.user?.status === 'INACTIVE') {
          console.warn('Realtime deactivation detected.');
          localStorage.removeItem('maruti_auth_token');
          localStorage.removeItem('maruti_user_data');
          setUser(null);
          window.location.href = '/register?account_deactivated=true';
        }
      } catch (err) {
        if (err.response && (err.response.status === 401 || err.response.status === 403)) {
          localStorage.removeItem('maruti_auth_token');
          localStorage.removeItem('maruti_user_data');
          setUser(null);
          window.location.href = '/register?account_deactivated=true';
        }
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [user, superAdmin]);

  const login = async (email, password) => {
    const res = await authService.login(email, password);
    if (res.success && res.user) {
      setUser(res.user);
      if (res.user.company) {
        setSelectedCompany(res.user.company);
      }
    }
    return res;
  };

  const adminLogin = async (email, password) => {
    const res = await authService.adminLogin(email, password);
    if (res.success && res.user) {
      setUser(res.user);
      if (res.user.company) {
        setSelectedCompany(res.user.company);
      }
    }
    return res;
  };

  const superAdminLogin = async (email, password) => {
    const res = await authService.superAdminLogin(email, password);
    if (res.success && res.user) {
      setSuperAdmin(res.user);
    }
    return res;
  };

  const superAdminLogout = () => {
    authService.superAdminLogout();
    setSuperAdmin(null);
  };

  const register = async (userData) => {
    return await authService.register(userData);
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
  };

const PERMISSION_EQUIVALENTS = {
  // Gate Pass
  gate_pass_create: ['gatepass:create', 'gate_pass_create'],
  'gatepass:create': ['gatepass:create', 'gate_pass_create'],
  gate_pass_read: ['gatepass:view', 'gate_pass_read'],
  'gatepass:view': ['gatepass:view', 'gate_pass_read'],
  gate_pass_update: ['gatepass:edit', 'gate_pass_update'],
  'gatepass:edit': ['gatepass:edit', 'gate_pass_update'],
  gate_pass_delete: ['gatepass:delete', 'gate_pass_delete'],
  'gatepass:delete': ['gatepass:delete', 'gate_pass_delete'],
  gate_pass_approve: ['gatepass:approve', 'gate_pass_approve'],
  'gatepass:approve': ['gatepass:approve', 'gate_pass_approve'],
  gate_pass_close: ['gatepass:close', 'gate_pass_close'],
  'gatepass:close': ['gatepass:close', 'gate_pass_close'],

  // Inward
  material_inward_read: ['inward:view', 'material_inward_read'],
  'inward:view': ['inward:view', 'material_inward_read'],
  material_inward_create: ['inward:create', 'inward:edit', 'material_inward_create'],
  'inward:create': ['inward:create', 'inward:edit', 'material_inward_create'],

  // Master Data
  master_data_read: ['masterdata:view', 'master_data_read'],
  'masterdata:view': ['masterdata:view', 'master_data_read'],
  master_data_manage: ['masterdata:create', 'masterdata:edit', 'masterdata:delete', 'master_data_manage'],
  'masterdata:create': ['masterdata:create', 'masterdata:edit', 'masterdata:delete', 'master_data_manage'],

  // Reports
  reports_view: ['reports:view', 'reports_view'],
  'reports:view': ['reports:view', 'reports_view'],
  reports_export: ['reports:export', 'gatepass:export', 'reports_export'],
  'reports:export': ['reports:export', 'gatepass:export', 'reports_export'],

  // Users & RBAC
  user_management: ['user_management:view', 'user_management:create', 'user_management:edit', 'user_management'],
  'user_management:view': ['user_management:view', 'user_management'],
  rbac_management: ['rbac:view', 'rbac:create', 'rbac:edit', 'rbac'],
  'rbac:view': ['rbac:view', 'rbac']
};

  const [restrictedModalState, setRestrictedModalState] = useState({
    isOpen: false,
    actionName: '',
    roleName: ''
  });

  // Real-Time Permission & Role Sync (without requiring manual page refresh)
  useEffect(() => {
    let intervalId;

    const syncPermissionsRealtime = async () => {
      const token = localStorage.getItem('maruti_auth_token');
      if (!token) return;

      try {
        const res = await authService.getMe();
        if (res && res.success && res.user) {
          const freshUser = cleanUserObj(res.user);

          setUser((prevUser) => {
            if (!prevUser) return freshUser;

            // Check if current session user is an Admin
            const isPrevAdmin = prevUser.roleCode === 'admin' ||
              prevUser.roleName === 'Admin' ||
              prevUser.roleName === 'Company Admin' ||
              (prevUser.email && ['admin@marutidenim.com', 'admin@shriramcotfab.com', 'admin@balajipolycot.com'].includes(prevUser.email));

            let mergedUser = { ...freshUser };
            if (isPrevAdmin) {
              mergedUser.roleCode = 'admin';
              mergedUser.roleName = prevUser.roleName || 'Company Admin';
              mergedUser.permissions = ['*'];
            }

            const prevPerms = JSON.stringify(prevUser?.permissions || []);
            const newPerms = JSON.stringify(mergedUser?.permissions || []);
            const prevRole = prevUser?.roleName || prevUser?.roleCode;
            const newRole = mergedUser?.roleName || mergedUser?.roleCode;
            const prevName = prevUser?.name;
            const newName = mergedUser?.name;

            if (prevPerms !== newPerms || prevRole !== newRole || prevUser?.status !== mergedUser?.status || prevName !== newName) {
              localStorage.setItem('maruti_user_data', JSON.stringify(mergedUser));
              return mergedUser;
            }
            return prevUser;
          });
        }
      } catch (err) {
        if (err.response && (err.response.status === 401 || err.response.data?.accountDeleted)) {
          localStorage.removeItem('maruti_auth_token');
          localStorage.removeItem('maruti_user_data');
          setUser(null);
          window.location.href = '/register?account_deleted=true';
        }
      }
    };

    if (user) {
      // Poll every 8 seconds for real-time RBAC matrix updates
      intervalId = setInterval(syncPermissionsRealtime, 8000);

      // Revalidate immediately when window regains focus
      window.addEventListener('focus', syncPermissionsRealtime);
      // Revalidate on cross-tab event trigger
      window.addEventListener('maruti-rbac-updated', syncPermissionsRealtime);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
      window.removeEventListener('focus', syncPermissionsRealtime);
      window.removeEventListener('maruti-rbac-updated', syncPermissionsRealtime);
    };
  }, [user?.email, user?.roleCode]);

  const hasPermission = (permission) => {
    if (!user) return false;
    const roleCode = user.role?.code || user.roleCode;
    const roleName = user.roleName || user.role?.name;

    if (roleCode === 'admin' || roleName === 'Admin' || roleName === 'Company Admin') return true;
    const permissions = user.permissions || user.role?.permissions || [];
    if (permissions.includes('*') || permissions.includes('admin_access')) return true;

    if (permissions.includes(permission)) return true;

    const equivalents = PERMISSION_EQUIVALENTS[permission] || [permission];
    return equivalents.some(eqKey => permissions.includes(eqKey));
  };

  const checkPermissionOrAlert = (requiredPerm, actionName = 'access this feature') => {
    if (hasPermission(requiredPerm)) {
      return true;
    }
    const userRole = user?.roleName || user?.role?.name || 'Employee';
    setRestrictedModalState({
      isOpen: true,
      actionName,
      roleName: userRole
    });
    return false;
  };

  const closeRestrictedModal = () => {
    setRestrictedModalState((prev) => ({ ...prev, isOpen: false }));
  };

  const isAdmin = !!user && (
    user.roleName === 'Admin' ||
    user.roleName === 'Company Admin' ||
    user.roleCode === 'admin' ||
    user.role?.code === 'admin' ||
    (user.email && (user.email === 'admin@marutidenim.com' || user.email === 'admin@shriramcotfab.com' || user.email === 'admin@balajipolycot.com'))
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        isAdmin,
        selectedCompany,
        setSelectedCompany,
        superAdmin,
        superAdminLogin,
        superAdminLogout,
        login,
        adminLogin,
        register,
        logout,
        hasPermission,
        checkPermissionOrAlert,
        setUser
      }}
    >
      {children}
      <AccessRestrictedModal
        isOpen={restrictedModalState.isOpen}
        onClose={closeRestrictedModal}
        actionName={restrictedModalState.actionName}
        roleName={restrictedModalState.roleName}
      />
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
