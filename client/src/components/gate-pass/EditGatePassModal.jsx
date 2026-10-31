import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { X, Trash2, Plus, Edit2, Building2, Lock, AlertTriangle, CheckCircle, Ban } from 'lucide-react';
import { toast } from 'sonner';
import VendorSelect from '../common/VendorSelect';
import ItemDescriptionSelect from '../common/ItemDescriptionSelect';
import { useAuth } from '../../context/AuthContext';
import { gatePassService } from '../../services/gatePassService';

const gatePassSchema = z.object({
  date: z.string().nonempty('Date is required'),
  vendorId: z.string().optional(),
  companyName: z.string().min(2, 'Company name is required'),
  vendorAddress: z.string().optional(),
  vendorCity: z.string().optional(),
  vendorPincode: z.string().optional(),
  vendorGstin: z.string().optional(),
  vendorPanCard: z.string().optional(),
  passType: z.enum(['Returnable', 'Non-Returnable']),
  purpose: z.string().optional(),
  vehicleNumber: z.string().optional(),
  driverName: z.string().optional(),
  department: z.string().optional(),
  costCentre: z.string().optional(),
  items: z.array(z.object({
    description: z.string().min(1, 'Description is required'),
    category: z.string().nonempty('Category is required'),
    quantity: z.coerce.number().min(0.01, 'Quantity must be > 0'),
    uom: z.string().default('Nos'),
    returnable: z.boolean().default(true),
    costCentre: z.string().optional(),
    remarks: z.string().optional(),
  })).min(1, 'At least one item is required').max(50, 'Max 50 items allowed')
});

const normalizeCategory = (cat) => {
  if (!cat) return 'On Cost Repair (OCR)';
  const str = String(cat).trim();
  if (str === 'FOC' || str.toLowerCase().includes('free of cost')) {
    return 'Free Of Cost Repair (FOC)';
  }
  if (str === 'OCR' || str.toLowerCase().includes('on cost')) {
    return 'On Cost Repair (OCR)';
  }
  if (str.toLowerCase().includes('sample')) {
    return 'Sample';
  }
  if (str.toLowerCase().includes('other')) {
    return 'Other';
  }
  return str;
};

const isCategoryReturnable = (category) => {
  if (!category) return true;
  const cat = String(category).trim().toLowerCase();
  return cat.includes('ocr') || cat.includes('on cost') || cat.includes('foc') || cat.includes('free of cost') || cat.includes('sample');
};

const normalizePassType = (pt) => {
  if (!pt) return 'Returnable';
  const str = String(pt).trim().toLowerCase();
  if (str.includes('non')) return 'Non-Returnable';
  return 'Returnable';
};

const safeDateForInput = (d) => {
  if (!d) return format(new Date(), 'yyyy-MM-dd');
  try {
    const parsed = new Date(d);
    if (isNaN(parsed.getTime())) return format(new Date(), 'yyyy-MM-dd');
    return format(parsed, 'yyyy-MM-dd');
  } catch (e) {
    return format(new Date(), 'yyyy-MM-dd');
  }
};

const EditGatePassModal = ({ gatePass, onClose, onSuccess }) => {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lockState, setLockState] = useState(null);

  if (!gatePass) return null;

  const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(gatePassSchema),
    defaultValues: {
      date: safeDateForInput(gatePass?.date),
      companyName: gatePass?.companyName || gatePass?.partyName || gatePass?.vendorName || '',
      vendorAddress: gatePass?.vendorAddress || gatePass?.vendorId?.address || '',
      vendorCity: gatePass?.vendorCity || gatePass?.vendorId?.city || '',
      vendorPincode: gatePass?.vendorPincode || gatePass?.vendorId?.pincode || '',
      vendorGstin: gatePass?.vendorGstin || gatePass?.vendorId?.gstin || '',
      vendorPanCard: gatePass?.vendorPanCard || gatePass?.vendorId?.panCard || '',
      passType: normalizePassType(gatePass?.passType || gatePass?.type),
      purpose: gatePass?.purpose || gatePass?.remarks || '',
      vehicleNumber: gatePass?.vehicleNumber || gatePass?.vehicleNo || '',
      driverName: gatePass?.driverName || '',
      department: gatePass?.department || '',
      costCentre: gatePass?.costCentre || '',
      items: gatePass?.items?.length > 0 
        ? gatePass.items.map(item => ({
            description: item.description || '',
            category: normalizeCategory(item.category),
            quantity: item.quantity || 1,
            uom: item.uom || item.um || 'Nos',
            returnable: item.returnable !== false,
            costCentre: item.costCentre || gatePass?.costCentre || '',
            remarks: item.remarks || ''
          }))
        : [{ description: '', category: 'On Cost Repair (OCR)', quantity: 1, uom: 'Nos', returnable: true, costCentre: gatePass?.costCentre || '', remarks: '' }]
    }
  });

  const passType = watch('passType');
  const vendorAddress = watch('vendorAddress');
  const vendorCity = watch('vendorCity');
  const vendorPincode = watch('vendorPincode');
  const vendorGstin = watch('vendorGstin');
  const vendorPanCard = watch('vendorPanCard');

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items'
  });

  useEffect(() => {
    const fetchLock = async () => {
      if (gatePass?._id) {
        try {
          const res = await gatePassService.getLockState(gatePass._id);
          if (res.success) {
            setLockState(res);
          }
        } catch (err) {
          console.warn('Unable to fetch gate pass lock state:', err);
        }
      }
    };
    fetchLock();
  }, [gatePass?._id]);

  const isApproved = gatePass?.approvalStatus === 'Approved';
  const isCancelled = gatePass?.gatePassStatus === 'CANCELLED';
  const isLocked = Boolean(lockState?.gatePassLocked) || isApproved || isCancelled;

  const renderItemBadge = (idx) => {
    const itemLock = lockState?.items?.[idx];
    if (isApproved) {
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
          <CheckCircle size={10} className="mr-1 text-emerald-700" /> APPROVED — READ ONLY
        </span>
      );
    }
    if (isCancelled) {
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800 border border-red-300">
          <Ban size={10} className="mr-1 text-red-700" /> CANCELLED — READ ONLY
        </span>
      );
    }
    if (!itemLock || (!itemLock.locked && !isLocked)) {
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          NOT PROCESSED — EDITABLE
        </span>
      );
    }
    if (itemLock.reason === 'FULLY_RETURNED') {
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
          <Lock size={10} className="mr-1 text-emerald-700" /> LOCKED — RETURN PROCESSED
        </span>
      );
    }
    if (itemLock.reason === 'PARTIALLY_RETURNED') {
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
          <Lock size={10} className="mr-1 text-amber-700" /> PARTIALLY RETURNED — LOCKED
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
        <Lock size={10} className="mr-1 text-slate-600" /> LOCKED ({itemLock.reason || 'TRANSACTION LOCKED'})
      </span>
    );
  };

  const onSubmit = async (data) => {
    if (isApproved || isCancelled) {
      toast.error('Approved or Cancelled Gate Passes cannot be edited.');
      return;
    }
    try {
      setIsSubmitting(true);
      const isReturnablePass = data.passType === 'Returnable';
      const payload = {
        ...data,
        updatedBy: user?.name || user?.username || 'Authorized Staff',
        updatedByDesignation: user?.designation || user?.roleName || '',
        items: data.items.map((item, index) => ({ 
          ...item, 
          serialNumber: index + 1,
          returnable: isReturnablePass || isCategoryReturnable(item.category) ? true : Boolean(item.returnable)
        }))
      };
      
      const res = await gatePassService.update(gatePass._id, payload);
      if (res.success) {
        toast.success(`Gate Pass ${gatePass.gatePassNumber} updated successfully.`);
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (error) {