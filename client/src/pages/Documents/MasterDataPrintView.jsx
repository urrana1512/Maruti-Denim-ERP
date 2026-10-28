import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import MasterDataDocument from '../../components/documents/MasterDataDocument';
import { masterDataService } from '../../services/masterDataService';
import { itemMasterList as fallbackMasterList } from '../../data/itemMasterData';

const MasterDataPrintView = () => {
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState([]);

  const type = searchParams.get('type') || 'items';
  const search = searchParams.get('search') || '';
  const status = searchParams.get('status') || 'ALL';
  const autoPrint = searchParams.get('autoprint') !== 'false';

  const title = type === 'items' ? 'Item Description Master Report' : 'Vendor Master Report';

  useEffect(() => {
    const fetchRecords = async () => {
      try {
        setLoading(true);
        let res = null;
        if (type === 'items') {
          res = await masterDataService.getItems({
            search,
            status,
            page: 1,
            limit: 10000 // Get all for print
          });
          if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
            setRecords(res.data);
          } else {
            // Fallback to complete catalog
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
            if (status !== 'ALL') {
              list = list.filter(i => i.status === status);
            }
            if (search) {
              const s = search.toLowerCase().trim();
              list = list.filter(i =>
                (i.description && i.description.toLowerCase().includes(s)) ||
                (i.itemCode && i.itemCode.toLowerCase().includes(s)) ||
                (i.um && i.um.toLowerCase().includes(s))
              );
            }
            setRecords(list);
          }
        } else {
          res = await masterDataService.getVendors({
            search,
            status,
            page: 1,
            limit: 10000
          });
          if (res?.success) {
            setRecords(res.data || []);
          }
        }
      } catch (err) {
        console.error('Error fetching master data print records:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchRecords();
  }, [type, search, status]);

  useEffect(() => {
    if (!loading && autoPrint) {
      const timer = setTimeout(() => {
        window.print();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [loading, autoPrint]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white">
        <p className="text-sm font-semibold text-slate-600">Preparing Master Data Report for print...</p>
      </div>
    );
  }

  return (
    <div data-ready={!loading} className="bg-white min-h-screen flex justify-center py-4">
      <MasterDataDocument
        type={type}
        title={title}
        records={records}
        filterInfo={{ search, status }}
      />
    </div>
  );
};

export default MasterDataPrintView;
