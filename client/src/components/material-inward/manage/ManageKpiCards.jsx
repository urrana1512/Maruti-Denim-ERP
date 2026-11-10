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
      filterVal: 'PARTIALLY_RETURNED',
      subtitle: 'Batches In Process'
    },
    {
      id: 'fully_returned',
      label: 'Fully Returned',
      value: kpis.fullyReturnedGatePasses || 0,
      icon: CheckCircle2,
      color: 'text-emerald-700',
      bg: 'bg-emerald-50',
      border: 'border-emerald-200/80',
      activeBorder: 'border-emerald-500 ring-2 ring-emerald-400/20',
      filterKey: 'returnStatus',
      filterVal: 'FULLY_RETURNED',
      subtitle: '100% Inward Completed'
    },
    {
      id: 'received_qty',
      label: 'Total Received Qty',
      value: kpis.totalReceivedQuantity || 0,
      icon: PackageCheck,
      color: 'text-teal-700',
      bg: 'bg-teal-50',
      border: 'border-teal-200/80',
      activeBorder: 'border-teal-500 ring-2 ring-teal-400/20',
      filterKey: 'hasReceipts',
      filterVal: 'yes',
      subtitle: 'Units Verified in Store'
    },
    {
      id: 'pending_qty',
      label: 'Total Pending Qty',
      value: kpis.totalPendingQuantity || 0,
      icon: PackageMinus,
      color: 'text-rose-700',
      bg: 'bg-rose-50',
      border: 'border-rose-200/80',
      activeBorder: 'border-rose-500 ring-2 ring-rose-400/20',
      filterKey: 'isOverdue',
      filterVal: kpis.overdueCount > 0 ? 'yes' : null,
      subtitle: kpis.overdueCount > 0 ? `${kpis.overdueCount} Overdue Passes` : 'Units Remaining to Inward'
    }
  ];

  const isCardActive = (card) => {
    if (card.filterKey === 'all') {
      return (
        (!activeFilter.returnStatus || activeFilter.returnStatus === 'ALL') &&
        (!activeFilter.hasReceipts || activeFilter.hasReceipts === 'ALL') &&
        (!activeFilter.isOverdue || activeFilter.isOverdue === 'ALL')
      );
    }
    if (card.filterKey === 'returnStatus') {
      return activeFilter.returnStatus === card.filterVal;
    }
    if (card.filterKey === 'hasReceipts') {
      return activeFilter.hasReceipts === card.filterVal;
    }
    if (card.filterKey === 'isOverdue') {
      return activeFilter.isOverdue === card.filterVal;
    }
    return false;
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
      {cards.map((c, index) => {
        const Icon = c.icon;
        const active = isCardActive(c);

        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onFilterClick && onFilterClick(c.filterKey, c.filterVal)}
            className={`p-3 rounded-xl border text-left bg-white transition-all duration-200 relative group cursor-pointer hover:shadow-sm hover:-translate-y-0.5 ${
              active ? c.activeBorder : c.border
            }`}
          >
            {/* Top row: Icon & quick jump indicator */}
            <div className="flex items-center justify-between mb-2">
              <div className={`p-1.5 rounded-lg ${c.bg} ${c.color}`}>
                <Icon size={14} />
              </div>
              <ArrowRight 
                size={12} 
                className={`text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity transform group-hover:translate-x-0.5`} 
              />
            </div>

            {/* KPI Value with staggered count-up animation */}
            <div className="text-lg sm:text-xl font-black text-brand-navy tracking-tight leading-none mb-1">
              <AnimatedNumber value={c.value} delay={index * 40} duration={600} />
            </div>

            {/* Label */}
            <div className="text-[11px] font-bold text-slate-700 leading-tight truncate">
              {c.label}
            </div>

            {/* Subtitle / context cue */}
            <div className="text-[10px] text-slate-400 font-medium truncate mt-0.5">
              {c.subtitle}
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default ManageKpiCards;

