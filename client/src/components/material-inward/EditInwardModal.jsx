import React, { useState } from 'react';
import { X, Edit3, Save, AlertTriangle, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { updateMaterialInward } from '../../services/materialInwardService';
import { formatINR } from '../../utils/gstCalculator';
import { useAuth } from '../../context/AuthContext';

const EditInwardModal = ({ inward, onClose, onSuccess }) => {
  const { user } = useAuth();
  const [gateEntryNumber, setGateEntryNumber] = useState(inward?.gateEntryNumber || '');
  const [inwardDate, setInwardDate] = useState(
    inward?.inwardDate ? new Date(inward.inwardDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
  );
  const [challanInvoiceNumber, setChallanInvoiceNumber] = useState(inward?.challanInvoiceNumber || '');
  const [documentType, setDocumentType] = useState(inward?.documentType || 'Challan');
  const [remarks, setRemarks] = useState(inward?.remarks || '');

  // Item rows state
  const [items, setItems] = useState(
    (inward?.items || []).map(item => ({
      _id: item._id,
      gatePassItemId: item.gatePassItemId,
      serialNumber: item.serialNumber,
      description: item.description,
      category: item.category || item.gatePassItemId?.category || '',
      originalQuantity: item.originalQuantity || 0,
      previouslyReceivedQuantity: item.previouslyReceivedQuantity || 0,
      pendingQuantityBefore: item.pendingQuantityBefore || (item.originalQuantity || 0) - (item.previouslyReceivedQuantity || 0),
      receivedQuantity: item.receivedQuantity || 0,
      unit: item.unit || 'Nos',
      rate: item.rate || 0,
      gstPercentage: item.gstPercentage || 18,
      gstType: item.gstType || 'CGST_SGST',
      remarks: item.remarks || ''
    }))
  );

  const [submitting, setSubmitting] = useState(false);

  const handleItemChange = (index, field, value) => {
    setItems(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const isApproved = String(inward?.status || '').toUpperCase() === 'APPROVED' || Boolean(inward?.approvedAt) || inward?.isApproved === true;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isApproved) {
      toast.error('Approved Material Inward receipts are audit-locked and cannot be modified.');
      onClose();
      return;
    }
    if (!gateEntryNumber.trim()) {
      toast.error('Gate Entry Number is required.');
      return;
    }
    if (!challanInvoiceNumber.trim()) {
      toast.error('Challan / Invoice Number is required.');
      return;
    }

    const activeItems = items.filter(it => Number(it.receivedQuantity) > 0);
    if (activeItems.length === 0) {
      toast.error('At least one item must have a received quantity greater than 0.');
      return;
    }

    for (const item of activeItems) {
      if (Number(item.receivedQuantity) > item.pendingQuantityBefore) {
        toast.error(`Receive quantity for "${item.description}" cannot exceed pending quantity (${item.pendingQuantityBefore}).`);
        return;
      }
    }

    try {
      setSubmitting(true);
      const payload = {
        updatedBy: user?.name || user?.username || 'Store Executive',
        updatedByDesignation: user?.designation || user?.roleName || '',
        gateEntryNumber: gateEntryNumber.trim(),
        inwardDate,
        challanInvoiceNumber: challanInvoiceNumber.trim(),
        documentType,
        remarks: remarks.trim(),
        items: (() => {
          let calcSub = 0;
          let calcTx = 0;
          let calcGrd = 0;
          const mapped = activeItems.map(it => {
            const recQty = Number(it.receivedQuantity);
            const rateVal = Number(it.rate) || 0;
            const gstPerc = Number(it.gstPercentage) || 18;
            const taxable = Math.round(recQty * rateVal * 100) / 100;
            const gstAmt = Math.round((taxable * gstPerc / 100) * 100) / 100;
            const totalAmt = Math.round((taxable + gstAmt) * 100) / 100;
            calcSub += taxable;
            calcTx += gstAmt;
            calcGrd += totalAmt;
            return {
              gatePassItemId: it.gatePassItemId,
              serialNumber: it.serialNumber,
              description: it.description,
              category: it.category || '',
              originalQuantity: Number(it.originalQuantity || 0),
              receivedQuantity: recQty,
              unit: it.unit,
              rate: rateVal,
              gstPercentage: gstPerc,
              gstType: it.gstType || 'CGST_SGST',
              taxableAmount: taxable,
              gstAmount: gstAmt,
              totalAmount: totalAmt,
              remarks: it.remarks || ''
            };
          });
          return mapped;
        })()
      };

      let subtotal = 0;
      let taxAmount = 0;
      let grandTotal = 0;
      payload.items.forEach(it => {
        subtotal += it.taxableAmount || 0;
        taxAmount += it.gstAmount || 0;
        grandTotal += it.totalAmount || 0;
      });
      payload.subtotal = Math.round(subtotal * 100) / 100;
      payload.taxAmount = Math.round(taxAmount * 100) / 100;
      payload.grandTotal = Math.round(grandTotal * 100) / 100;

      const res = await updateMaterialInward(inward._id || inward.inwardNumber, payload);
      if (res.success || res.data) {
        toast.success(`Material Inward ${inward.inwardNumber} updated successfully!`);
        if (onSuccess) onSuccess(res.data || res);
        onClose();
      }
    } catch (err) {
      console.error('Update Inward Error:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to update Material Inward receipt.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto" onClick={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}>
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden my-auto animate-scaleIn">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <Edit3 size={20} className="text-brand-denim" />
            <h3 className="font-bold text-brand-navy text-base sm:text-lg">
              Edit Material Inward Receipt — {inward?.inwardNumber}
            </h3>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-5 flex-1 min-w-0">
          {inward?.status === 'Approved' && (
            <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 flex items-center gap-2.5 text-amber-900 text-xs font-semibold">
              <Lock size={16} className="text-amber-700 flex-shrink-0" />
              This receipt is Approved and locked. Changes cannot be saved.
            </div>