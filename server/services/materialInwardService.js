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