import api from './api';
import ExcelJS from 'exceljs';
import { safeFormatDate } from '../utils/dateUtils';
import { formatINR } from '../utils/gstCalculator';

export const materialInwardManageService = {
  getManageData: async (params = {}) => {
    const response = await api.get('/material-inward/manage', { params });
    return response.data;
  },

  getManageReceipts: async (params = {}) => {
    const response = await api.get('/material-inward/manage/receipts', { params });
    return response.data;
  },

  getGatePassHistory: async (gatePassId) => {
    const response = await api.get(`/material-inward/manage/gate-pass/${encodeURIComponent(gatePassId)}/history`);
    return response.data;
  },

  cancelReceipt: async (receiptId, { reason, cancelledBy }) => {
    const response = await api.put(`/material-inward/${receiptId}/cancel`, { reason, cancelledBy });
    return response.data;
  },

  /**
   * Enterprise Multi-Sheet Excel Workbook Export
   */
  exportManageExcel: async (groups = [], exportType = 'both', filenameSuffix = '') => {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Maruti Denim System';
    workbook.lastModifiedBy = 'Store Management';
    workbook.created = new Date();
    workbook.modified = new Date();

    const navyHeaderStyle = {
      font: { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } },
      alignment: { vertical: 'middle', horizontal: 'center', wrapText: true },
      border: {
        top: { style: 'thin', color: { argb: 'FF94A3B8' } },
        bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
        left: { style: 'thin', color: { argb: 'FF94A3B8' } },
        right: { style: 'thin', color: { argb: 'FF94A3B8' } }
      }
    };

    const regularBorder = {
      top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
    };

    // ==========================================
    // SHEET 1: Gate Pass-Wise Summary Register
    // ==========================================
    if (exportType === 'both' || exportType === 'gatepass') {
      const ws1 = workbook.addWorksheet('Gate Pass Summary', {
        views: [{ showGridLines: true }]
      });

      // Title Banner
      ws1.mergeCells('A1:M1');
      const titleCell = ws1.getCell('A1');
      titleCell.value = 'MARUTI DENIM - GATE PASS-WISE MATERIAL INWARD REGISTER';
      titleCell.font = { name: 'Arial', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
      ws1.getRow(1).height = 28;

      ws1.mergeCells('A2:M2');
      const subCell = ws1.getCell('A2');
      subCell.value = `Export Generated on ${safeFormatDate(new Date(), 'dd-MM-yyyy hh:mm a')} | Total Gate Passes: ${groups.length}`;
      subCell.font = { name: 'Arial', size: 9, italic: true, color: { argb: 'FF475569' } };
      subCell.alignment = { horizontal: 'center', vertical: 'middle' };
      ws1.getRow(2).height = 18;

      const headers1 = [
        'Sr.',
        'Gate Pass No.',
        'Date',
        'Vendor / Party',
        'Department',
        'Employee / Requester',
        'Receipts Logged',
        'Original Qty',
        'Received Qty',
        'Pending Qty',
        'Return %',
        'Return Status',
        'Gate Pass Status'
      ];

      const headerRow1 = ws1.getRow(4);
      headerRow1.values = headers1;
      headerRow1.height = 24;

      for (let col = 1; col <= headers1.length; col++) {
        const cell = headerRow1.getCell(col);
        cell.font = navyHeaderStyle.font;
        cell.fill = navyHeaderStyle.fill;
        cell.alignment = navyHeaderStyle.alignment;
        cell.border = navyHeaderStyle.border;
      }

      let rowIndex = 5;
      groups.forEach((g, idx) => {
        const row = ws1.getRow(rowIndex);
        row.values = [
          idx + 1,
          g.gatePassNumber,
          safeFormatDate(g.date || g.createdAt, 'dd-MM-yyyy'),
          g.partyName || g.vendorName,
          g.department || '-',
          g.employeeName || g.createdBy || '-',
          g.receiptCount || 0,
          g.totalReturnableQty || 0,
          g.totalReceivedQty || 0,
          g.totalPendingQty || 0,
          `${g.returnPercentage || 0}%`,
          g.returnStatus || 'PENDING',
          g.gatePassStatus || 'OPEN'
        ];

        // Row styling
        for (let col = 1; col <= headers1.length; col++) {
          const cell = row.getCell(col);
          cell.font = { name: 'Arial', size: 9.5 };
          cell.border = regularBorder;
          if (idx % 2 === 1) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
          }
          if ([1, 2, 3, 7, 8, 9, 10, 11, 12, 13].includes(col)) {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
          } else {
            cell.alignment = { horizontal: 'left', vertical: 'middle' };
          }
        }

        // Return status cell color highlighting
        const statusCell = row.getCell(12);
        if (g.returnStatus === 'FULLY_RETURNED') {
          statusCell.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FF065F46' } };
        } else if (g.returnStatus === 'PARTIALLY_RETURNED') {
          statusCell.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FF1E40AF' } };
        } else if (g.returnStatus === 'CANCELLED') {
          statusCell.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FF991B1B' } };
        } else {
          statusCell.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FFB45309' } };
        }

        row.height = 20;
        rowIndex++;
      });

      // Auto-fit columns
      ws1.columns = [
        { width: 6 },
        { width: 16 },
        { width: 13 },
        { width: 28 },
        { width: 18 },
        { width: 22 },
        { width: 16 },
        { width: 14 },
        { width: 14 },
        { width: 14 },
        { width: 12 },
        { width: 20 },
        { width: 18 }
      ];
    }

    // ==========================================
    // SHEET 2: Detailed Receipts Register (MIR)
    // ==========================================
    if (exportType === 'both' || exportType === 'receipts') {
      const ws2 = workbook.addWorksheet('Detailed Inward Receipts', {
        views: [{ showGridLines: true }]
      });

      // Title Banner
      ws2.mergeCells('A1:N1');
      const titleCell2 = ws2.getCell('A1');
      titleCell2.value = 'MARUTI DENIM - DETAILED MATERIAL INWARD RECEIPTS (MIR) REGISTER';
      titleCell2.font = { name: 'Arial', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      titleCell2.alignment = { horizontal: 'center', vertical: 'middle' };
      ws2.getRow(1).height = 28;

      const headers2 = [
        'Sr.',
        'MIR Number',
        'Gate Pass No.',
        'Vendor / Party',
        'Inward Date',
        'Gate Entry No.',
        'Challan / Invoice No.',
        'Doc Type',
        'Items Count',
        'Received Qty',
        'Taxable (₹)',
        'Total Tax (₹)',
        'Grand Total (₹)',
        'Receipt Status'
      ];

      const headerRow2 = ws2.getRow(3);
      headerRow2.values = headers2;
      headerRow2.height = 24;

      for (let col = 1; col <= headers2.length; col++) {
        const cell = headerRow2.getCell(col);
        cell.font = navyHeaderStyle.font;
        cell.fill = navyHeaderStyle.fill;
        cell.alignment = navyHeaderStyle.alignment;
        cell.border = navyHeaderStyle.border;
      }

      let rIndex = 4;
      let counter = 1;

      groups.forEach(g => {
        (g.receipts || []).forEach(r => {
          const row = ws2.getRow(rIndex);
          row.values = [
            counter++,
            r.inwardNumber,
            g.gatePassNumber,
            g.partyName || g.vendorName,
            safeFormatDate(r.inwardDate || r.createdAt, 'dd-MM-yyyy'),
            r.gateEntryNumber || '-',
            r.challanInvoiceNumber || '-',
            r.documentType || 'Challan',
            r.itemsCount || (r.items?.length || 0),
            r.totalQuantity || 0,
            r.subtotal || 0,
            r.taxAmount || 0,
            r.grandTotal || 0,
            r.status || 'Approved'
          ];

          for (let col = 1; col <= headers2.length; col++) {
            const cell = row.getCell(col);
            cell.font = { name: 'Arial', size: 9.5 };
            cell.border = regularBorder;
            if (counter % 2 === 1) {
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
            }
            if ([1, 2, 3, 5, 6, 7, 8, 9, 10, 14].includes(col)) {
              cell.alignment = { horizontal: 'center', vertical: 'middle' };
            } else if ([11, 12, 13].includes(col)) {
              cell.alignment = { horizontal: 'right', vertical: 'middle' };
              cell.numFmt = '₹#,##0.00';
            } else {
              cell.alignment = { horizontal: 'left', vertical: 'middle' };
            }
          }

          row.height = 20;
          rIndex++;
        });
      });

      ws2.columns = [
        { width: 6 },
        { width: 18 },
        { width: 16 },
        { width: 26 },
        { width: 14 },
        { width: 16 },
        { width: 22 },
        { width: 14 },
        { width: 12 },
        { width: 14 },
        { width: 16 },
        { width: 16 },
        { width: 18 },
        { width: 16 }
      ];
    }

    // ==========================================
    // SHEET 3: Item-Wise Return Allocations
    // ==========================================
    if (exportType === 'both') {
      const ws3 = workbook.addWorksheet('Item-Wise Allocations', {
        views: [{ showGridLines: true }]
      });

      ws3.mergeCells('A1:L1');
      const titleCell3 = ws3.getCell('A1');
      titleCell3.value = 'MARUTI DENIM - ITEM-WISE RETURN & RECEIPT ALLOCATION HISTORY';
      titleCell3.font = { name: 'Arial', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      titleCell3.alignment = { horizontal: 'center', vertical: 'middle' };
      ws3.getRow(1).height = 28;

      const headers3 = [
        'Gate Pass No.',
        'Vendor',
        'Item Description',
        'Category',
        'Unit',
        'Original Qty',
        'Total Received',
        'Pending Qty',
        'Item Status',
        'Allocated MIR No.',
        'MIR Date',
        'Qty in this MIR'
      ];

      const headerRow3 = ws3.getRow(3);
      headerRow3.values = headers3;
      headerRow3.height = 24;

      for (let col = 1; col <= headers3.length; col++) {
        const cell = headerRow3.getCell(col);
        cell.font = navyHeaderStyle.font;
        cell.fill = navyHeaderStyle.fill;
        cell.alignment = navyHeaderStyle.alignment;
        cell.border = navyHeaderStyle.border;
      }

      let allocIndex = 4;
      groups.forEach(g => {
        (g.items || []).forEach(it => {
          if (it.allocations && it.allocations.length > 0) {
            it.allocations.forEach(al => {
              const row = ws3.getRow(allocIndex);
              row.values = [
                g.gatePassNumber,
                g.partyName || g.vendorName,
                it.description,
                it.category || '-',
                it.unit || 'Nos',
                it.originalQuantity,
                it.receivedQuantity,
                it.pendingQuantity,
                it.returnStatus,
                al.inwardNumber,
                safeFormatDate(al.inwardDate, 'dd-MM-yyyy'),
                al.receivedQuantity
              ];

              for (let col = 1; col <= headers3.length; col++) {
                const cell = row.getCell(col);
                cell.font = { name: 'Arial', size: 9.5 };
                cell.border = regularBorder;
                if ([1, 5, 6, 7, 8, 9, 10, 11, 12].includes(col)) {
                  cell.alignment = { horizontal: 'center', vertical: 'middle' };
                } else {
                  cell.alignment = { horizontal: 'left', vertical: 'middle' };
                }
              }

              row.height = 20;
              allocIndex++;
            });
          } else {
            // Unreceived item row
            const row = ws3.getRow(allocIndex);
            row.values = [
              g.gatePassNumber,
              g.partyName || g.vendorName,
              it.description,
              it.category || '-',
              it.unit || 'Nos',
              it.originalQuantity,
              it.receivedQuantity,
              it.pendingQuantity,
              it.returnStatus,
              'None (No Receipt Yet)',
              '-',
              0
            ];

            for (let col = 1; col <= headers3.length; col++) {
              const cell = row.getCell(col);
              cell.font = { name: 'Arial', size: 9.5, italic: col >= 10 };
              cell.border = regularBorder;
              if ([1, 5, 6, 7, 8, 9, 10, 11, 12].includes(col)) {
                cell.alignment = { horizontal: 'center', vertical: 'middle' };
              } else {
                cell.alignment = { horizontal: 'left', vertical: 'middle' };
              }
            }

            row.height = 20;
            allocIndex++;
          }
        });
      });

      ws3.columns = [
        { width: 16 },
        { width: 24 },
        { width: 32 },
        { width: 16 },
        { width: 10 },
        { width: 14 },
        { width: 14 },
        { width: 14 },
        { width: 18 },
        { width: 20 },
        { width: 14 },
        { width: 16 }
      ];
    }

    // Write file and trigger download in browser
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const dateStamp = safeFormatDate(new Date(), 'yyyy-MM-dd_HHmm');
    a.download = `MarutiDenim_MaterialInwardRegister_${filenameSuffix || dateStamp}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }
};

