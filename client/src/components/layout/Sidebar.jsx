import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import SidebarCollapseIcon from '../common/SidebarCollapseIcon';
import { getAppNavigation } from '../../config/navigationConfig';
import {
  LayoutDashboard,
  FileText,
  PlusSquare,
  ArrowRightLeft,
  BarChart3,
  X,
  Database,
  Building2,
  Layers,
  Shield,
  UserCheck,
  User,
  LogOut,
  ChevronRight,
  Bell,
  History,
  Users,
  ClipboardList
} from 'lucide-react';

const Sidebar = ({ isOpen, setIsOpen, isCollapsed, setIsCollapsed }) => {
  const { user, logout, hasPermission, isAdmin, selectedCompany } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const { sidebarMain: visibleNavItems, sidebarMaster: visibleMasterItems } = getAppNavigation({
    hasPermission,
    isAdmin
  });

  const sidebarClass = `hidden md:flex fixed inset-y-0 left-0 z-50 ${
    isCollapsed ? 'md:w-20' : 'md:w-64'
  } w-64 bg-white border-r border-[#EBEFF2] text-[#111827] flex-col justify-between transition-all duration-300 ease-in-out md:translate-x-0 ${
    isOpen ? 'translate-x-0' : '-translate-x-full'
  }`;

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setIsOpen(false)} />}

      <aside className={sidebarClass}>
        <div>
          {/* Top Brand Logo Banner */}
          <div className="flex h-20 items-center justify-between px-3.5 bg-white border-b border-[#EBEFF2]">
            <div className="flex items-center gap-3 py-1 overflow-hidden">
              <img
                src={selectedCompany?.logoUrl || '/Maruti denim logo.png'}
                alt={selectedCompany?.name || 'Company Logo'}
                className="h-10 max-h-10 w-auto object-contain shrink-0"
              />
              {!isCollapsed && (
                <div className="truncate">
                  <span className="text-xs font-bold text-[#111827] block truncate">
                    {selectedCompany?.name || 'Maruti Denim'}
                  </span>
                  <span className="text-[10px] text-[#6B7280] block font-medium">Gate Pass System</span>
                </div>
              )}
            </div>

            {/* Mobile close button */}
            <button className="md:hidden text-[#6B7280] hover:text-[#111827] ml-2" onClick={() => setIsOpen(false)}>
              <X size={20} />
            </button>
          </div>

          {/* Navigation Items */}
          <div className="py-5 px-3 space-y-6">
            <div>
              {!isCollapsed && (
                <div className="px-3 mb-2 text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">
                  Menu
                </div>
              )}
              <nav className="space-y-1">
                {visibleNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={Boolean(item.end)}
                      title={isCollapsed ? item.label : undefined}
                      onClick={() => setIsOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center ${isCollapsed ? 'justify-center px-2' : 'px-3'} py-2.5 text-xs font-medium rounded-lg transition-all ${
                          isActive
                            ? 'bg-[#F3F4F6] text-[#111827] font-bold shadow-2xs'
                            : 'text-[#6B7280] hover:bg-[#F6F8FA] hover:text-[#111827]'
                        }`
                      }
                    >
                      <Icon className={`${isCollapsed ? 'm-0' : 'mr-3'} h-4 w-4 flex-shrink-0`} />
                      {!isCollapsed && <span>{item.label}</span>}
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            {visibleMasterItems.length > 0 && (
              <div>
                {!isCollapsed && (