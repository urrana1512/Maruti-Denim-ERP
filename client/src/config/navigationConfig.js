import {
  LayoutDashboard,
  FileText,
  PlusSquare,
  Plus,
  ArrowRightLeft,
  BarChart3,
  Layers,
  Building2,
  Shield,
  ShieldCheck,
  Bell,
  History,
  Users,
  ClipboardList,
  PackageCheck,
  Database,
  AlertTriangle,
  Settings
} from 'lucide-react';

/**
 * Single source of truth for Navigation across Desktop Sidebars,
 * Mobile Bottom Navigation, Mobile More Menu, Header Titles, and Page Transitions.
 */

export function getAppNavigation({ hasPermission = () => true, isAdmin = false } = {}) {
  const canCreateGp = hasPermission('gate_pass_create');

  const rawItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      mobileLabel: 'Home',
      pageTitle: 'Dashboard Overview',
      subtitle: 'Live operations summary',
      icon: LayoutDashboard,
      path: '/dashboard',
      perm: null,
      section: 'main',
      mobileSlot: 'primary',
      mobileOrder: 1
    },
    {
      id: 'gate_pass_add',
      label: 'Add Gate Pass',
      mobileLabel: 'New Pass',
      pageTitle: 'Create Gate Pass',
      subtitle: 'Issue returnable / non-returnable pass',
      icon: PlusSquare,
      mobileIcon: Plus,
      path: '/gate-pass/add',
      perm: 'gate_pass_create',
      section: 'main',
      mobileSlot: canCreateGp ? 'center' : 'more',
      mobileOrder: 3
    },
    {
      id: 'gate_pass_manage',
      label: 'Manage Gate Pass',
      mobileLabel: 'Passes',
      pageTitle: 'Manage Gate Passes',
      subtitle: 'Search, approve & print passes',
      icon: FileText,
      path: '/gate-pass/manage',
      perm: 'gate_pass_read',
      section: 'main',
      mobileSlot: 'primary',
      mobileOrder: 2
    },
    {
      id: 'material_inward_create',
      label: 'Create Material Inward',
      mobileLabel: 'Inward',
      pageTitle: 'Material Inward',
      subtitle: 'Log incoming return materials',
      icon: ArrowRightLeft,
      path: '/material-inward',
      perm: 'material_inward_read',
      end: true,
      section: 'main',
      mobileSlot: 'primary',
      mobileOrder: 4
    },
    {
      id: 'material_inward_manage',
      label: 'Manage Material Inward',
      mobileLabel: 'Inward List',
      pageTitle: 'Manage Material Inward',
      subtitle: 'GP-wise receipt register',
      icon: ClipboardList,
      path: '/material-inward/manage',
      perm: 'material_inward_read',
      section: 'main',
      mobileSlot: 'more',
      mobileOrder: 5
    },
    {
      id: 'notifications',
      label: 'Notifications',
      mobileLabel: 'Alerts',
      pageTitle: 'Notifications Inbox',
      subtitle: 'Alerts & approval updates',
      icon: Bell,
      path: '/notifications',
      perm: null,
      badgeKey: 'notifications',
      section: 'main',
      mobileSlot: 'more',
      mobileOrder: 6
    },
    {
      id: 'activity',
      label: isAdmin ? 'Audit Logs' : 'My Activity',
      mobileLabel: isAdmin ? 'Audit' : 'Activity',
      pageTitle: isAdmin ? 'Company Audit Logs' : 'My Activity History',
      subtitle: 'Operational action trail',
      icon: History,
      path: isAdmin ? '/admin/audit-logs' : '/my-activity',
      perm: null,
      section: 'main',
      mobileSlot: 'more',
      mobileOrder: 7
    },
    {
      id: 'reports',
      label: 'Reports & MIS',
      mobileLabel: 'Reports',
      pageTitle: 'Reports & MIS Analytics',
      subtitle: 'MIS registers & Excel exports',
      icon: BarChart3,
      path: '/reports',
      perm: 'reports_view',
      section: 'main',
      // Promote Reports to bottom bar if user does not have center quick-create permission
      mobileSlot: canCreateGp ? 'more' : 'primary',
      mobileOrder: canCreateGp ? 8 : 3
    },
    {
      id: 'master_items',
      label: 'Item Description',
      mobileLabel: 'Items',
      pageTitle: 'Item Master Management',
      subtitle: 'Item catalog & units',
      icon: Layers,
      path: '/master-data/items',
      perm: 'master_data_read',
      section: 'master',
      mobileSlot: 'more',
      mobileOrder: 9
    },
    {
      id: 'master_vendors',
      label: 'Vendor Name',
      mobileLabel: 'Vendors',
      pageTitle: 'Vendor Master Management',
      subtitle: 'Vendor directory & GSTIN',
      icon: Building2,
      path: '/master-data/vendors',
      perm: 'master_data_read',
      section: 'master',
      mobileSlot: 'more',
      mobileOrder: 10
    }
  ];

  if (isAdmin) {
    rawItems.push({
      id: 'admin_panel',
      label: 'Admin Panel',
      mobileLabel: 'Admin',
      pageTitle: 'Admin Dashboard',
      subtitle: 'Users, Roles & Company Controls',
      icon: Shield,
      path: '/admin/dashboard',
      perm: null,
      section: 'admin',
      mobileSlot: 'more',
      mobileOrder: 11,
      highlight: true
    });
  }

  const permitted = rawItems.filter((item) => !item.perm || hasPermission(item.perm));

  const sidebarMain = permitted.filter((i) => i.section === 'main');
  const sidebarMaster = permitted.filter((i) => i.section === 'master');
  const sidebarAdmin = permitted.filter((i) => i.section === 'admin');

  const mobilePrimary = permitted
    .filter((i) => i.mobileSlot === 'primary' || i.mobileSlot === 'center')
    .sort((a, b) => a.mobileOrder - b.mobileOrder);

  const mobileMore = permitted
    .filter((i) => i.mobileSlot === 'more')
    .sort((a, b) => a.mobileOrder - b.mobileOrder);

  const routeOrder = [...mobilePrimary.map((i) => i.path)];

  return {
    all: permitted,
    sidebarMain,
    sidebarMaster,
    sidebarAdmin,
    mobilePrimary,
    mobileMore,
    routeOrder
  };
}

export function getAdminNavigation() {
  const items = [
    {
      id: 'admin_dashboard',
      label: 'Dashboard Overview',
      mobileLabel: 'Overview',
      pageTitle: 'Dashboard Overview',
      subtitle: 'Company administration overview',
      icon: LayoutDashboard,
      path: '/admin/dashboard',
      end: true,
      mobileSlot: 'primary',
      mobileOrder: 1
    },
    {
      id: 'admin_users',
      label: 'User Management',
      mobileLabel: 'Users',
      pageTitle: 'User Management',
      subtitle: 'Approve & manage staff',
      icon: Users,
      path: '/admin/users',
      mobileSlot: 'primary',
      mobileOrder: 2
    },
    {
      id: 'admin_roles',
      label: 'Roles & RBAC',
      mobileLabel: 'Roles',
      pageTitle: 'Roles & RBAC Control',
      subtitle: 'Permissions matrix',
      icon: ShieldCheck,
      path: '/admin/roles',
      mobileSlot: 'more',
      mobileOrder: 5
    },
    {
      id: 'admin_gate_passes',
      label: 'Gate Pass Control',
      mobileLabel: 'Passes',
      pageTitle: 'Gate Pass Control',
      subtitle: 'Force-close & audit passes',
      icon: FileText,
      path: '/admin/gate-passes',
      mobileSlot: 'primary',
      mobileOrder: 3
    },
    {
      id: 'admin_inwards',
      label: 'Returnable & Inwards',
      mobileLabel: 'Inwards',
      pageTitle: 'Returnable & Inward Control',
      subtitle: 'Return tracking & locks',
      icon: PackageCheck,
      path: '/admin/returnable-materials',
      mobileSlot: 'primary',
      mobileOrder: 4
    },
    {
      id: 'admin_master',
      label: 'Master Data',
      mobileLabel: 'Master',
      pageTitle: 'Master Data Administration',
      subtitle: 'Items & Vendors governance',
      icon: Database,
      path: '/admin/master-data',
      mobileSlot: 'more',
      mobileOrder: 6
    },
    {
      id: 'admin_notifications',
      label: 'Notifications',
      mobileLabel: 'Alerts',
      pageTitle: 'Company Notifications Inbox',
      subtitle: 'Company system alerts',
      icon: Bell,
      path: '/admin/notifications',
      badgeKey: 'notifications',
      mobileSlot: 'more',
      mobileOrder: 7
    },
    {
      id: 'admin_reports',
      label: 'MIS & Reports',
      mobileLabel: 'Reports',
      pageTitle: 'MIS & Corporate Reports',
      subtitle: 'Corporate analytics & Excel',
      icon: BarChart3,
      path: '/admin/reports',
      mobileSlot: 'more',
      mobileOrder: 8
    },
    {
      id: 'admin_audit',
      label: 'Company Audit Logs',
      mobileLabel: 'Audit Logs',
      pageTitle: 'Company Audit Logs',
      subtitle: 'Full security audit trail',
      icon: History,
      path: '/admin/audit-logs',
      mobileSlot: 'more',
      mobileOrder: 9
    },
    {
      id: 'operations_mode',
      label: 'Operations View',
      mobileLabel: 'Operations',
      subtitle: 'Switch to Staff Gate Pass & Inward view',
      icon: ArrowRightLeft,
      path: '/dashboard',
      mobileSlot: 'more',
      mobileOrder: 10,
      mobileOnly: true,
      highlight: true
    }
  ];

  const sidebarItems = items.filter((i) => !i.mobileOnly);
  const mobilePrimary = items.filter((i) => i.mobileSlot === 'primary').sort((a, b) => a.mobileOrder - b.mobileOrder);
  const mobileMore = items.filter((i) => i.mobileSlot === 'more').sort((a, b) => a.mobileOrder - b.mobileOrder);
  const routeOrder = mobilePrimary.map((i) => i.path);

  return {
    all: items,
    sidebarItems,
    mobilePrimary,
    mobileMore,
    routeOrder
  };
}

export function getSuperAdminNavigation(currentCompany = 'ALL') {
  const withQuery = (path) => (currentCompany && currentCompany !== 'ALL' ? `${path}?companyCode=${currentCompany}` : path);

  const items = [
    {
      id: 'sa_dashboard',
      label: 'Platform Dashboard',
      mobileLabel: 'Overview',
      pageTitle: 'Platform Dashboard Overview',
      subtitle: 'Multi-company executive metrics',
      icon: LayoutDashboard,
      basePath: '/superadmin/dashboard',
      path: withQuery('/superadmin/dashboard'),
      end: true,
      mobileSlot: 'primary',
      mobileOrder: 1