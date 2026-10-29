import React, { useState, useEffect, useCallback } from 'react';
import { masterDataService } from '../../services/masterDataService';
import { 
  Plus, Search, Filter, Edit, Trash2, Power, Eye, 
  ChevronLeft, ChevronRight, Loader2, Building2, AlertTriangle, X, FileText,
  FileSpreadsheet, Download
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import MasterDataPreviewModal from '../../components/master-data/MasterDataPreviewModal';

const VendorMasterPage = () => {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [pagination, setPagination] = useState({ totalItems: 0, totalPages: 1, currentPage: 1 });

  // PDF Preview State
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [pdfRecords, setPdfRecords] = useState([]);
  const [loadingPdf, setLoadingPdf] = useState(false);

  // Modal States
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState(null);
  const [formData, setFormData] = useState({
    vendorName: '',
    address: '',
    city: '',
    pincode: '',
    gstin: '',
    panCard: '',
    status: 'ACTIVE'
  });
  const [formErrors, setFormErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const [viewingVendor, setViewingVendor] = useState(null);
  const [deactivatingVendor, setDeactivatingVendor] = useState(null);
  const [deletingVendor, setDeletingVendor] = useState(null);

  const fetchVendors = useCallback(async () => {
    try {
      setLoading(true);
      const res = await masterDataService.getVendors({
        search,
        status: statusFilter,
        page,
        limit
      });
      if (res.success) {
        setVendors(res.data || []);
        setPagination(res.pagination || { totalItems: 0, totalPages: 1, currentPage: 1 });
      }
    } catch (err) {
      toast.error('Unable to load vendor master data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page, limit]);

  useEffect(() => {
    fetchVendors();
  }, [fetchVendors]);

  const getAllFilteredVendors = async () => {
    try {
      const res = await masterDataService.getVendors({
        search,
        status: statusFilter,
        page: 1,
        limit: 10000 // Fetch all matching vendors across all pages
      });
      if (res.success && Array.isArray(res.data) && res.data.length > 0) {
        return res.data;
      }
    } catch (fetchErr) {
      console.warn('Full vendors fetch fallback to local state:', fetchErr);
    }
    return vendors || [];
  };

  const handleOpenPdfPreview = async () => {
    try {
      setLoadingPdf(true);
      toast.loading('Preparing Vendor Master PDF Report...', { id: 'vendor-pdf-toast' });
      const recordsToUse = await getAllFilteredVendors();

      setPdfRecords(recordsToUse);
      setIsPdfModalOpen(true);
      toast.dismiss('vendor-pdf-toast');
    } catch (err) {
      console.error('PDF preview error:', err);
      toast.error('Failed to open PDF preview.', { id: 'vendor-pdf-toast' });
    } finally {
      setLoadingPdf(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      const recordsToUse = await getAllFilteredVendors();
      await masterDataService.exportVendorsExcel({ search, status: statusFilter, records: recordsToUse });
    } catch (err) {
      console.error('Failed to export vendor excel:', err);
      toast.error('Failed to export Vendor Master Excel.');
    }
  };

  const handleOpenAdd = () => {
    setEditingVendor(null);
    setFormData({
      vendorName: '',
      address: '',
      city: '',
      pincode: '',
      gstin: '',
      panCard: '',
      status: 'ACTIVE'
    });
    setFormErrors({});
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (vendor) => {
    setEditingVendor(vendor);
    setFormData({
      vendorName: vendor.vendorName || '',
      address: vendor.address || '',
      city: vendor.city || '',
      pincode: vendor.pincode || '',
      gstin: vendor.gstin || '',
      panCard: vendor.panCard || '',
      status: vendor.status || 'ACTIVE'
    });
    setFormErrors({});
    setIsFormModalOpen(true);
  };

  const validateForm = () => {
    const errs = {};
    if (!formData.vendorName.trim()) {
      errs.vendorName = 'Vendor name is required.';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveVendor = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setIsSaving(true);
      if (editingVendor) {
        const res = await masterDataService.updateVendor(editingVendor._id, formData);
        if (res.success) {
          toast.success(res.message || 'Vendor updated successfully.');
          setIsFormModalOpen(false);
          fetchVendors();
        }
      } else {
        const res = await masterDataService.createVendor(formData);
        if (res.success) {
          toast.success(res.message || 'Vendor created successfully.');
          setIsFormModalOpen(false);
          fetchVendors();
        }
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save vendor.';
      setFormErrors(prev => ({ ...prev, vendorName: msg }));
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (vendor) => {
    const newStatus = vendor.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      const res = await masterDataService.updateVendorStatus(vendor._id, newStatus);
      if (res.success) {
        toast.success(`Vendor ${newStatus === 'ACTIVE' ? 'activated' : 'deactivated'} successfully.`);
        fetchVendors();
      }
    } catch (err) {
      toast.error('Failed to update vendor status.');
    } finally {
      setDeactivatingVendor(null);
    }
  };

  const handleDeleteVendor = async (id) => {
    try {
      const res = await masterDataService.deleteVendor(id);
      if (res.success) {
        toast.success('Vendor deleted successfully.');
        fetchVendors();
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'This vendor is already used in existing transactions and cannot be deleted. Deactivate it instead.';
      toast.error(msg);
    } finally {
      setDeletingVendor(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-brand-navy flex items-center">
            <Building2 className="mr-2.5 text-brand-denim" size={26} />
            Vendor Master
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            Manage standardized company and vendor information used throughout the system.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            className="flex items-center px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors shadow-xs"
          >
            <FileSpreadsheet size={15} className="mr-1.5" /> Excel
          </button>
          <button
            type="button"
            onClick={handleOpenPdfPreview}
            disabled={loadingPdf}
            className="flex items-center px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition-colors shadow-xs disabled:opacity-50"
          >
            {loadingPdf ? <Loader2 size={15} className="animate-spin mr-1.5" /> : <Download size={15} className="mr-1.5 text-blue-400" />} PDF Report
          </button>
          <button
            onClick={handleOpenAdd}
            className="flex items-center px-4 py-2 bg-brand-denim hover:bg-brand-navy text-white rounded-lg text-xs font-bold transition-colors shadow-sm"