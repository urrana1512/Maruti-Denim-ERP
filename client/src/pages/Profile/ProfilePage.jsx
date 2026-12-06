import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { profileService } from '../../services/profileService';
import { toast } from 'sonner';
import PasswordStrengthMeter from '../../components/common/PasswordStrengthMeter';
import OtpInput from '../../components/common/OtpInput';

import {
  User,
  Mail,
  Phone,
  Building2,
  Shield,
  Key,
  Camera,
  CheckCircle2,
  AlertTriangle,
  Clock,
  MapPin,
  Globe,
  Settings,
  Monitor,
  Trash2,
  RefreshCw,
  Eye,
  EyeOff,
  Lock,
  Save,
  X,
  FileCheck,
  Check,
  ShieldCheck,
  Info
} from 'lucide-react';

const ProfilePage = ({ isSuperAdmin = false }) => {
  const { user, superAdmin } = useAuth();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef(null);

  const validTabs = ['overview', 'personal', 'security', 'preferences', 'employment'];
  const initialTabParam = searchParams.get('tab');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState(
    validTabs.includes(initialTabParam) ? initialTabParam : 'overview'
  ); // overview, personal, security, preferences, employment

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && validTabs.includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);
  const [profile, setProfile] = useState(null);

  // Forms state
  const [personalForm, setPersonalForm] = useState({
    name: '',
    username: '',
    phone: '',
    officeLocation: '',
    timeZone: 'Asia/Kolkata',
    dateFormat: 'DD/MM/YYYY'
  });
  const [hasUnsavedPersonal, setHasUnsavedPersonal] = useState(false);

  // Avatar Upload State
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);

  // Email Change Step-Up Verification Modal State
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailStep, setEmailStep] = useState(1); // 1: Password & New Email, 2: OTP
  const [emailForm, setEmailForm] = useState({ currentPassword: '', newEmail: '' });
  const [emailOtp, setEmailOtp] = useState('');
  const [emailVerifying, setEmailVerifying] = useState(false);

  // Password Change State
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [changingPass, setChangingPass] = useState(false);

  // Preferences State
  const [preferences, setPreferences] = useState({
    notificationPreferences: { emailGatePass: true, emailApprovals: true, emailSystem: true },
    displayPreferences: { pageSize: 10, compactMode: false }
  });

  const effectiveIsSuperAdmin = isSuperAdmin || Boolean(superAdmin) || window.location.pathname.startsWith('/superadmin');

  // Fetch Profile Data
  const loadProfile = async () => {
    setLoading(true);
    const fallbackUser = effectiveIsSuperAdmin ? superAdmin : user;

    // Immediately seed with fallback context user so UI is never blank
    if (fallbackUser) {
      setProfile(fallbackUser);
      setPersonalForm({
        name: fallbackUser.name || '',
        username: fallbackUser.username || (fallbackUser.email && fallbackUser.email.includes('@') ? fallbackUser.email.split('@')[0] : (fallbackUser.phone || 'user')),
        phone: fallbackUser.phone || '',
        officeLocation: fallbackUser.officeLocation || (effectiveIsSuperAdmin ? 'Corporate HQ' : 'Main Plant'),
        timeZone: fallbackUser.timeZone || 'Asia/Kolkata',
        dateFormat: fallbackUser.dateFormat || 'DD/MM/YYYY'
      });
    }

    try {
      if (effectiveIsSuperAdmin) {
        const res = await profileService.getSuperAdminProfile();
        if (res?.success && res?.profile) {
          setProfile(res.profile);
          setPersonalForm({
            name: res.profile.name || '',
            username: (res.profile.email && res.profile.email.includes('@') ? res.profile.email.split('@')[0] : 'admin'),
            phone: res.profile.phone || '',
            officeLocation: res.profile.officeLocation || 'Corporate HQ',
            timeZone: res.profile.timeZone || 'Asia/Kolkata',
            dateFormat: res.profile.dateFormat || 'DD/MM/YYYY'
          });
        }
      } else {
        const res = await profileService.getProfile();
        if (res?.success && res?.profile) {
          setProfile(res.profile);
          setPersonalForm({
            name: res.profile.name || '',
            username: res.profile.username || (res.profile.email && res.profile.email.includes('@') ? res.profile.email.split('@')[0] : (res.profile.phone || 'user')),
            phone: res.profile.phone || '',
            officeLocation: res.profile.officeLocation || 'Main Plant',
            timeZone: res.profile.timeZone || 'Asia/Kolkata',
            dateFormat: res.profile.dateFormat || 'DD/MM/YYYY'
          });
          if (res.profile.notificationPreferences || res.profile.displayPreferences) {
            setPreferences({
              notificationPreferences: res.profile.notificationPreferences || { emailGatePass: true, emailApprovals: true, emailSystem: true },
              displayPreferences: res.profile.displayPreferences || { pageSize: 10, compactMode: false }
            });
          }
        }
      }
    } catch (err) {
      console.warn('Profile API call failed, using session context:', err);
      // If fallback user was not available, warn user
      if (!fallbackUser) {
        toast.error('Failed to load user profile information.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [effectiveIsSuperAdmin]);

  // Handle Unsaved Changes Warning
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasUnsavedPersonal) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedPersonal]);

  const handlePersonalChange = (field, value) => {
    setPersonalForm((prev) => ({ ...prev, [field]: value }));
    setHasUnsavedPersonal(true);
  };

  const handleSavePersonal = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const apiCall = effectiveIsSuperAdmin
        ? profileService.updateSuperAdminPersonal(personalForm)
        : profileService.updatePersonalInfo(personalForm);
      const res = await apiCall;
      if (res.success) {
        toast.success('Personal profile updated successfully!');
        setHasUnsavedPersonal(false);
        loadProfile();
      } else {
        toast.error(res.message || 'Failed to update profile.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving personal profile.');
    } finally {
      setSaving(false);
    }
  };

  // Avatar Selection & Security Client Validation
  const handleAvatarFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // File Type Check
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type.toLowerCase())) {
      toast.error('Security Check: Only JPEG, PNG, and WebP image formats are permitted.');
      return;
    }

    // Size check (<2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error('File Size Check: Avatar image must be less than 2MB.');
      return;
    }

    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleUploadAvatarConfirm = async () => {
    if (!avatarFile) return;
    setSaving(true);
    try {
      const apiCall = effectiveIsSuperAdmin
        ? profileService.uploadSuperAdminAvatar(avatarFile)
        : profileService.uploadAvatar(avatarFile);
      const res = await apiCall;
      if (res.success) {
        toast.success('Profile picture uploaded and processed securely!');
        setAvatarPreview(null);
        setAvatarFile(null);
        loadProfile();
      } else {
        toast.error(res.message || 'Avatar upload failed.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error uploading profile picture.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!window.confirm('Remove profile picture and restore default initials avatar?')) return;
    setSaving(true);
    try {
      const res = effectiveIsSuperAdmin
        ? await profileService.removeSuperAdminAvatar()
        : await profileService.removeAvatar();
      if (res?.success) {
        toast.success('Profile picture removed.');
        setAvatarPreview(null);
        setAvatarFile(null);
        loadProfile();
      } else {
        toast.error(res?.message || 'Failed to remove profile picture.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove profile picture.');
    } finally {
      setSaving(false);
    }
  };

  // Step-Up Verification: Request Email Change
  const handleRequestEmailChange = async (e) => {
    e.preventDefault();
    if (!emailForm.currentPassword || !emailForm.newEmail) {
      toast.error('Please enter your current password and new email address.');
      return;
    }
    setEmailVerifying(true);
    try {
      const res = await profileService.requestEmailChange(emailForm.currentPassword, emailForm.newEmail);
      if (res.success) {
        toast.success(res.message);
        setEmailStep(2);
      } else {
        toast.error(res.message || 'Failed to request email change.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error requesting email change.');
    } finally {
      setEmailVerifying(false);
    }
  };

  // Step-Up Verification: Verify Email Change OTP
  const handleVerifyEmailOTP = async (e) => {
    e.preventDefault();
    if (!emailOtp || emailOtp.length < 6) {
      toast.error('Please enter the 6-digit verification code.');
      return;
    }
    setEmailVerifying(true);
    try {
      const res = await profileService.verifyEmailChange(emailOtp);
      if (res.success) {
        toast.success(res.message);
        setShowEmailModal(false);
        setEmailForm({ currentPassword: '', newEmail: '' });
        setEmailOtp('');
        setEmailStep(1);
        loadProfile();
      } else {
        toast.error(res.message || 'OTP verification failed.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error verifying OTP.');
    } finally {
      setEmailVerifying(false);
    }
  };
