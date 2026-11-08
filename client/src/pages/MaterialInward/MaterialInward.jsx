import React, { useState, useMemo, useEffect } from 'react';
import { ArrowLeft, Save, Eye, RefreshCw, CheckCircle2, AlertTriangle, FileText, Calendar, Download, Printer, Edit2, Clock, Ban, Lock } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import GatePassSearch from '../../components/material-inward/GatePassSearch';
import GatePassSummary from '../../components/material-inward/GatePassSummary';
import ReturnableItemsTable from '../../components/material-inward/ReturnableItemsTable';
import InwardDetailsForm from '../../components/material-inward/InwardDetailsForm';
import InwardTotals from '../../components/material-inward/InwardTotals';
import MaterialInwardPreviewModal from '../../components/material-inward/MaterialInwardPreviewModal';
import InwardHistoryModal from '../../components/material-inward/InwardHistoryModal';
import ApproveInwardConfirmModal from '../../components/material-inward/ApproveInwardConfirmModal';
import EditInwardModal from '../../components/material-inward/EditInwardModal';
import { calculateInwardTotals, calculateLineItemGST, calculateDocumentTotals, formatINR } from '../../utils/gstCalculator';
import { safeFormatDate } from '../../utils/dateUtils';
import { createMaterialInward, fetchGatePassByNumber, getInwardHistoryByGatePass } from '../../services/materialInwardService';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const MaterialInward = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  // Search / Active Gate Pass State
  const [selectedGatePass, setSelectedGatePass] = useState(null);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [inwardHistory, setInwardHistory] = useState([]);
  const [approvingInward, setApprovingInward] = useState(null);
  const [editingInward, setEditingInward] = useState(null);

  // Form Details State
  const [inwardDetails, setInwardDetails] = useState({
    gateEntryNumber: '',
    inwardDate: new Date().toISOString().split('T')[0],
    challanInvoiceNumber: '',
    documentType: 'Challan',
    remarks: ''
  });

  // Items State array for items user is currently returning
  const [itemRows, setItemRows] = useState([]);
  
  // Tax Type State
  const [taxType, setTaxType] = useState('CGST_SGST');

  // UI state
  const [submitting, setSubmitting] = useState(false);
  const [createdInwardRecord, setCreatedInwardRecord] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  const loadHistoryForGatePass = async (gpNumber) => {
    if (!gpNumber) {
      setInwardHistory([]);
      return;
    }
    try {
      const res = await getInwardHistoryByGatePass(gpNumber);
      const list = res.data?.history || res.history || res.data || [];
      setInwardHistory(Array.isArray(list) ? list : []);
    } catch (err) {
      console.warn('Failed to load inward history section:', err);
      setInwardHistory([]);
    }
  };

  // Robust Universal Gate Pass Selection Handler
  const handleSelectGatePass = (inputData) => {
    if (!inputData) {
      setSelectedGatePass(null);
      setItemRows([]);
      setInwardHistory([]);
      return;
    }

    const payload = inputData.data ? inputData.data : inputData;
    const gpInfo = payload.gatePass ? payload.gatePass : payload;
    
    setSelectedGatePass(gpInfo);
    setCreatedInwardRecord(null);

    loadHistoryForGatePass(gpInfo.gatePassNumber || gpInfo._id);

    const rawReturnableItems = payload.returnableItems || payload.items || gpInfo.items || [];
    
    const mappedRows = rawReturnableItems.map((item, idx) => {
      const origQty = item.originalQuantity ?? item.quantity ?? 0;
      const prevRec = item.previouslyReceivedQuantity ?? item.receivedQuantitySoFar ?? item.receivedQuantity ?? 0;
      const pending = item.pendingQuantity ?? Math.max(0, origQty - prevRec);
      const catStr = String(item.category || '');
      const isOnCost = catStr.includes('On Cost Repair') || catStr.includes('OCR');

      return {
        originalItemId: item._id || `item-${idx}`,
        serialNumber: item.serialNumber || (idx + 1),
        description: item.description || '',
        category: item.category || '',
        originalQuantity: origQty,
        previouslyReceivedQuantity: prevRec,
        pendingQuantity: pending,
        unit: item.uom || item.unit || 'Nos',
        receiveQty: 0,
        rate: Number(item.rate) || 0,
        gstPercentage: 18,
        gstType: taxType || 'CGST_SGST'
      };
    });

    setItemRows(mappedRows);
  };

  // Search Gate Pass Handler
  const handleSearchGatePass = async (gpNumber) => {
    if (!gpNumber || !gpNumber.trim()) return;
    try {
      setLoadingSearch(true);
      const res = await fetchGatePassByNumber(gpNumber.trim());
      if (res.success && res.data) {
        handleSelectGatePass(res.data);
        const passNo = res.data.gatePass?.gatePassNumber || res.data.gatePassNumber || gpNumber;
        toast.success(`Gate Pass ${passNo} loaded successfully!`);
      } else {
        toast.error(res.message || 'Gate Pass not found.');
      }
    } catch (err) {
      console.error('Fetch Gate Pass Error:', err);
      toast.error(err.response?.data?.message || err.message || `Failed to fetch Gate Pass "${gpNumber}"`);
    } finally {
      setLoadingSearch(false);
    }
  };

  // Auto-load Gate Pass if passed via navigation state or URL query
  useEffect(() => {
    const passedNumber =
      location.state?.gatePassNumber ||
      new URLSearchParams(location.search).get('gp') ||
      new URLSearchParams(location.search).get('gatePassNumber');
    if (passedNumber) {
      handleSearchGatePass(passedNumber);
    }
  }, [location.state, location.search]);

  // Handle individual item row updates
  const handleItemChange = (index, field, value) => {
    setItemRows(prev => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [field]: value
      };
      return updated;
    });
  };

  // Live Totals calculation
  const totals = useMemo(() => {
    return calculateInwardTotals(itemRows, taxType);
  }, [itemRows, taxType]);

  // Validation before submit
  const validateForm = () => {
    if (!selectedGatePass) {
      toast.error('Please select a Returnable Gate Pass.');
      return false;
    }

    if (selectedGatePass.gatePassStatus === 'CANCELLED' || selectedGatePass.status === 'cancelled') {
      toast.error(`Gate Pass ${selectedGatePass.gatePassNumber} is cancelled. Material Inward process cannot continue.`);
      return false;
    }

    if (selectedGatePass.approvalStatus === 'Pending') {
      toast.error(`Gate Pass ${selectedGatePass.gatePassNumber} is pending approval. Please approve it first.`);
      return false;
    }

    if (!inwardDetails.gateEntryNumber.trim()) {
      toast.error('Gate Entry Number is required.');
      return false;
    }

    if (!inwardDetails.challanInvoiceNumber.trim()) {
      toast.error('Challan / Invoice Number is required.');
      return false;
    }

    const activeItems = itemRows.filter(r => Number(r.receiveQty) > 0);
    if (activeItems.length === 0) {
      toast.error('At least one item must have a Receive Quantity greater than 0.');
      return false;
    }

    for (const item of activeItems) {
      if (Number(item.receiveQty) > item.pendingQuantity) {
        toast.error(`Receive Quantity for "${item.description}" exceeds pending quantity (${item.pendingQuantity}).`);
        return false;
      }
    }

    return true;
  };

  // Handle Form Submission
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!validateForm()) return;

    try {
      setSubmitting(true);

      const activeItems = itemRows
        .filter(r => Number(r.receiveQty) > 0)
        .map(r => {
          const recQty = Number(r.receiveQty);
          const rateVal = Number(r.rate) || 0;
          const gstPerc = Number(r.gstPercentage) || 0;
          const gstCalc = calculateLineItemGST({
            receivedQuantity: recQty,
            rate: rateVal,
            gstType: r.gstType || taxType || 'CGST_SGST',
            gstPercentage: gstPerc
          });

          return {
            originalItemId: r.originalItemId,
            serialNumber: r.serialNumber,
            description: r.description,
            category: r.category || '',
            originalQuantity: r.originalQuantity,
            receivedQuantity: recQty,
            unit: r.unit,
            rate: rateVal,
            gstPercentage: gstPerc,
            gstType: r.gstType || taxType || 'CGST_SGST',
            taxableAmount: gstCalc.taxableAmount,
            cgstPercentage: gstCalc.cgstPercentage,
            sgstPercentage: gstCalc.sgstPercentage,
            igstPercentage: gstCalc.igstPercentage,
            cgstAmount: gstCalc.cgstAmount,
            sgstAmount: gstCalc.sgstAmount,
            igstAmount: gstCalc.igstAmount,
            gstAmount: gstCalc.gstAmount,
            totalAmount: gstCalc.totalAmount
          };
        });

      const docTotals = calculateDocumentTotals(activeItems);

      const payload = {
        gatePassId: selectedGatePass._id,
        gatePassNumber: selectedGatePass.gatePassNumber,
        gateEntryNumber: inwardDetails.gateEntryNumber,
        inwardDate: inwardDetails.inwardDate,
        challanInvoiceNumber: inwardDetails.challanInvoiceNumber,
        documentType: inwardDetails.documentType,
        partyName: selectedGatePass.partyName || selectedGatePass.companyName,
        taxType,
        remarks: inwardDetails.remarks,
        items: activeItems,
        subtotal: docTotals.subtotal,
        totalTaxAmount: docTotals.totalGst,
        taxAmount: docTotals.totalGst,
        totalCgst: docTotals.totalCgst,
        totalSgst: docTotals.totalSgst,
        totalIgst: docTotals.totalIgst,
        grandTotal: docTotals.grandTotal,
        totalReceivedQty: docTotals.totalReceivedQty,
        createdBy: user?.name || user?.username || 'Store Executive',
        createdByDesignation: user?.designation || user?.roleName || ''
      };

      const res = await createMaterialInward(payload);
      const inwardRecord = res.data?.materialInward || res.data;

      toast.success(`Material Inward ${inwardRecord.inwardNumber || 'Voucher'} recorded successfully!`);
      setCreatedInwardRecord(inwardRecord);
      setShowPreviewModal(true);

      const gpNum = selectedGatePass.gatePassNumber || selectedGatePass._id;

      // Refresh history section
      await loadHistoryForGatePass(gpNum);

      // Refresh the selected gate pass so updated pending quantities are displayed
      if (gpNum) {
        try {
          const freshRes = await fetchGatePassByNumber(gpNum);
          if (freshRes.success && freshRes.data) {
            handleSelectGatePass(freshRes.data);
          }
        } catch (fetchErr) {
          console.warn('Failed to refresh gate pass after inward:', fetchErr);
        }
      }

      setInwardDetails({
        gateEntryNumber: '',
        inwardDate: new Date().toISOString().split('T')[0],
        challanInvoiceNumber: '',
        documentType: 'Challan',
        remarks: ''
      });

    } catch (err) {
      console.error('Material Inward Error:', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to record Material Inward.');
    } finally {
      setSubmitting(false);