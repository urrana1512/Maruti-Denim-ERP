import React, { useState, useMemo } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import MobileHeader from '../common/MobileHeader';
import MobileBottomNavigation from '../common/MobileBottomNavigation';
import PageTransitionWrapper from '../common/PageTransitionWrapper';
import PullToRefreshWrapper from '../common/PullToRefreshWrapper';
import { useAuth } from '../../context/AuthContext';
import { getAppNavigation, resolvePageMeta } from '../../config/navigationConfig';

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, selectedCompany, logout, hasPermission, isAdmin } = useAuth();

  const navConfig = useMemo(
    () => getAppNavigation({ hasPermission, isAdmin }),
    [hasPermission, isAdmin]
  );

  const pageMeta = useMemo(
    () => resolvePageMeta(location.pathname, navConfig.all, 'Dashboard Overview'),
    [location.pathname, navConfig.all]
  );

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-surface-bg flex max-w-full overflow-x-hidden">
      <Sidebar
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
      />

      <div
        className={`flex flex-1 flex-col ${
          isCollapsed ? 'md:pl-20' : 'md:pl-64'
        } transition-all duration-300 min-w-0 max-w-full overflow-x-hidden`}
      >
        {/* Desktop Header */}
        <Header
          setIsOpen={setSidebarOpen}
          isCollapsed={isCollapsed}
          setIsCollapsed={setIsCollapsed}
          onUnreadCountChange={setUnreadCount}
        />

        {/* Redesigned Mobile Header */}
        <MobileHeader
          pageTitle={pageMeta.pageTitle}
          pageSubtitle={pageMeta.subtitle}
          user={user}
          selectedCompany={selectedCompany}
          isAdmin={isAdmin}
          unreadCount={unreadCount}
          notificationsPath="/notifications"
          onLogout={handleLogout}
        />

        <main className="flex-1 pt-3 pb-28 sm:py-6 md:pb-6 min-w-0 max-w-full">
          <div className="px-3 sm:px-6 lg:px-8 mx-auto max-w-7xl min-w-0 w-full">
            <PullToRefreshWrapper>
              <PageTransitionWrapper routeOrder={navConfig.routeOrder}>
                <Outlet />
              </PageTransitionWrapper>
            </PullToRefreshWrapper>
          </div>
        </main>
      </div>

      <MobileBottomNavigation
        primaryItems={navConfig.mobilePrimary}
        moreItems={navConfig.mobileMore}
        unreadCount={unreadCount}
        moreTitle="Operations Menu"
        moreSubtitle="Authorized Maruti Denim modules"
      />
    </div>
  );
};

export default Layout;
