import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Trash2, Plus, FileText, X, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import { gatePassService } from '../../services/gatePassService';
import GatePassPreviewModal from '../../components/gate-pass/GatePassPreviewModal';
import ItemDescriptionSelect from '../../components/common/ItemDescriptionSelect';
import VendorSelect from '../../components/common/VendorSelect';
import { useAuth } from '../../context/AuthContext';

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

const isCategoryReturnable = (category) => {
  if (!category) return true;
  const cat = String(category).trim().toLowerCase();
  return cat.includes('ocr') || cat.includes('on cost') || cat.includes('foc') || cat.includes('free of cost') || cat.includes('sample');
};

const AddGatePass = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdData, setCreatedData] = useState(null);
  const [autoGatePassNumber, setAutoGatePassNumber] = useState('');

  useEffect(() => {
    const fetchNextNumber = async () => {
      try {
        const res = await gatePassService.getNextNumber();
        const num = res?.gatePassNumber || res?.nextNumber || res?.nextPassNo || `GP-${Date.now().toString().slice(-5)}`;
        if (num) {
          setAutoGatePassNumber(num);
        }
      } catch (err) {
        console.warn('Failed to fetch next gate pass number:', err);
        setAutoGatePassNumber(`GP-${Date.now().toString().slice(-5)}`);
      }
    };
    fetchNextNumber();
  }, []);

  const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(gatePassSchema),
    defaultValues: {
      date: format(new Date(), 'yyyy-MM-dd'),
      companyName: '',
      passType: 'Returnable',
      purpose: '',
      vehicleNumber: '',
      driverName: '',
      department: '',
      costCentre: '',
      items: [{ description: '', category: 'On Cost Repair (OCR)', quantity: 1, uom: 'Nos', returnable: true, costCentre: '', remarks: '' }]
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

  const onSubmit = async (data) => {
    try {
      setIsSubmitting(true);
      const isReturnablePass = data.passType === 'Returnable';
      const payload = {
        ...data,
        gatePassNumber: autoGatePassNumber || `GP-${Date.now().toString().slice(-5)}`,
        passNumber: autoGatePassNumber || `GP-${Date.now().toString().slice(-5)}`,
        passNo: autoGatePassNumber || `GP-${Date.now().toString().slice(-5)}`,
        companyName: data.companyName,
        vendorName: data.companyName,
        partyName: data.companyName,
        createdBy: user?.name || user?.username || 'Authorized Staff',
        createdByDesignation: user?.designation || user?.roleName || '',
        items: data.items.map((item, index) => ({ 
          ...item, 
          serialNumber: index + 1,
          returnable: isReturnablePass || isCategoryReturnable(item.category) ? true : Boolean(item.returnable)
        }))
      };
      
      const res = await gatePassService.create(payload);
      if (res.success) {
        toast.success(`Gate Pass ${res.data.gatePassNumber || res.data.passNumber || autoGatePassNumber} created successfully.`);
        setCreatedData(res.data);
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Unable to create gate pass. Please try again.';
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="max-w-5xl mx-auto space-y-4 sm:space-y-6 min-w-0 max-w-full">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-brand-navy">Create Gate Pass</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">Create and issue a new material gate pass.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 sm:space-y-6 min-w-0 max-w-full">
          {/* Gate Pass Info */}
          <div className="bg-surface-card rounded-lg border border-border-subtle p-4 sm:p-6 shadow-sm min-w-0 max-w-full">
            <h2 className="text-sm sm:text-base font-semibold text-brand-navy mb-4 border-b border-border-subtle pb-2 flex items-center">
              <FileText size={18} className="mr-2 text-brand-denim flex-shrink-0" />
              Gate Pass Information
            </h2>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Gate Pass Number</label>
                <input
                  type="text"
                  disabled
                  value={autoGatePassNumber || 'Loading...'}
                  className="w-full px-3 py-2 bg-slate-100 border border-border-subtle rounded-md text-brand-navy font-bold text-sm cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date *</label>
                <input
                  type="date"
                  {...register('date')}
                  className="w-full px-3 py-2 bg-white border border-border-subtle rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-brand-denim"
                />
                {errors.date && <p className="text-danger text-xs mt-1">{errors.date.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">M/s. / Vendor / Company Name *</label>
                <VendorSelect
                  value={watch('companyName')}
                  onChange={(val) => setValue('companyName', val, { shouldValidate: true })}
                  onSelectVendor={(vendor) => {
                    if (vendor) {
                      setValue('vendorId', vendor._id || '');
                      setValue('vendorAddress', vendor.address || '');
                      setValue('vendorCity', vendor.city || '');
                      setValue('vendorPincode', vendor.pincode || '');
                      setValue('vendorGstin', vendor.gstin || '');
                      setValue('vendorPanCard', vendor.panCard || '');
                    }
                  }}
                  error={errors.companyName?.message}
                />
                {errors.companyName && <p className="text-danger text-xs mt-1">{errors.companyName.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Pass Type *</label>
                <select
                  {...register('passType')}
                  className="w-full px-3 py-2 bg-white border border-border-subtle rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-brand-denim"
                >
                  <option value="Returnable">Returnable</option>
                  <option value="Non-Returnable">Non-Returnable</option>
                </select>
                {errors.passType && <p className="text-danger text-xs mt-1">{errors.passType.message}</p>}
              </div>

              {/* Extended fields */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Purpose</label>
                <input
                  type="text"
                  placeholder="e.g. Repair / Testing"
                  {...register('purpose')}
                  className="w-full px-3 py-2 bg-white border border-border-subtle rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-brand-denim"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Vehicle No.</label>
                <input
                  type="text"
                  placeholder="e.g. GJ-01-AB-1234"
                  {...register('vehicleNumber')}
                  className="w-full px-3 py-2 bg-white border border-border-subtle rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-brand-denim"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Driver Name</label>
                <input
                  type="text"
                  placeholder="Driver name"
                  {...register('driverName')}
                  className="w-full px-3 py-2 bg-white border border-border-subtle rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-brand-denim"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Department</label>
                <input
                  type="text"
                  placeholder="e.g. Maintenance / Spinning"
                  {...register('department')}
                  className="w-full px-3 py-2 bg-white border border-border-subtle rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-brand-denim"