import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { toast } from 'sonner';
import {
  User,
  Mail,
  Phone,
  Building2,
  Briefcase,
  Lock,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  ArrowLeft,
  Check,
  LogIn
} from 'lucide-react';
import OtpInput from '../../components/common/OtpInput';
import PasswordStrengthMeter from '../../components/common/PasswordStrengthMeter';

const DEPARTMENTS = [
  'Store',
  'Purchase',
  'Maintenance',
  'Accounts',
  'Operations',
  'Quality Control',
  'IT',
  'HR & Admin'
];

const APPLICATION_ROLES = [
  {
    code: 'department_staff',
    name: 'Department Staff',
    description: 'Creates & tracks department gate passes'
  },
  {
    code: 'store_executive',
    name: 'Store Executive',
    description: 'Processes material inward entries & GRN receipts'
  },
  {
    code: 'store_manager',
    name: 'Store Manager',
    description: 'Manages store inventory & returnable pass closing'
  },
  {
    code: 'purchase_manager',
    name: 'Purchase Manager',
    description: 'Manages gate passes, vendors & item master catalog'
  },
  {
    code: 'security_operator',
    name: 'Security / Gate Operator',
    description: 'Main gate entry/exit verification & security checks'
  },
  {
    code: 'admin',
    name: 'Company Admin',
    description: 'Full administrative access for company management'
  }
];

const RegisterPage = () => {
  const { selectedCompany, setSelectedCompany } = useAuth();

  const [step, setStep] = useState(1); // 1: Select Company, 2: Details, 3: OTP, 4: Password, 5: Success
  const [companies, setCompanies] = useState([]);
  const [loadingCompanies, setLoadingCompanies] = useState(true);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    department: 'Store',
    designation: '',
    appliedRole: 'department_staff',
    password: '',
    confirmPassword: ''
  });

  const [registrationToken, setRegistrationToken] = useState('');
  const [verifiedToken, setVerifiedToken] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [otpValue, setOtpValue] = useState('');

  // OTP Error/Success Animation States
  const [otpError, setOtpError] = useState(false);
  const [otpSuccess, setOtpSuccess] = useState(false);

  // Timers
  const [otpTimer, setOtpTimer] = useState(600); // 10 min OTP expiry
  const [cooldownTimer, setCooldownTimer] = useState(60); // 60s resend cooldown
  const [isCooldownActive, setIsCooldownActive] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const navigate = useNavigate();

  // Load companies for Step 1
  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        const res = await authService.getPublicCompanies();
        let rawList = [];
        if (Array.isArray(res)) {
          rawList = res;
        } else if (Array.isArray(res?.companies)) {
          rawList = res.companies;
        } else if (Array.isArray(res?.data)) {
          rawList = res.data;
        }

        if (rawList.length > 0) {
          const formatted = rawList.map((c) => {
            const code = c.code || c.name;
            const name = c.name;
            const shortCode = c.shortCode || (code ? String(code).toUpperCase().replace(/_/g, '').slice(0, 4) : name.substring(0, 3));
            return {
              ...c,
              code,
              name,
              shortCode
            };
          });
          setCompanies(formatted);
          if (!selectedCompany) {
            setSelectedCompany(formatted[0]);
          } else {
            const match = formatted.find(
              (fc) =>
                fc.code?.toLowerCase() === selectedCompany.code?.toLowerCase() ||
                fc.name?.toLowerCase() === selectedCompany.name?.toLowerCase()
            );
            if (match) setSelectedCompany(match);
          }
        } else {
          throw new Error('No companies found in server response');
        }
      } catch (err) {
        console.warn('Using fallback company list:', err);
        const fallback = [
          { code: 'MARUTI_NANDAN', name: 'MARUTI NANDAN DENIM PVT LTD', shortCode: 'MND', status: 'ACTIVE' },
          { code: 'SHRI_RAM_COT_FAB', name: 'SHRI RAM COT FAB', shortCode: 'SRCF', status: 'ACTIVE' },
          { code: 'BALAJI_POLYCOT', name: 'BALAJI POLYCOT PVT. LTD.', shortCode: 'BPPL', status: 'ACTIVE' }
        ];
        setCompanies(fallback);
        if (!selectedCompany) {
          setSelectedCompany(fallback[0]);
        }
      } finally {
        setLoadingCompanies(false);
      }
    };

    fetchCompanies();
  }, []);

  // Show alert banner/toast if redirected due to deactivation or deletion
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('account_deleted') === 'true') {
      toast.error('Your employee account has been deleted by an Administrator. Access revoked.');
    } else if (params.get('account_deactivated') === 'true') {
      toast.error('Your account has been deactivated by an Administrator. Contact support to restore access.');
    }
  }, []);

  // OTP Countdown Timer
  useEffect(() => {
    let timer;
    if (step === 3 && otpTimer > 0) {
      timer = setInterval(() => {
        setOtpTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [step, otpTimer]);

  // Resend Cooldown Timer
  useEffect(() => {
    let timer;
    if (step === 3 && cooldownTimer > 0) {
      timer = setInterval(() => {
        setCooldownTimer((prev) => prev - 1);
      }, 1000);
    } else if (cooldownTimer === 0) {
      setIsCooldownActive(false);
    }
    return () => clearInterval(timer);
  }, [step, cooldownTimer]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrorMessage('');
  };

  const handleSelectCompany = (comp) => {
    setSelectedCompany(comp);
    if (comp) {
      localStorage.setItem('maruti_selected_company', JSON.stringify(comp));
    }
    toast.success(`Selected ${comp.name}`);
  };

  const handleProceedToDetails = () => {
    if (!selectedCompany) {
      toast.error('Please select a company to continue.');
      return;
    }
    setStep(2);
  };

  // Format seconds into MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // STEP 2: Submit Registration Details -> Send OTP
  const handleStep2Submit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!formData.name || !formData.email || !formData.phone || !formData.department || !formData.designation) {
      toast.error('Please fill in all registration fields.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.registerStep1Initiate({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        department: formData.department,
        designation: formData.designation,
        appliedRole: formData.appliedRole || 'department_staff',
        companyCode: selectedCompany?.code || 'MARUTI_NANDAN'
      });

      if (res.success) {
        setRegistrationToken(res.registrationToken);
        setMaskedEmail(res.maskedEmail || formData.email);
        setOtpTimer(res.expiresInSeconds || 600);
        setCooldownTimer(60);
        setIsCooldownActive(true);
        setOtpError(false);
        setOtpSuccess(false);
        setStep(3);
        toast.success(res.message);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to initiate registration.';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // STEP 3: Verify OTP
  const handleStep3VerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (otpValue.length < 6) {
      toast.error('Please enter the complete 6-digit verification code.');
      return;
    }

    setLoading(true);
    setOtpError(false);

    try {
      const res = await authService.registerStep2VerifyOtp(registrationToken, otpValue);

      if (res.success) {
        setOtpSuccess(true);
        setVerifiedToken(res.verifiedRegistrationToken);
        toast.success('Email verified successfully!');
        setTimeout(() => {
          setStep(4);
        }, 400);
      }
    } catch (err) {
      setOtpError(true);
      const msg = err.response?.data?.message || 'Invalid verification code.';
      setErrorMessage(msg);
      toast.error(msg);
      setTimeout(() => setOtpError(false), 1000);
    } finally {
      setLoading(false);
    }
  };

  // STEP 3 Resend OTP
  const handleResendOtp = async () => {
    if (isCooldownActive) return;
    setErrorMessage('');
    setLoading(true);