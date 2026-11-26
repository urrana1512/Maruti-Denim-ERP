import axios from 'axios';

const getBaseUrl = () => {
  if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL;
  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:5000/api';
  }
  return '/api';
};

const api = axios.create({
  baseURL: getBaseUrl(),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach Bearer token and selected x-company-code header
api.interceptors.request.use(
  (config) => {
    const isSuperAdminReq = config.url && config.url.includes('/superadmin');
    const superAdminToken = localStorage.getItem('maruti_superadmin_token');
    const userToken = localStorage.getItem('maruti_auth_token');

    if (isSuperAdminReq && superAdminToken) {
      config.headers.Authorization = `Bearer ${superAdminToken}`;
    } else if (userToken) {
      config.headers.Authorization = `Bearer ${userToken}`;
    }

    const savedCompanyStr = localStorage.getItem('maruti_selected_company');
    if (savedCompanyStr) {
      try {
        const savedCompany = JSON.parse(savedCompanyStr);
        if (savedCompany?.code) {
          config.headers['x-company-code'] = savedCompany.code;
        }
      } catch (e) {
        // ignore JSON parse error
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for session expiry handling & deactivation kickout
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      const isAuthPage = window.location.pathname.includes('/login') || window.location.pathname.includes('/register');
      const isDeactivated = error.response.data?.accountDeactivated || (error.response.data?.message && error.response.data.message.toLowerCase().includes('deactivated'));
      const isDeleted = error.response.data?.accountDeleted || (error.response.data?.message && error.response.data.message.toLowerCase().includes('deleted'));

      if (!isAuthPage) {
        localStorage.removeItem('maruti_auth_token');
        localStorage.removeItem('maruti_user_data');
        if (isDeactivated) {
          window.location.href = '/register?account_deactivated=true';
        } else if (isDeleted) {
          window.location.href = '/register?account_deleted=true';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
