import React, { useState, useEffect, useCallback } from 'react';
import { masterDataService } from '../../services/masterDataService';
import { 
  Plus, Search, Filter, Upload, Edit, Trash2, Power, Eye, 
  ChevronLeft, ChevronRight, Loader2, CheckCircle2, XCircle, AlertTriangle, X, FileText,
  FileSpreadsheet, Download
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { itemMasterList as fallbackMasterList } from '../../data/itemMasterData';
import MasterDataPreviewModal from '../../components/master-data/MasterDataPreviewModal';

const CONTROLLED_UOMS = [
  'Nos', 'Pcs', 'Kg', 'Gram', 'Mtr', 'Centimeter', 'Ltr', 'Millilitre', 'Box', 'Set', 'Pair', 'Roll', 'Bundle', 'Ton'
];

const ItemMasterPage = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [pagination, setPagination] = useState({ totalItems: 0, totalPages: 1, currentPage: 1 });

  // PDF Preview State
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [pdfRecords, setPdfRecords] = useState([]);
  const [loadingPdf, setLoadingPdf] = useState(false);

  // Modal States
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({ description: '', um: 'Nos', status: 'ACTIVE' });
  const [formErrors, setFormErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const [viewingItem, setViewingItem] = useState(null);
  const [deactivatingItem, setDeactivatingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);

  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [importSummary, setImportSummary] = useState(null);

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      const res = await masterDataService.getItems({
        search,
        status: statusFilter,
        page,
        limit
      });
      if (res.success && res.data?.length > 0) {
        setItems(res.data);
        setPagination(res.pagination || { totalItems: res.data.length, totalPages: 1, currentPage: 1 });
      } else {
        // Fallback to complete catalog list of 1,400+ master items
        let list = fallbackMasterList.map((itm, i) => ({
          _id: `sys_${i}`,
          id: `sys_${i}`,
          itemCode: `ITEM-${String(i + 1).padStart(4, '0')}`,
          description: itm.description,
          um: itm.uom || itm.um || 'Nos',
          status: 'ACTIVE',
          createdBy: 'Master Catalog',
          createdAt: new Date().toISOString()
        }));

        if (statusFilter !== 'ALL') {
          list = list.filter(i => i.status === statusFilter);
        }
        if (search) {
          const s = search.toLowerCase().trim();
          list = list.filter(i => i.description.toLowerCase().includes(s) || i.itemCode.toLowerCase().includes(s) || i.um.toLowerCase().includes(s));
        }

        const totalItems = list.length;
        const totalPages = Math.ceil(totalItems / limit) || 1;
        const start = (page - 1) * limit;
        const paginated = list.slice(start, start + limit);

        setItems(paginated);
        setPagination({ totalItems, totalPages, currentPage: page });
      }
    } catch (err) {
      console.warn('DB load warning, falling back to master list:', err);
      let list = fallbackMasterList.map((itm, i) => ({
        _id: `sys_${i}`,
        id: `sys_${i}`,
        itemCode: `ITEM-${String(i + 1).padStart(4, '0')}`,
        description: itm.description,
        um: itm.uom || itm.um || 'Nos',
        status: 'ACTIVE',
        createdBy: 'Master Catalog',
        createdAt: new Date().toISOString()
      }));
      const totalItems = list.length;
      const totalPages = Math.ceil(totalItems / limit) || 1;
      const start = (page - 1) * limit;
      setItems(list.slice(start, start + limit));
      setPagination({ totalItems, totalPages, currentPage: page });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page, limit]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const getAllFilteredItems = async () => {
    let recordsToUse = [];
    try {
      const res = await masterDataService.getItems({
        search,
        status: statusFilter,
        page: 1,
        limit: 10000
      });
      if (res.success && Array.isArray(res.data) && res.data.length > 0) {
        recordsToUse = res.data;
      }
    } catch (fetchErr) {
      console.warn('Full items fetch fallback to local master list:', fetchErr);
    }

    if (recordsToUse.length === 0) {
      let list = fallbackMasterList.map((itm, i) => ({
        _id: `sys_${i}`,
        id: `sys_${i}`,
        itemCode: `ITEM-${String(i + 1).padStart(4, '0')}`,
        description: itm.description,
        um: itm.uom || itm.um || 'Nos',
        status: 'ACTIVE',
        createdBy: 'Master Catalog',
        createdAt: new Date().toISOString()
      }));

      if (statusFilter !== 'ALL') {
        list = list.filter(i => i.status === statusFilter);
      }
      if (search) {
        const s = search.toLowerCase().trim();
        list = list.filter(i =>
          (i.description && i.description.toLowerCase().includes(s)) ||
          (i.itemCode && i.itemCode.toLowerCase().includes(s)) ||
          (i.um && i.um.toLowerCase().includes(s))
        );
      }
      recordsToUse = list;
    }

    return recordsToUse;
  };

  const handleOpenPdfPreview = async () => {
    try {
      setLoadingPdf(true);
      toast.loading('Preparing Item Master PDF Report...', { id: 'item-pdf-toast' });
      const recordsToUse = await getAllFilteredItems();

      setPdfRecords(recordsToUse);
      setIsPdfModalOpen(true);
      toast.dismiss('item-pdf-toast');
    } catch (err) {
      console.error('PDF preview error:', err);
      toast.error('Failed to open PDF preview.', { id: 'item-pdf-toast' });
    } finally {
      setLoadingPdf(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      const recordsToUse = await getAllFilteredItems();
      await masterDataService.exportItemsExcel({ search, status: statusFilter, records: recordsToUse });
    } catch (err) {
      console.error('Excel export error:', err);
      toast.error('Failed to generate Item Master Excel.');
    }
  };

  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormData({ description: '', um: 'Nos', status: 'ACTIVE' });
    setFormErrors({});
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setFormData({ description: item.description, um: item.um || 'Nos', status: item.status || 'ACTIVE' });
    setFormErrors({});
    setIsFormModalOpen(true);
  };

  const validateForm = () => {
    const errs = {};
    if (!formData.description.trim()) {
      errs.description = 'Item description is required.';
    }
    if (!formData.um.trim()) {
      errs.um = 'Unit of measurement is required.';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setIsSaving(true);
      if (editingItem) {
        const res = await masterDataService.updateItem(editingItem._id, formData);
        if (res.success) {
          toast.success(res.message || 'Item description updated successfully.');
          setIsFormModalOpen(false);
          fetchItems();
        }
      } else {
        const res = await masterDataService.createItem(formData);
        if (res.success) {
          toast.success(res.message || 'Item description created successfully.');
          setIsFormModalOpen(false);
          fetchItems();
        }
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save item description.';
      setFormErrors(prev => ({ ...prev, description: msg }));
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (item) => {
    const newStatus = item.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      const res = await masterDataService.updateItemStatus(item._id, newStatus);
      if (res.success) {
        toast.success(`Item ${newStatus === 'ACTIVE' ? 'activated' : 'deactivated'} successfully.`);
        fetchItems();
      }
    } catch (err) {
      toast.error('Failed to update status.');
    } finally {
      setDeactivatingItem(null);
    }
  };

  const handleDeleteItem = async (id) => {
    try {
      const res = await masterDataService.deleteItem(id);
      if (res.success) {
        toast.success('Item description deleted successfully.');
        fetchItems();
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'This item cannot be deleted because it is already used in existing transactions. You can deactivate it instead.';
      toast.error(msg);
    } finally {
      setDeletingItem(null);
    }
  };

  const handleBulkImport = async () => {
    if (!importText.trim()) {