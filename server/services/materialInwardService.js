const mongoose = require('mongoose');
const GatePass = require('../models/GatePass');
const MaterialInward = require('../models/MaterialInward');
const GatePassAudit = require('../models/GatePassAudit');
const { calculateGatePassReturnStatus, calculateItemReturnStatus } = require('../utils/returnCalculator');
const { calculateLineItemGST, calculateDocumentTotals } = require('../utils/gstCalculator');

// Mock data store for offline/demo fallback mode
let mockInwards = [];
let mockInwardCounter = 0;

const isDbConnected = () => mongoose.connection.readyState === 1;

const combineDateWithCurrentTime = (dateInput) => {
  const now = new Date();
  if (!dateInput) return now;
  if (typeof dateInput === 'string' && dateInput.includes('-')) {
    const parts = dateInput.split('T')[0].split('-').map(Number);
    if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
      const d = new Date();
      d.setFullYear(parts[0], parts[1] - 1, parts[2]);
      return d;
    }
  }
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return now;
  d.setHours(now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds());
  return d;
};

const generateInwardNumber = async () => {
  const year = new Date().getFullYear();
  const prefix = `MI-${year}-`;

  if (isDbConnected()) {
    const lastInward = await MaterialInward.findOne({ inwardNumber: new RegExp(`^${prefix}`) })
      .sort({ createdAt: -1 })
      .exec();

    if (lastInward) {
      const lastNum = parseInt(lastInward.inwardNumber.split('-')[2], 10);
      return `${prefix}${(lastNum + 1).toString().padStart(4, '0')}`;
    }
    return `${prefix}0001`;
  } else {
    mockInwardCounter++;
    return `${prefix}${mockInwardCounter.toString().padStart(4, '0')}`;
  }
};

const fetchGatePassForInward = async (gatePassNumber) => {
  let gatePass = null;

  if (isDbConnected()) {
    const trimmed = gatePassNumber.trim();
    gatePass = await GatePass.findOne({
      $or: [
        { gatePassNumber: trimmed },
        { gatePassNumber: { $regex: new RegExp(`^${trimmed}$`, 'i') } }
      ]
    });
  } else {
    const gatePassService = require('./gatePassService');
    const passes = await gatePassService.getGatePasses();
    gatePass = passes.find(gp => gp.gatePassNumber.toLowerCase() === gatePassNumber.trim().toLowerCase());
  }

  if (!gatePass) {
    throw new Error(`Gate Pass "${gatePassNumber}" not found.`);
  }

  if (gatePass.status === 'cancelled' || gatePass.gatePassStatus === 'CANCELLED') {
    throw new Error(`Gate Pass ${gatePass.gatePassNumber} has been cancelled.`);
  }

  if (gatePass.approvalStatus === 'Pending') {
    throw new Error(`Gate Pass ${gatePass.gatePassNumber} is pending approval. Material Inward can only be processed after the Gate Pass is approved.`);
  }

  // Filter returnable items (if passType is Returnable, treat all items as returnable unless explicitly returnable: false)
  const isReturnablePass = (gatePass.passType || gatePass.gatePassType || 'Returnable') === 'Returnable';
  const rawItems = gatePass.items || [];
  
  const returnableItems = rawItems
    .filter(item => item.returnable !== false || isReturnablePass)
    .map(item => {
      const origQty = Number(item.quantity) || 0;
      const prevRec = Number(item.receivedQuantity) || 0;
      const pending = Math.max(0, origQty - prevRec);
      return {
        _id: item._id,
        serialNumber: item.serialNumber,
        description: item.description,
        category: item.category,
        uom: item.uom || item.unit || 'Nos',
        originalQuantity: origQty,
        previouslyReceivedQuantity: prevRec,
        pendingQuantity: pending,
        returnable: true,
        itemReturnStatus: item.itemReturnStatus || calculateItemReturnStatus(origQty, prevRec)
      };
    });

  if (returnableItems.length === 0) {
    throw new Error(`Gate Pass ${gatePass.gatePassNumber} does not contain any returnable material items.`);
  }

  const allItemsDone = returnableItems.length > 0 && returnableItems.every(it => (Number(it.pendingQuantity) || 0) <= 0);
  const isClosed = gatePass.gatePassStatus === 'CLOSED' || gatePass.returnStatus === 'FULLY_RETURNED' || allItemsDone;

  return {
    gatePass: {
      _id: gatePass._id,
      gatePassNumber: gatePass.gatePassNumber,
      date: gatePass.date,
      companyName: gatePass.companyName,
      passType: gatePass.passType,
      gatePassType: gatePass.gatePassType || gatePass.passType,
      purpose: gatePass.purpose || '',
      vehicleNumber: gatePass.vehicleNumber || '',
      driverName: gatePass.driverName || '',
      department: gatePass.department || '',
      status: gatePass.status,
      gatePassStatus: gatePass.gatePassStatus || (isClosed ? 'CLOSED' : 'OPEN'),
      returnStatus: gatePass.returnStatus || (isClosed ? 'FULLY_RETURNED' : 'PENDING'),
      approvalStatus: gatePass.approvalStatus || 'Approved',
      approvedBy: gatePass.approvedBy || '',
      approvedAt: gatePass.approvedAt || null,
      approvedByDesignation: gatePass.approvedByDesignation || '',
      vendorAddress: gatePass.vendorAddress || '',
      vendorGstin: gatePass.vendorGstin || '',
      items: gatePass.items || []
    },
    returnableItems,
    isClosed
  };
};

const createMaterialInward = async (data) => {
  const {
    gatePassId,
    gateEntryNumber,
    inwardDate,
    documentType,
    challanInvoiceNumber,
    items: inputItems = [],
    remarks = '',
    createdBy = 'Admin',
    createdByDesignation = ''
  } = data;

  if (!gatePassId) throw new Error('Gate Pass ID is required.');
  if (!gateEntryNumber) throw new Error('Gate Entry No. is required.');
  if (!inwardDate) throw new Error('Inward Date is required.');
  if (!challanInvoiceNumber) throw new Error('Challan/Invoice No. is required.');
  if (!inputItems || inputItems.length === 0) throw new Error('Please enter at least one received quantity.');

  let gatePass = null;
  if (isDbConnected()) {
    gatePass = await GatePass.findById(gatePassId);
  } else {
    const gatePassService = require('./gatePassService');
    gatePass = await gatePassService.getGatePassById(gatePassId);
  }

  if (!gatePass) throw new Error('Gate Pass not found.');
  if (gatePass.status === 'cancelled' || gatePass.gatePassStatus === 'CANCELLED') {
    throw new Error('Gate Pass is cancelled.');
  }
  if (gatePass.approvalStatus === 'Pending') {
    throw new Error(`Gate Pass ${gatePass.gatePassNumber} is pending approval. Material Inward can only be processed after the Gate Pass is approved.`);
  }
  if (gatePass.gatePassStatus === 'CLOSED' || gatePass.returnStatus === 'FULLY_RETURNED') {
    throw new Error('Gate Pass is already closed.');
  }

  const inwardNumber = await generateInwardNumber();
  const finalInwardDate = combineDateWithCurrentTime(inwardDate);
  const processedInwardItems = [];
  let atLeastOneValidItem = false;

  for (const inputItem of inputItems) {
    const receiveQty = Number(inputItem.receivedQuantity) || 0;
    if (receiveQty <= 0) continue; // Skip zero-quantity rows

    // Locate corresponding Gate Pass item
    const gpItem = (gatePass.items || []).find(it => it._id?.toString() === inputItem.gatePassItemId?.toString() || it.serialNumber === inputItem.serialNumber);
    if (!gpItem) continue;

    const origQty = Number(gpItem.quantity) || 0;
    const prevReceived = Number(gpItem.receivedQuantity) || 0;
    const pendingBefore = Math.max(0, origQty - prevReceived);

    if (receiveQty > pendingBefore) {
      throw new Error(`Receive quantity (${receiveQty}) cannot exceed the pending quantity (${pendingBefore}) for item "${gpItem.description}".`);
    }

    atLeastOneValidItem = true;

    const effectiveRate = Number(inputItem.rate) || 0;

    // Calculate GST & Amounts
    const gstCalc = calculateLineItemGST({
      receivedQuantity: receiveQty,
      rate: effectiveRate,
      gstType: inputItem.gstType || 'CGST_SGST',
      gstPercentage: inputItem.gstPercentage || 18
    });

    processedInwardItems.push({
      gatePassItemId: gpItem._id,
      serialNumber: gpItem.serialNumber,
      description: gpItem.description,
      category: gpItem.category || inputItem.category || '',
      originalQuantity: origQty,
      previouslyReceivedQuantity: prevReceived,
      pendingQuantityBefore: pendingBefore,
      receivedQuantity: receiveQty,
      unit: gpItem.uom || inputItem.unit || 'Nos',
      rate: effectiveRate,
      taxableAmount: gstCalc.taxableAmount,
      gstType: gstCalc.gstType,
      gstPercentage: gstCalc.gstPercentage,
      cgstPercentage: gstCalc.cgstPercentage,
      sgstPercentage: gstCalc.sgstPercentage,
      igstPercentage: gstCalc.igstPercentage,
      cgstAmount: gstCalc.cgstAmount,
      sgstAmount: gstCalc.sgstAmount,
      igstAmount: gstCalc.igstAmount,
      gstAmount: gstCalc.gstAmount,
      totalAmount: gstCalc.totalAmount,
      inwardDate: finalInwardDate,
      inwardNumber,
      challanInvoiceNumber,
      gateEntryNumber,
      remarks: inputItem.remarks || ''
    });

    // Update running receivedQuantity on Gate Pass item
    gpItem.receivedQuantity = prevReceived + receiveQty;
    gpItem.itemReturnStatus = calculateItemReturnStatus(origQty, gpItem.receivedQuantity);
  }

  if (!atLeastOneValidItem || processedInwardItems.length === 0) {
    throw new Error('Please enter at least one received quantity greater than 0.');
  }

  // Calculate Document Totals
  const docTotals = calculateDocumentTotals(processedInwardItems);

  // Recalculate Gate Pass return status
  const statusDerivation = calculateGatePassReturnStatus(gatePass.items);
  gatePass.returnStatus = statusDerivation.returnStatus;
  gatePass.gatePassStatus = statusDerivation.gatePassStatus;
  if (statusDerivation.gatePassStatus === 'CLOSED') {
    gatePass.status = 'closed';
  }

  const inwardPayload = {
    inwardNumber,
    gatePassId: gatePass._id,
    gatePassNumber: gatePass.gatePassNumber,
    gateEntryNumber,
    inwardDate: finalInwardDate,
    documentType: documentType || 'Challan',
    challanInvoiceNumber,
    vendorId: gatePass.vendorId?._id || gatePass.vendorId || null,
    partyName: gatePass.companyName,
    vendorAddress: gatePass.vendorAddress || gatePass.vendorId?.address || '',
    vendorCity: gatePass.vendorCity || gatePass.vendorId?.city || '',
    vendorPincode: gatePass.vendorPincode || gatePass.vendorId?.pincode || '',
    vendorGstin: gatePass.vendorGstin || gatePass.vendorId?.gstin || '',
    vendorPanCard: gatePass.vendorPanCard || gatePass.vendorId?.panCard || '',
    items: processedInwardItems,
    subtotal: docTotals.subtotal,
    totalCgst: docTotals.totalCgst,
    totalSgst: docTotals.totalSgst,
    totalIgst: docTotals.totalIgst,
    totalGst: docTotals.totalGst,
    grandTotal: docTotals.grandTotal,
    remarks,
    createdBy: createdBy || 'Admin',
    createdByDesignation: createdByDesignation || ''
  };

  let savedInward = null;

  if (isDbConnected()) {
    const newInward = new MaterialInward(inwardPayload);
    savedInward = await newInward.save();

    await gatePass.save();

    // Log Audit
    const audit = new GatePassAudit({
      gatePassId: gatePass._id,
      inwardId: savedInward._id,
      performedBy: 'Admin',
      action: statusDerivation.gatePassStatus === 'CLOSED' ? 'GATE_PASS_CLOSED_BY_INWARD' : 'MATERIAL_INWARD_CREATED',
      metadata: {
        inwardNumber,
        returnStatus: gatePass.returnStatus,
        gatePassStatus: gatePass.gatePassStatus,
        grandTotal: docTotals.grandTotal
      }
    });
    await audit.save();
  } else {
    savedInward = {
      ...inwardPayload,
      _id: `mock-inward-${Date.now()}`,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    mockInwards.push(savedInward);
  }

  return {
    materialInward: savedInward,
    gatePass: {
      _id: gatePass._id,
      gatePassNumber: gatePass.gatePassNumber,
      returnStatus: gatePass.returnStatus,
      gatePassStatus: gatePass.gatePassStatus,
    },
    returnStatus: gatePass.returnStatus,
    gatePassStatus: gatePass.gatePassStatus,
    message: gatePass.gatePassStatus === 'CLOSED' 
      ? 'Material inward saved successfully. All returnable material received. Gate Pass closed.'
      : 'Material inward saved successfully. Gate Pass is partially returned.'
  };
};

const getMaterialInwardById = async (id) => {
  if (!id) return null;
  if (id.startsWith('consolidated-')) {
    const gpNum = id.replace('consolidated-', '');
    return await getConsolidatedInwardByGatePass(gpNum);
  }
  if (isDbConnected()) {
    if (mongoose.Types.ObjectId.isValid(id)) {
      const found = await MaterialInward.findById(id).populate('vendorId');
      if (found) return found;
    }
    const foundByNum = await MaterialInward.findOne({ inwardNumber: id.trim() }).populate('vendorId');
    if (foundByNum) return foundByNum;
  }
  return mockInwards.find(mi => mi._id === id || mi.inwardNumber === id);
};

const getInwardHistory = async (gatePassNumber) => {
  if (isDbConnected()) {
    return await MaterialInward.find({ gatePassNumber: gatePassNumber.trim() }).populate('vendorId').sort({ createdAt: -1 });
  } else {
    return mockInwards
      .filter(mi => mi.gatePassNumber.toLowerCase() === gatePassNumber.trim().toLowerCase())
      .sort((a, b) => b.createdAt - a.createdAt);
  }
};

const getConsolidatedInwardByGatePass = async (gatePassIdentifier) => {
  let gatePass = null;
  const gatePassService = require('./gatePassService');
  gatePass = await gatePassService.getGatePassById(gatePassIdentifier);

  const gatePassNum = gatePass ? gatePass.gatePassNumber : gatePassIdentifier;
  const history = await getInwardHistory(gatePassNum);

  if (!history || history.length === 0) {
    if (gatePass) {
      return {
        _id: `consolidated-${gatePass.gatePassNumber}`,
        inwardNumber: `MI-CONSOLIDATED-${gatePass.gatePassNumber}`,
        gatePassId: gatePass._id,
        gatePassNumber: gatePass.gatePassNumber,
        gateEntryNumber: 'CONSOLIDATED',
        inwardDate: gatePass.date || new Date(),
        documentType: 'Consolidated Receipt',
        challanInvoiceNumber: 'No Inwards Yet',
        partyName: gatePass.companyName || gatePass.partyName,
        items: [],
        subtotal: 0,
        totalCgst: 0,
        totalSgst: 0,
        totalIgst: 0,
        totalGst: 0,
        grandTotal: 0,
        remarks: 'No material inward records logged yet.',
        createdBy: 'Admin',
        isConsolidated: true,
        inwardCount: 0,
        gatePassStatus: gatePass.gatePassStatus || gatePass.status,
        returnStatus: gatePass.returnStatus
      };
    }
    throw new Error(`No material inward records found for Gate Pass ${gatePassIdentifier}.`);
  }

  // Flatten all items across all inward history records
  const allItems = [];
  let subtotal = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalIgst = 0;
  let totalGst = 0;
  let grandTotal = 0;
  const remarksList = [];

  let srNo = 1;
  const sortedHistory = [...history].sort((a, b) => new Date(a.inwardDate || a.createdAt) - new Date(b.inwardDate || b.createdAt));

  for (const inv of sortedHistory) {
    if (inv.remarks) remarksList.push(`${inv.inwardNumber}: ${inv.remarks}`);
    for (const item of (inv.items || [])) {
      const itemTaxable = Number(item.taxableAmount) || (Number(item.receivedQuantity || 0) * Number(item.rate || 0));
      const itemGst = Number(item.gstAmount) || 0;
      const itemTotal = Number(item.totalAmount) || (itemTaxable + itemGst);

      allItems.push({
        ...(item.toObject ? item.toObject() : item),
        serialNumber: srNo++,
        inwardDate: item.inwardDate || inv.inwardDate || inv.createdAt,
        inwardNumber: item.inwardNumber || inv.inwardNumber,
        challanInvoiceNumber: item.challanInvoiceNumber || inv.challanInvoiceNumber,
        gateEntryNumber: item.gateEntryNumber || inv.gateEntryNumber,
        taxableAmount: itemTaxable,
        gstAmount: itemGst,
        totalAmount: itemTotal
      });
    }
    subtotal += Number(inv.subtotal || 0);
    totalCgst += Number(inv.totalCgst || 0);
    totalSgst += Number(inv.totalSgst || 0);
    totalIgst += Number(inv.totalIgst || 0);
    totalGst += Number(inv.totalGst || 0);
    grandTotal += Number(inv.grandTotal || 0);
  }

  const latestInward = sortedHistory[sortedHistory.length - 1];

  return {
    _id: `consolidated-${gatePassNum}`,
    inwardNumber: `MI-CONSOLIDATED-${gatePassNum}`,
    gatePassId: gatePass ? gatePass._id : latestInward.gatePassId,
    gatePassNumber: gatePassNum,
    gateEntryNumber: latestInward.gateEntryNumber || 'CONSOLIDATED',
    inwardDate: latestInward.inwardDate || latestInward.createdAt,
    documentType: 'Consolidated Receipt',
    challanInvoiceNumber: `CONSOLIDATED (${sortedHistory.length} Inward Vouchers)`,
    partyName: (gatePass ? gatePass.companyName || gatePass.partyName : null) || latestInward.partyName,
    vendorAddress: (gatePass ? (gatePass.vendorAddress || gatePass.vendorId?.address) : null) || latestInward.vendorAddress || latestInward.vendorId?.address,
    vendorCity: (gatePass ? (gatePass.vendorCity || gatePass.vendorId?.city) : null) || latestInward.vendorCity || latestInward.vendorId?.city,
    vendorPincode: (gatePass ? (gatePass.vendorPincode || gatePass.vendorId?.pincode) : null) || latestInward.vendorPincode || latestInward.vendorId?.pincode,
    vendorGstin: (gatePass ? (gatePass.vendorGstin || gatePass.vendorId?.gstin) : null) || latestInward.vendorGstin || latestInward.vendorId?.gstin,
    vendorPanCard: (gatePass ? (gatePass.vendorPanCard || gatePass.vendorId?.panCard) : null) || latestInward.vendorPanCard || latestInward.vendorId?.panCard,
    items: allItems,
    subtotal,
    totalCgst,
    totalSgst,
    totalIgst,
    totalGst,
    grandTotal,
    remarks: remarksList.join(' | ') || 'Consolidated Material Inward Receipt across all returns.',
    createdBy: latestInward.createdBy || 'Admin',
    isConsolidated: true,
    inwardCount: sortedHistory.length,
    gatePassStatus: gatePass ? (gatePass.gatePassStatus || gatePass.status) : 'CLOSED',
    returnStatus: gatePass ? gatePass.returnStatus : 'FULLY_RETURNED'
  };
};

const approveMaterialInward = async (id, { approvedBy = 'Admin', approvedByDesignation = '' } = {}) => {
  let inward = null;
  if (isDbConnected()) {
    if (mongoose.Types.ObjectId.isValid(id)) {
      inward = await MaterialInward.findById(id);
    }
    if (!inward) {
      inward = await MaterialInward.findOne({ inwardNumber: id.trim() });
    }
  } else {
    inward = mockInwards.find(mi => mi._id === id || mi.inwardNumber === id);
  }

  if (!inward) throw new Error('Material Inward receipt not found.');
  if (inward.status === 'Approved') throw new Error('This Material Inward receipt is already approved.');

  inward.status = 'Approved';
  inward.approvedAt = new Date();
  inward.approvedBy = approvedBy;
  inward.approvedByDesignation = approvedByDesignation;

  if (isDbConnected()) {
    await inward.save();

    const audit = new GatePassAudit({
      gatePassId: inward.gatePassId,
      inwardId: inward._id,
      performedBy: approvedBy,
      action: 'MATERIAL_INWARD_APPROVED',
      metadata: {
        inwardNumber: inward.inwardNumber,
        grandTotal: inward.grandTotal
      }
    });
    await audit.save();
  }

  return inward;
};

const updateMaterialInward = async (id, data) => {
  let inward = null;
  if (isDbConnected()) {
    if (mongoose.Types.ObjectId.isValid(id)) {
      inward = await MaterialInward.findById(id);
    }
    if (!inward) {
      inward = await MaterialInward.findOne({ inwardNumber: id.trim() });
    }
  } else {
    inward = mockInwards.find(mi => mi._id === id || mi.inwardNumber === id);
  }

  if (!inward) throw new Error('Material Inward receipt not found.');
  if (inward.status === 'Approved') throw new Error('Approved Material Inward receipts cannot be edited.');

  let gatePass = null;
  if (isDbConnected()) {
    gatePass = await GatePass.findById(inward.gatePassId);
  } else {
    const gatePassService = require('./gatePassService');
    gatePass = await gatePassService.getGatePassById(inward.gatePassId);
  }

  if (!gatePass) throw new Error('Associated Gate Pass not found.');

  if (data.updatedBy) inward.updatedBy = data.updatedBy;
  if (data.updatedByDesignation) inward.updatedByDesignation = data.updatedByDesignation;
  if (data.gateEntryNumber) inward.gateEntryNumber = data.gateEntryNumber.trim();
  if (data.inwardDate) inward.inwardDate = combineDateWithCurrentTime(data.inwardDate);
  if (data.challanInvoiceNumber) inward.challanInvoiceNumber = data.challanInvoiceNumber.trim();
  if (data.documentType) inward.documentType = data.documentType;
  if (typeof data.remarks === 'string') inward.remarks = data.remarks;

  if (Array.isArray(data.items) && data.items.length > 0) {
    for (const oldItem of inward.items) {
      const gpItem = (gatePass.items || []).find(it => it._id?.toString() === oldItem.gatePassItemId?.toString() || it.serialNumber === oldItem.serialNumber);
      if (gpItem) {
        gpItem.receivedQuantity = Math.max(0, (gpItem.receivedQuantity || 0) - (oldItem.receivedQuantity || 0));
        gpItem.itemReturnStatus = calculateItemReturnStatus(gpItem.quantity || 0, gpItem.receivedQuantity);
      }
    }

    const updatedInwardItems = [];
    for (const inputItem of data.items) {
      const receiveQty = Number(inputItem.receivedQuantity) || 0;
      if (receiveQty <= 0) continue;

      const gpItem = (gatePass.items || []).find(it => it._id?.toString() === inputItem.gatePassItemId?.toString() || it.serialNumber === inputItem.serialNumber);
      if (!gpItem) continue;

      const origQty = Number(gpItem.quantity) || 0;
      const currentPrevReceived = Number(gpItem.receivedQuantity) || 0;
      const pendingAvailable = Math.max(0, origQty - currentPrevReceived);

      if (receiveQty > pendingAvailable) {
        throw new Error(`Receive quantity (${receiveQty}) exceeds available pending quantity (${pendingAvailable}) for item "${gpItem.description}".`);
      }

      const catStr = String(gpItem.category || inputItem.category || '');
      const isOnCost = catStr.includes('On Cost Repair') || catStr.includes('OCR');
      const effectiveRate = isOnCost ? (Number(inputItem.rate) || 0) : 0;

      const gstCalc = calculateLineItemGST({
        receivedQuantity: receiveQty,
        rate: effectiveRate,
        gstType: inputItem.gstType || data.taxType || 'CGST_SGST',
        gstPercentage: inputItem.gstPercentage || 18
      });

      updatedInwardItems.push({
        gatePassItemId: gpItem._id,
        serialNumber: gpItem.serialNumber,
        description: gpItem.description,
        category: gpItem.category || inputItem.category || oldItem?.category || '',
        originalQuantity: origQty,
        previouslyReceivedQuantity: currentPrevReceived,
        pendingQuantityBefore: pendingAvailable,
        receivedQuantity: receiveQty,
        unit: gpItem.uom || inputItem.unit || 'Nos',
        rate: effectiveRate,
        taxableAmount: gstCalc.taxableAmount,
        gstType: gstCalc.gstType,
        gstPercentage: gstCalc.gstPercentage,
        cgstPercentage: gstCalc.cgstPercentage,
        sgstPercentage: gstCalc.sgstPercentage,
        igstPercentage: gstCalc.igstPercentage,
        cgstAmount: gstCalc.cgstAmount,
        sgstAmount: gstCalc.sgstAmount,
        igstAmount: gstCalc.igstAmount,
        gstAmount: gstCalc.gstAmount,
        totalAmount: gstCalc.totalAmount,
        inwardDate: inward.inwardDate,
        inwardNumber: inward.inwardNumber,
        challanInvoiceNumber: inward.challanInvoiceNumber,
        gateEntryNumber: inward.gateEntryNumber,
        remarks: inputItem.remarks || ''
      });

      gpItem.receivedQuantity = currentPrevReceived + receiveQty;
      gpItem.itemReturnStatus = calculateItemReturnStatus(origQty, gpItem.receivedQuantity);
    }

    if (updatedInwardItems.length > 0) {
      inward.items = updatedInwardItems;
      const docTotals = calculateDocumentTotals(updatedInwardItems);
      inward.subtotal = docTotals.subtotal;
      inward.totalCgst = docTotals.totalCgst;
      inward.totalSgst = docTotals.totalSgst;
      inward.totalIgst = docTotals.totalIgst;
      inward.totalGst = docTotals.totalGst;
      inward.grandTotal = docTotals.grandTotal;
    }
  }

  const statusDerivation = calculateGatePassReturnStatus(gatePass.items);
  gatePass.returnStatus = statusDerivation.returnStatus;
  gatePass.gatePassStatus = statusDerivation.gatePassStatus;
  if (statusDerivation.gatePassStatus === 'CLOSED') {
    gatePass.status = 'closed';
  }

  if (isDbConnected()) {
    await inward.save();
    await gatePass.save();

    const audit = new GatePassAudit({
      gatePassId: gatePass._id,
      inwardId: inward._id,
      performedBy: 'Admin',
      action: 'MATERIAL_INWARD_UPDATED',
      metadata: {
        inwardNumber: inward.inwardNumber,
        grandTotal: inward.grandTotal
      }
    });
    await audit.save();
  }

  return inward;
};

const getInwardReceipts = async (params = {}) => {
  const { search } = params;
  if (isDbConnected()) {
    let query = {};
    if (search && typeof search === 'string' && search.trim()) {
      const safeStr = search.trim();
      query = {
        $or: [
          { inwardNumber: { $regex: safeStr, $options: 'i' } },
          { gatePassNumber: { $regex: safeStr, $options: 'i' } },
          { partyName: { $regex: safeStr, $options: 'i' } },
          { challanInvoiceNumber: { $regex: safeStr, $options: 'i' } },
          { gateEntryNumber: { $regex: safeStr, $options: 'i' } }
        ]
      };
    }
    return await MaterialInward.find(query).sort({ inwardDate: -1, createdAt: -1 }).lean();
  }
  return mockInwards;
};

const cancelMaterialInward = async (id, { cancelledBy = 'Store Manager', reason = '' }) => {
  let inward = null;
  if (isDbConnected()) {
    inward = await MaterialInward.findById(id);
    if (!inward) inward = await MaterialInward.findOne({ inwardNumber: id });
    if (!inward) throw new Error('Material Inward receipt not found.');
    inward.status = 'Cancelled';
    inward.cancelledAt = new Date();
    inward.cancelledBy = cancelledBy;
    inward.cancelReason = reason;
    await inward.save();
  } else {
    inward = mockInwards.find(i => String(i._id) === String(id) || i.inwardNumber === id);
    if (!inward) throw new Error('Material Inward receipt not found.');
    inward.status = 'Cancelled';
    inward.cancelledAt = new Date();
    inward.cancelledBy = cancelledBy;
    inward.cancelReason = reason;
  }
  return inward;
};

const getManageGroups = async (params = {}) => {
  const gatePassService = require('./gatePassService');
  let passes = [];
  if (isDbConnected()) {
    passes = await GatePass.find({}).lean();
  } else {
    passes = await gatePassService.getGatePasses();
  }

  let allInwards = [];
  if (isDbConnected()) {
    allInwards = await MaterialInward.find({}).lean();
  } else {
    allInwards = mockInwards;
  }

  const rawGroups = passes
    .filter(p => {
      const type = String(p.passType || p.type || 'Returnable');
      return type.toLowerCase() === 'returnable';
    })
    .map(p => {
      const gpNum = p.gatePassNumber || p.passNumber || p.passNo || p._id;
      const rawItems = Array.isArray(p.items) ? p.items : [];
      const returnableItems = rawItems.filter(it => it.returnable !== false);
      const totalReturnableQty = returnableItems.reduce((acc, it) => acc + (Number(it.originalQuantity ?? it.quantity ?? 0)), 0);

      const matchingReceipts = allInwards.filter(inw => {
        const mGp = String(inw.gatePassNumber || inw.gatePassNo || '').toLowerCase().trim();
        const mGpId = String(inw.gatePassId || '').toLowerCase().trim();
        const pNum = String(gpNum).toLowerCase().trim();
        const pId = String(p._id).toLowerCase().trim();
        return mGp === pNum || (mGpId && mGpId === pId);
      });

      const validReceipts = matchingReceipts.filter(r => String(r.status || '').toUpperCase() !== 'CANCELLED');

      const itemSummaries = returnableItems.map((it, idx) => {
        const itemId = it._id || it.id || `item_${idx + 1}`;
        const origQty = Number(it.originalQuantity ?? it.quantity ?? 0);
        const itDesc = String(it.description || '').trim().toLowerCase();
        const itSn = it.serialNumber;

        let receivedQty = 0;
        const allocations = [];

        validReceipts.forEach(r => {
          if (Array.isArray(r.items)) {
            r.items.forEach(rIt => {
              const rOrigId = rIt.originalItemId || rIt.gatePassItemId || rIt._id || rIt.id;
              const rDesc = String(rIt.description || '').trim().toLowerCase();
              const rSn = rIt.serialNumber;

              let isMatch = false;
              if (itemId && rOrigId && String(itemId) === String(rOrigId)) isMatch = true;
              else if (itDesc && rDesc && itDesc === rDesc) isMatch = true;
              else if (itSn !== undefined && itSn !== null && rSn !== undefined && rSn !== null && Number(itSn) === Number(rSn)) isMatch = true;

              if (isMatch) {
                const recThis = Number(rIt.receivedQuantity ?? rIt.receiveQty ?? 0);
                receivedQty += recThis;
                allocations.push({
                  receiptId: r._id || r.id,
                  inwardNumber: r.inwardNumber || r.inwardNo,
                  inwardDate: r.inwardDate || r.createdAt,
                  challanInvoiceNumber: r.challanInvoiceNumber || '',
                  gateEntryNumber: r.gateEntryNumber || '',
                  receivedQuantity: recThis,
                  rate: Number(rIt.rate || 0),
                  taxableAmount: Number(rIt.taxableAmount || 0),
                  gstAmount: Number(rIt.gstAmount || 0),
                  totalAmount: Number(rIt.totalAmount || 0),
                  status: r.status || 'Approved'
                });
              }
            });
          }
        });

        const pendingQty = Math.max(0, origQty - receivedQty);
        let itemReturnStatus = 'PENDING';
        if (receivedQty >= origQty && origQty > 0) itemReturnStatus = 'FULLY_RETURNED';
        else if (receivedQty > 0) itemReturnStatus = 'PARTIALLY_RETURNED';

        return {
          _id: itemId,
          gatePassItemId: itemId,
          serialNumber: it.serialNumber || (idx + 1),
          description: it.description || '',
          category: it.category || '',
          unit: it.uom || it.unit || 'Nos',
          originalQuantity: origQty,
          receivedQuantity: receivedQty,
          pendingQuantity: pendingQty,
          returnStatus: itemReturnStatus,
          allocations
        };
      });

      const totalReceivedQty = itemSummaries.reduce((acc, it) => acc + it.receivedQuantity, 0);
      const totalPendingQty = Math.max(0, totalReturnableQty - totalReceivedQty);
      const returnPercentage = totalReturnableQty > 0 ? Math.min(100, Math.round((totalReceivedQty / totalReturnableQty) * 100)) : 0;

      let computedReturnStatus = 'NO_INWARD';
      if (String(p.gatePassStatus || '').toUpperCase() === 'CANCELLED' || String(p.status || '').toLowerCase() === 'cancelled') {
        computedReturnStatus = 'CANCELLED';
      } else if (p.gatePassStatus === 'CLOSED' || (totalReceivedQty >= totalReturnableQty && totalReturnableQty > 0)) {
        computedReturnStatus = 'FULLY_RETURNED';
      } else if (totalReceivedQty > 0) {
        computedReturnStatus = 'PARTIALLY_RETURNED';
      } else if (matchingReceipts.length > 0) {
        computedReturnStatus = 'PENDING';
      } else {
        computedReturnStatus = 'NO_INWARD';
      }

      const expDate = p.expectedReturnDate || p.dueDate || p.validUntil || '';
      let isOverdue = false;
      let daysOverdue = 0;
      if (expDate && totalPendingQty > 0 && computedReturnStatus !== 'CANCELLED' && computedReturnStatus !== 'FULLY_RETURNED') {
        const expTime = new Date(expDate).getTime();
        const nowTime = Date.now();
        if (!isNaN(expTime) && expTime < nowTime) {
          isOverdue = true;
          daysOverdue = Math.max(1, Math.floor((nowTime - expTime) / (1000 * 60 * 60 * 24)));
        }
      }

      const sortedReceipts = [...matchingReceipts].sort((a, b) => new Date(b.inwardDate || b.createdAt || 0) - new Date(a.inwardDate || a.createdAt || 0));

      return {
        _id: p._id,
        id: p._id,
        gatePassNumber: gpNum,
        date: p.date || p.createdAt,
        createdAt: p.createdAt || p.date,
        partyName: p.partyName || p.companyName || p.vendorName || 'Unknown Vendor',
        vendorName: p.partyName || p.companyName || p.vendorName || 'Unknown Vendor',
        passType: 'Returnable',
        isReturnable: true,
        purpose: p.purpose || '',
        department: p.department || '',
        vehicleNumber: p.vehicleNumber || p.vehicleNo || '',
        driverName: p.driverName || '',
        employeeName: p.employeeName || p.createdBy || p.requestedBy || 'Staff',
        createdBy: p.createdBy || p.employeeName || 'Staff',
        expectedReturnDate: expDate,
        isOverdue,
        daysOverdue,
        approvalStatus: p.approvalStatus || 'Approved',
        gatePassStatus: p.gatePassStatus || (computedReturnStatus === 'FULLY_RETURNED' ? 'CLOSED' : 'OPEN'),
        returnStatus: computedReturnStatus,
        receiptCount: matchingReceipts.length,
        totalReturnableQty,
        totalReceivedQty,
        totalPendingQty,
        returnPercentage,
        items: itemSummaries,
        receipts: sortedReceipts.map(r => ({
          _id: r._id,
          id: r._id,
          inwardNumber: r.inwardNumber || r.inwardNo,
          gateEntryNumber: r.gateEntryNumber || '',
          inwardDate: r.inwardDate || r.createdAt,
          challanInvoiceNumber: r.challanInvoiceNumber || '',
          documentType: r.documentType || 'Challan',
          partyName: r.partyName || r.vendorName || '',
          status: r.status || 'Approved',
          isApproved: String(r.status || '').toUpperCase() === 'APPROVED',
          taxType: r.taxType || 'CGST_SGST',
          subtotal: Number(r.subtotal) || 0,
          taxAmount: Number(r.taxAmount || r.totalTaxAmount) || 0,
          grandTotal: Number(r.grandTotal) || 0,
          totalQuantity: Array.isArray(r.items) ? r.items.reduce((s, it) => s + Number(it.receivedQuantity ?? it.receiveQty ?? 0), 0) : 0,
          itemsCount: Array.isArray(r.items) ? r.items.length : 0,
          items: r.items || [],
          createdBy: r.createdBy || r.receivedBy || 'Store Executive',
          createdAt: r.createdAt || r.inwardDate,
          remarks: r.remarks || '',
          approvedAt: r.approvedAt,
          approvedBy: r.approvedBy,
          cancelledAt: r.cancelledAt,
          cancelledBy: r.cancelledBy,
          cancelReason: r.cancelReason
        }))
      };
    });

  const kpis = {
    totalGatePasses: rawGroups.length,
    totalReceipts: rawGroups.reduce((acc, g) => acc + g.receiptCount, 0),
    noInwardGatePasses: rawGroups.filter(g => g.receiptCount === 0).length,
    pendingReturnGatePasses: rawGroups.filter(g => g.returnStatus === 'PENDING' || (g.returnStatus === 'NO_INWARD' && g.totalPendingQty > 0)).length,
    partiallyReturnedGatePasses: rawGroups.filter(g => g.returnStatus === 'PARTIALLY_RETURNED').length,
    fullyReturnedGatePasses: rawGroups.filter(g => g.returnStatus === 'FULLY_RETURNED' || g.gatePassStatus === 'CLOSED').length,
    totalReceivedQuantity: rawGroups.reduce((acc, g) => acc + g.totalReceivedQty, 0),
    totalPendingQuantity: rawGroups.reduce((acc, g) => acc + g.totalPendingQty, 0),
    overdueCount: rawGroups.filter(g => g.isOverdue).length
  };

  const { search, returnStatus, gatePassStatus, receiptStatus, hasReceipts, isOverdue, vendor, startDate, endDate, sortBy = 'latest', page = 1, limit = 10 } = params;
  let filtered = rawGroups;

  if (returnStatus && returnStatus !== 'ALL') filtered = filtered.filter(g => g.returnStatus === returnStatus.toUpperCase());
  if (gatePassStatus && gatePassStatus !== 'ALL') filtered = filtered.filter(g => String(g.gatePassStatus).toUpperCase() === gatePassStatus.toUpperCase());
  if (hasReceipts === 'yes' || hasReceipts === 'true') filtered = filtered.filter(g => g.receiptCount > 0);
  else if (hasReceipts === 'no' || hasReceipts === 'false') filtered = filtered.filter(g => g.receiptCount === 0);
  if (isOverdue === 'yes' || isOverdue === 'true') filtered = filtered.filter(g => g.isOverdue);
  else if (isOverdue === 'no' || isOverdue === 'false') filtered = filtered.filter(g => !g.isOverdue);
  if (vendor && vendor !== 'ALL') filtered = filtered.filter(g => g.partyName.toLowerCase().includes(vendor.toLowerCase().trim()));
  if (receiptStatus && receiptStatus !== 'ALL') filtered = filtered.filter(g => g.receipts.some(r => String(r.status || '').toUpperCase() === receiptStatus.toUpperCase()));
  if (startDate) filtered = filtered.filter(g => (g.date || g.createdAt || '').split('T')[0] >= startDate);
  if (endDate) filtered = filtered.filter(g => (g.date || g.createdAt || '').split('T')[0] <= endDate);

  if (search && search.trim()) {
    const s = search.toLowerCase().trim();
    filtered = filtered.filter(g => {
      const gpNum = String(g.gatePassNumber).toLowerCase();
      const party = String(g.partyName).toLowerCase();
      const dept = String(g.department).toLowerCase();
      const veh = String(g.vehicleNumber).toLowerCase();
      const emp = String(g.employeeName).toLowerCase();
      const hasItemMatch = g.items.some(it => String(it.description || '').toLowerCase().includes(s));
      const hasReceiptMatch = g.receipts.some(r => {
        const mirNo = String(r.inwardNumber).toLowerCase();
        const gateEnt = String(r.gateEntryNumber).toLowerCase();
        const challan = String(r.challanInvoiceNumber).toLowerCase();
        const rem = String(r.remarks).toLowerCase();
        const recItemMatch = Array.isArray(r.items) && r.items.some(it => String(it.description || '').toLowerCase().includes(s));
        const matches = mirNo.includes(s) || gateEnt.includes(s) || challan.includes(s) || rem.includes(s) || recItemMatch;
        if (matches) r.isSearchMatch = true;
        return matches;
      });
      if (hasReceiptMatch) g.hasChildMatch = true;
      return gpNum.includes(s) || party.includes(s) || dept.includes(s) || veh.includes(s) || emp.includes(s) || hasItemMatch || hasReceiptMatch;
    });
  }

  filtered.sort((a, b) => {
    if (sortBy === 'oldest') return new Date(a.date || a.createdAt || 0) - new Date(b.date || b.createdAt || 0);
    if (sortBy === 'receipt_count_desc') return b.receiptCount - a.receiptCount;
    if (sortBy === 'receipt_count_asc') return a.receiptCount - b.receiptCount;
    if (sortBy === 'pending_qty_desc') return b.totalPendingQty - a.totalPendingQty;
    if (sortBy === 'received_qty_desc') return b.totalReceivedQty - a.totalReceivedQty;
    if (sortBy === 'vendor_asc') return a.partyName.localeCompare(b.partyName);
    return new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0);
  });

  const parsedLimit = limit === 'all' ? 10000 : parseInt(limit, 10);
  const parsedPage = parseInt(page, 10);
  const totalGroups = filtered.length;
  const startIndex = (parsedPage - 1) * parsedLimit;
  const paginatedGroups = filtered.slice(startIndex, startIndex + parsedLimit);

  return {
    groups: paginatedGroups,
    kpis,
    pagination: {
      currentPage: parsedPage,
      totalPages: Math.ceil(totalGroups / parsedLimit) || 1,
      totalGroups,
      limit: parsedLimit
    }
  };
};

const getManageReceipts = async (params = {}) => {
  const res = await getManageGroups({ ...params, limit: 'all' });
  let flatReceipts = [];
  res.groups.forEach(g => {
    g.receipts.forEach(r => {
      flatReceipts.push({
        ...r,
        parentGatePass: {
          _id: g._id,
          gatePassNumber: g.gatePassNumber,
          date: g.date,
          partyName: g.partyName,
          department: g.department,
          vehicleNumber: g.vehicleNumber,
          expectedReturnDate: g.expectedReturnDate,
          gatePassStatus: g.gatePassStatus,
          returnStatus: g.returnStatus
        }
      });
    });
  });

  const parsedPage = parseInt(params.page || '1', 10);
  const parsedLimit = params.limit === 'all' ? 10000 : parseInt(params.limit || '10', 10);
  const totalItems = flatReceipts.length;
  const startIndex = (parsedPage - 1) * parsedLimit;
  const paginated = flatReceipts.slice(startIndex, startIndex + parsedLimit);

  return {
    receipts: paginated,
    pagination: {
      currentPage: parsedPage,
      totalPages: Math.ceil(totalItems / parsedLimit) || 1,
      totalItems,
      limit: parsedLimit
    }
  };
};

const getManageHistory = async (gatePassId) => {
  const res = await getManageGroups({ limit: 'all' });
  const group = res.groups.find(g => String(g._id) === String(gatePassId) || String(g.gatePassNumber).toLowerCase() === String(gatePassId).toLowerCase().trim());
  if (!group) throw new Error('Gate Pass not found.');

  const timeline = [];
  timeline.push({
    id: 'gp-created',
    type: 'GATE_PASS_CREATED',
    title: `Gate Pass Created (${group.gatePassNumber})`,
    description: `Issued to ${group.partyName} by ${group.createdBy}`,
    user: group.createdBy,
    timestamp: group.createdAt || group.date,
    badgeColor: 'blue'
  });

  if (group.approvalStatus === 'Approved') {
    timeline.push({
      id: 'gp-approved',
      type: 'GATE_PASS_APPROVED',
      title: `Gate Pass Approved`,
      description: `Approved by Store Manager`,
      user: 'Store Manager',
      timestamp: group.date,
      badgeColor: 'emerald'
    });
  }

  group.receipts.forEach((r, idx) => {
    timeline.push({
      id: `inw-created-${r._id}`,
      type: 'INWARD_CREATED',
      title: `Material Inward Logged (${r.inwardNumber})`,
      description: `Received ${r.totalQuantity} units across ${r.itemsCount} items. Gate Entry: ${r.gateEntryNumber || 'N/A'}, Challan: ${r.challanInvoiceNumber || 'N/A'}. Total: ₹${(r.grandTotal || 0).toLocaleString('en-IN')}`,
      user: r.createdBy || 'Store Executive',
      timestamp: r.createdAt || r.inwardDate,
      badgeColor: 'indigo',
      receipt: r
    });

    if (String(r.status || '').toUpperCase() === 'APPROVED') {
      timeline.push({
        id: `inw-approved-${r._id}`,
        type: 'INWARD_APPROVED',
        title: `Material Inward Approved & Audit Locked (${r.inwardNumber})`,
        description: `Verified and locked by ${r.approvedBy || 'Store Manager'}`,
        user: r.approvedBy || 'Store Manager',
        timestamp: r.approvedAt || r.createdAt,
        badgeColor: 'emerald',
        receipt: r
      });
    }

    if (String(r.status || '').toUpperCase() === 'CANCELLED') {
      timeline.push({
        id: `inw-cancelled-${r._id}`,
        type: 'INWARD_CANCELLED',
        title: `Material Inward Cancelled (${r.inwardNumber})`,
        description: `Cancelled by ${r.cancelledBy || 'Manager'}. Reason: ${r.cancelReason || 'Not specified'}`,
        user: r.cancelledBy || 'Manager',
        timestamp: r.cancelledAt || r.createdAt,
        badgeColor: 'rose',
        receipt: r
      });
    }
  });

  timeline.sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));

  return {
    gatePass: group,
    receiptsCount: group.receiptCount,
    timeline
  };
};

module.exports = {
  fetchGatePassForInward,
  createMaterialInward,
  getMaterialInwardById,
  getInwardHistory,
  getConsolidatedInwardByGatePass,
  approveMaterialInward,
  updateMaterialInward,
  cancelMaterialInward,
  getInwardReceipts,
  getManageGroups,
  getManageReceipts,
  getManageHistory
};
