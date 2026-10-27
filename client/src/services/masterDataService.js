import api from './api';
import ExcelJS from 'exceljs';
import { toast } from 'sonner';
import { itemMasterList as fallbackMasterList } from '../data/itemMasterData';

const API_URL = '/master-data';

export const masterDataService = {
  // Items
  getItems: async (params = {}) => {
    const res = await api.get(`${API_URL}/items`, { params });
    return res.data;
  },

  getActiveItems: async () => {
    const res = await api.get(`${API_URL}/items/active`);
    return res.data;
  },

  getItemById: async (id) => {
    const res = await api.get(`${API_URL}/items/${id}`);
    return res.data;
  },

  createItem: async (data) => {
    const res = await api.post(`${API_URL}/items`, data);
    return res.data;
  },

  updateItem: async (id, data) => {
    const res = await api.put(`${API_URL}/items/${id}`, data);
    return res.data;
  },

  updateItemStatus: async (id, status) => {
    const res = await api.patch(`${API_URL}/items/${id}/status`, { status });
    return res.data;
  },

  deleteItem: async (id) => {
    const res = await api.delete(`${API_URL}/items/${id}`);
    return res.data;
  },

  importItems: async (items) => {
    const res = await api.post(`${API_URL}/items/import`, { items });
    return res.data;
  },

  // Vendors
  getVendors: async (params = {}) => {
    const res = await api.get(`${API_URL}/vendors`, { params });
    return res.data;
  },

  getActiveVendors: async () => {
    const res = await api.get(`${API_URL}/vendors/active`);
    return res.data;
  },

  getVendorById: async (id) => {
    const res = await api.get(`${API_URL}/vendors/${id}`);
    return res.data;
  },

  createVendor: async (data) => {
    const res = await api.post(`${API_URL}/vendors`, data);
    return res.data;
  },

  updateVendor: async (id, data) => {
    const res = await api.put(`${API_URL}/vendors/${id}`, data);
    return res.data;
  },

  updateVendorStatus: async (id, status) => {
    const res = await api.patch(`${API_URL}/vendors/${id}/status`, { status });
    return res.data;
  },

  deleteVendor: async (id) => {
    const res = await api.delete(`${API_URL}/vendors/${id}`);
    return res.data;
  },

  exportItemsExcel: async (params = {}) => {
    try {
      toast.loading('Generating Item Master Excel file...', { id: 'item-excel-toast' });
      let items = params.records;
      if (!items || items.length === 0) {
        try {
          const res = await api.get(`${API_URL}/items`, {
            params: { search: params.search, status: params.status, page: 1, limit: 10000 }
          });
          items = res.data?.data || res.data || [];
        } catch (fetchErr) {
          console.warn('Direct api call failed in exportItemsExcel:', fetchErr);
        }
      }

      if (!items || items.length === 0) {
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

        if (params.status && params.status !== 'ALL') {
          list = list.filter(i => i.status === params.status);
        }
        if (params.search) {
          const s = params.search.toLowerCase().trim();
          list = list.filter(i =>
            (i.description && i.description.toLowerCase().includes(s)) ||
            (i.itemCode && i.itemCode.toLowerCase().includes(s)) ||
            (i.um && i.um.toLowerCase().includes(s))
          );
        }
        items = list;
      }

      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'Maruti Denim ERP';
      workbook.created = new Date();

      const sheet = workbook.addWorksheet('Item Master Register', {
        views: [{ state: 'frozen', ySplit: 5, showGridLines: true }]
      });

      // Title Banner
      sheet.mergeCells('A1:F1');
      const titleCell = sheet.getCell('A1');
      titleCell.value = 'MARUTI NANDAN DENIM PVT LTD';
      titleCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F2A47' } };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
      sheet.getRow(1).height = 32;

      // Subtitle
      sheet.mergeCells('A2:F2');
      const subCell = sheet.getCell('A2');
      subCell.value = 'ITEM DESCRIPTION MASTER REGISTER';
      subCell.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
      subCell.alignment = { horizontal: 'center', vertical: 'middle' };
      sheet.getRow(2).height = 24;

      // Meta info
      sheet.mergeCells('A3:F3');
      const metaCell = sheet.getCell('A3');
      const nowStr = new Date().toLocaleString('en-IN');
      metaCell.value = `Exported: ${nowStr} | Total Items: ${items.length} | Status Filter: ${params.status || 'ALL'}`;
      metaCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } };
      metaCell.alignment = { horizontal: 'center', vertical: 'middle' };
      sheet.getRow(3).height = 20;

      // Empty separator
      sheet.getRow(4).height = 10;

      // Header row
      const headerRow = sheet.getRow(5);
      headerRow.values = ['Sr. No.', 'Item Code', 'Item Description', 'Unit of Measurement (UM)', 'Status', 'Created Date'];
      headerRow.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
      headerRow.height = 26;

      for (let c = 1; c <= 6; c++) {
        const cell = headerRow.getCell(c);
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F2A47' } };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FF0F2A47' } },
          left: { style: 'thin', color: { argb: 'FF0F2A47' } },
          bottom: { style: 'thin', color: { argb: 'FF0F2A47' } },
          right: { style: 'thin', color: { argb: 'FF0F2A47' } }
        };
      }

      // Column widths
      sheet.columns = [
        { key: 'sr', width: 10 },
        { key: 'code', width: 22 },
        { key: 'desc', width: 48 },
        { key: 'um', width: 25 },
        { key: 'status', width: 16 },
        { key: 'date', width: 20 }
      ];

      // Data Rows
      items.forEach((item, idx) => {
        const row = sheet.addRow([
          idx + 1,
          item.itemCode || '-',
          item.description || '',
          item.um || item.uom || 'Nos',
          item.status || 'ACTIVE',
          item.createdAt ? new Date(item.createdAt).toLocaleDateString('en-GB') : '-'
        ]);
        row.height = 22;

        const isEven = idx % 2 === 0;
        const rowBg = isEven ? 'FFFFFFFF' : 'FFF8FAFC';

        row.eachCell((cell, colNumber) => {
          cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1E293B' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rowBg } };
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
          };

          if (colNumber === 1 || colNumber === 2 || colNumber === 4 || colNumber === 6) {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
          } else if (colNumber === 5) {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            cell.font = {
              name: 'Calibri',
              size: 10,
              bold: true,
              color: { argb: item.status === 'ACTIVE' ? 'FF059669' : 'FF64748B' }
            };
          } else {
            cell.alignment = { horizontal: 'left', vertical: 'middle' };
          }
        });
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MarutiDenim_Item_Master_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast.success('Item Master Excel downloaded successfully!', { id: 'item-excel-toast' });
    } catch (err) {
      console.error('Failed to export items Excel:', err);
      toast.error('Failed to generate Excel download.', { id: 'item-excel-toast' });
    }
  },

  exportVendorsExcel: async (params = {}) => {
    try {
      toast.loading('Generating Vendor Master Excel file...', { id: 'vendor-excel-toast' });
      let vendors = params.records;
      if (!vendors || vendors.length === 0) {
        const res = await api.get(`${API_URL}/vendors`, {
          params: { search: params.search, status: params.status, page: 1, limit: 10000 }
        });
        vendors = res.data?.data || res.data || [];
      }

      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'Maruti Denim ERP';
      workbook.created = new Date();

      const sheet = workbook.addWorksheet('Vendor Master Register', {
        views: [{ state: 'frozen', ySplit: 5, showGridLines: true }]
      });

      // Title Banner
      sheet.mergeCells('A1:J1');
      const titleCell = sheet.getCell('A1');
      titleCell.value = 'MARUTI NANDAN DENIM PVT LTD';
      titleCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F2A47' } };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
      sheet.getRow(1).height = 32;

      // Subtitle
      sheet.mergeCells('A2:J2');
      const subCell = sheet.getCell('A2');
      subCell.value = 'VENDOR / SUPPLIER MASTER DIRECTORY';
      subCell.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
      subCell.alignment = { horizontal: 'center', vertical: 'middle' };
      sheet.getRow(2).height = 24;

      // Meta info
      sheet.mergeCells('A3:J3');
      const metaCell = sheet.getCell('A3');
      const nowStr = new Date().toLocaleString('en-IN');
      metaCell.value = `Exported: ${nowStr} | Total Vendors: ${vendors.length} | Status Filter: ${params.status || 'ALL'}`;
      metaCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } };
      metaCell.alignment = { horizontal: 'center', vertical: 'middle' };
      sheet.getRow(3).height = 20;

      // Empty separator
      sheet.getRow(4).height = 10;

      // Header row
      const headerRow = sheet.getRow(5);
      headerRow.values = [
        'Sr. No.',
        'Vendor Code',
        'Vendor / Supplier Name',
        'Address',
        'City',
        'Pincode',
        'GSTIN',
        'PAN Card',
        'Status',
        'Created Date'
      ];
      headerRow.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
      headerRow.height = 26;

      for (let c = 1; c <= 10; c++) {
        const cell = headerRow.getCell(c);
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F2A47' } };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FF0F2A47' } },
          left: { style: 'thin', color: { argb: 'FF0F2A47' } },
          bottom: { style: 'thin', color: { argb: 'FF0F2A47' } },
          right: { style: 'thin', color: { argb: 'FF0F2A47' } }
        };
      }

      // Column widths
      sheet.columns = [
        { key: 'sr', width: 10 },
        { key: 'code', width: 20 },
        { key: 'name', width: 38 },
        { key: 'addr', width: 42 },
        { key: 'city', width: 20 },
        { key: 'pin', width: 15 },
        { key: 'gstin', width: 24 },
        { key: 'pan', width: 18 },
        { key: 'status', width: 15 },
        { key: 'date', width: 20 }
      ];

      // Data Rows
      vendors.forEach((vendor, idx) => {
        const row = sheet.addRow([
          idx + 1,
          vendor.vendorCode || '-',
          vendor.vendorName || '',
          vendor.address || '-',
          vendor.city || '-',
          vendor.pincode || '-',
          vendor.gstin || '-',
          vendor.panCard || '-',
          vendor.status || 'ACTIVE',
          vendor.createdAt ? new Date(vendor.createdAt).toLocaleDateString('en-GB') : '-'
        ]);
        row.height = 22;

        const isEven = idx % 2 === 0;
        const rowBg = isEven ? 'FFFFFFFF' : 'FFF8FAFC';

        row.eachCell((cell, colNumber) => {
          cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1E293B' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rowBg } };
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
          };

          if (colNumber === 1 || colNumber === 2 || colNumber === 6 || colNumber === 10) {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
          } else if (colNumber === 7 || colNumber === 8) {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            cell.font = { name: 'Consolas', size: 10, color: { argb: 'FF0F2A47' } };
          } else if (colNumber === 9) {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            cell.font = {
              name: 'Calibri',
              size: 10,
              bold: true,
              color: { argb: vendor.status === 'ACTIVE' ? 'FF059669' : 'FF64748B' }
            };
          } else {
            cell.alignment = { horizontal: 'left', vertical: 'middle' };
          }
        });
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MarutiDenim_Vendor_Master_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast.success('Vendor Master Excel downloaded successfully!', { id: 'vendor-excel-toast' });
    } catch (err) {
      console.error('Failed to export vendors Excel:', err);
      toast.error('Failed to generate Excel download.', { id: 'vendor-excel-toast' });
    }
  },

  // Audit history
  getAuditHistory: async (entityType, entityId) => {
    const res = await api.get(`${API_URL}/audit/${entityType}/${entityId}`);
    return res.data;
  }
};
