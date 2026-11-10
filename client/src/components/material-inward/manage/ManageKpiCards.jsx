import React, { useEffect, useState, useRef } from 'react';
import { 
  FileText, 
  Layers, 
  Clock, 
  Hourglass, 
  CheckCircle2, 
  PackageCheck, 
  PackageMinus, 
  AlertOctagon,
  ArrowRight
} from 'lucide-react';

// Custom easing for smooth premium count-up: cubic ease-out
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

const AnimatedNumber = ({ value = 0, duration = 650, delay = 0 }) => {
  const [displayValue, setDisplayValue] = useState(0);
  const targetRef = useRef(value);

  useEffect(() => {
    targetRef.current = value;
    let startTime = null;
    let animationFrameId = null;

    const timeoutId = setTimeout(() => {
      const step = (timestamp) => {
        if (!startTime) startTime = timestamp;
        const progress = Math.min((timestamp - startTime) / duration, 1);
        const current = Math.floor(easeOutCubic(progress) * targetRef.current);
        setDisplayValue(current);

        if (progress < 1) {
          animationFrameId = requestAnimationFrame(step);
        } else {
          setDisplayValue(targetRef.current);
        }
      };
      animationFrameId = requestAnimationFrame(step);
    }, delay);

    return () => {
      clearTimeout(timeoutId);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [value, duration, delay]);

  return <span>{displayValue.toLocaleString('en-IN')}</span>;
};

const ManageKpiCards = ({ kpis = {}, activeFilter = {}, onFilterClick }) => {
  const cards = [
    {
      id: 'total_gp',
      label: 'Total Gate Passes',
      value: kpis.totalGatePasses || 0,
      icon: FileText,
      color: 'text-brand-navy',
      bg: 'bg-brand-navy/5',
      border: 'border-slate-200',
      activeBorder: 'border-brand-navy ring-2 ring-brand-navy/20',
      filterKey: 'all',
      filterVal: null,
      subtitle: 'Distinct Returnable Passes'
    },
    {
      id: 'total_receipts',
      label: 'Total MIR Receipts',
      value: kpis.totalReceipts || 0,
      icon: Layers,
      color: 'text-brand-denim',
      bg: 'bg-brand-denim/5',
      border: 'border-slate-200',
      activeBorder: 'border-brand-denim ring-2 ring-brand-denim/20',
      filterKey: 'hasReceipts',
      filterVal: 'yes',
      subtitle: 'Valid Inward Vouchers'
    },
    {
      id: 'no_inward',
      label: 'Gate Passes (No Inward)',
      value: kpis.noInwardGatePasses || 0,
      icon: Clock,
      color: 'text-slate-600',
      bg: 'bg-slate-100',
      border: 'border-slate-200',
      activeBorder: 'border-slate-600 ring-2 ring-slate-400/20',
      filterKey: 'returnStatus',
      filterVal: 'NO_INWARD',
      subtitle: '0 Inward Receipts Yet'
    },
    {
      id: 'pending_return',
      label: 'Pending Return Passes',
      value: kpis.pendingReturnGatePasses || 0,
      icon: Hourglass,
      color: 'text-amber-700',
      bg: 'bg-amber-50',
      border: 'border-amber-200/80',
      activeBorder: 'border-amber-500 ring-2 ring-amber-400/20',
      filterKey: 'returnStatus',
      filterVal: 'PENDING',
      subtitle: 'Awaiting Inward Return'
    },
    {
      id: 'partially_returned',
      label: 'Partially Returned',
      value: kpis.partiallyReturnedGatePasses || 0,
      icon: PackageCheck,
      color: 'text-blue-700',
      bg: 'bg-blue-50',
      border: 'border-blue-200/80',
      activeBorder: 'border-blue-500 ring-2 ring-blue-400/20',
      filterKey: 'returnStatus',