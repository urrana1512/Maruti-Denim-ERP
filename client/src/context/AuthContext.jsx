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