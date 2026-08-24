import React, { useState, useEffect, useContext } from 'react';
import { Layout, Menu } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { PlusOutlined, MinusOutlined } from '@ant-design/icons';
import raneLogo from '../../assets/rane-logo.png';
import styles from './Sidebar.module.css';
import {
  FcAreaChart,
  FcServices,
  FcFactory,
  FcShop,
  FcOrganization,
  FcConferenceCall,
  FcCalendar,
  FcHighPriority,
  FcBookmark,
  FcMindMap,
  FcGenealogy,
  FcRules,
  FcElectricity,
  FcDoNotInsert,
  FcDatabase,
  FcFolder,
  FcTimeline,
  FcAutomotive,
  FcGlobe,
  FcEngineering,
  FcProcess,
  FcExpired,
  FcBarChart,
  FcDocument,
} from 'react-icons/fc';

import api from '../../services/api';

const { Sider } = Layout;

export const Sidebar = ({ collapsed }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useContext(AuthContext);
  const [openKeys, setOpenKeys] = useState([]);
  const [rolePerms, setRolePerms] = useState(null);

  const getStoredUser = () => {
    if (user && (user.empGroup || user.role || user.isAdmin !== undefined)) return user;
    try {
      const sUser = sessionStorage.getItem('user');
      if (sUser) return JSON.parse(sUser);
    } catch (e) {}
    return user || {};
  };

  const storedUser = getStoredUser();
  const userRole = storedUser?.empGroup || storedUser?.role || (Number(storedUser?.isAdmin) === 1 ? 'Super Admin' : 'Plant Admin');
  const isSuperAdmin = userRole === 'Super Admin' || Number(storedUser?.isAdmin) === 1;
  const isPlantAdmin = userRole === 'Plant Admin';
  const hasMasterAccess = isSuperAdmin || isPlantAdmin;

  useEffect(() => {
    async function fetchPermissions() {
      try {
        const res = await api.get('/role/permissions', { params: { roleName: userRole } });
        if (res.data && res.data.permissions) {
          setRolePerms(res.data.permissions);
        }
      } catch (err) {
        console.error('Error loading sidebar role permissions:', err);
      }
    }
    if (userRole) {
      fetchPermissions();
    }
  }, [userRole]);

  const isViewAllowed = (modKey) => {
    if (isSuperAdmin) return true;
    if (!rolePerms) {
      if (isPlantAdmin) return true;
      return modKey === 'trn_line_stoppage' || modKey === 'mis_reports' || modKey === 'dashboard';
    }
    const p = rolePerms[modKey];
    if (!p) return false;
    return p.view === true || p.create === true || p.edit === true;
  };

  const rootSubmenuKeys = ['general-masters', 'masters-menu', 'transactions-menu', 'reports-menu'];

  const generalMasterChildren = [
    { key: '/GeneralMasters/Company',   mod: 'company',   icon: <FcShop style={{ fontSize: '16px' }} />, label: 'Company' },
    { key: '/GeneralMasters/Plant',     mod: 'plant',     icon: <FcFactory style={{ fontSize: '16px' }} />, label: 'Plant' },
    { key: '/GeneralMasters/Dept',      mod: 'dept',      icon: <FcOrganization style={{ fontSize: '16px' }} />, label: 'Department' },
    { key: '/GeneralMasters/Employee',  mod: 'employee',  icon: <FcConferenceCall style={{ fontSize: '16px' }} />, label: 'Employee' },
    { key: '/SystemMasters/Type',       mod: 'problem_type', icon: <FcRules style={{ fontSize: '16px' }} />, label: 'Problem Type' },
    { key: '/GeneralMasters/Shop',      mod: 'shop',      icon: <FcShop style={{ fontSize: '16px' }} />, label: 'Shop' },
    { key: '/GeneralMasters/Module',    mod: 'module',    icon: <FcFolder style={{ fontSize: '16px' }} />, label: 'Module' },
    { key: '/Masters/SmsLevelTimeMapping', mod: 'sms_level_time', icon: <FcTimeline style={{ fontSize: '16px' }} />, label: 'SMS Time Mapping' },
    { key: '/SystemMasters/Role',       mod: 'role_master', icon: <FcRules style={{ fontSize: '16px' }} />, label: 'Role Master' },
  ].filter(item => (item.mod === 'role_master' || item.mod === 'sms_level_time') ? isSuperAdmin : isViewAllowed(item.mod));

  const plantMasterChildren = [
    { key: '/GeneralMasters/Vendor',            mod: 'vendor',            icon: <FcShop style={{ fontSize: '16px' }} />, label: 'Vendor' },
    { key: '/GeneralMasters/Shift',             mod: 'shift',             icon: <FcCalendar style={{ fontSize: '16px' }} />, label: 'Shift Master' },
    { key: '/GeneralMasters/Breakdown',         mod: 'breakdown',         icon: <FcHighPriority style={{ fontSize: '16px' }} />, label: 'Breakdown' },
    { key: '/GeneralMasters/Category',          mod: 'category',          icon: <FcBookmark style={{ fontSize: '16px' }} />, label: 'Category' },
    { key: '/GeneralMasters/Group',             mod: 'group',             icon: <FcMindMap style={{ fontSize: '16px' }} />, label: 'Group' },
    { key: '/GeneralMasters/SubGroup',          mod: 'subgroup',          icon: <FcGenealogy style={{ fontSize: '16px' }} />, label: 'Sub Group' },
    { key: '/GeneralMasters/Phenomena',         mod: 'phenomena_mchn',    icon: <FcElectricity style={{ fontSize: '16px' }} />, label: 'Phenomena (Machine)' },
    { key: '/GeneralMasters/ClosureReason',     mod: 'phenomena_others',  icon: <FcProcess style={{ fontSize: '16px' }} />, label: 'Phenomena (Man/Method)' },
    { key: '/SystemMasters/Gap',                mod: 'gap',               icon: <FcDoNotInsert style={{ fontSize: '16px' }} />, label: 'Gap Reason (Stoppage)' },
    { key: '/GeneralMasters/LineStoppageReasonMapping', mod: 'linestoppage_mapping', icon: <FcRules style={{ fontSize: '16px' }} />, label: 'Line Stoppage Reason Mapping' },
    { key: '/GeneralMasters/Line',              mod: 'line',              icon: <FcTimeline style={{ fontSize: '16px' }} />, label: 'Line Master' },
    { key: '/GeneralMasters/Machine',           mod: 'machine',           icon: <FcAutomotive style={{ fontSize: '16px' }} />, label: 'Machine Master' },
    { key: '/Masters/MachineOEEMapping',        mod: 'machine_oee',       icon: <FcProcess style={{ fontSize: '16px' }} />, label: 'Machine OEE Mapping' },
    { key: '/SystemMasters/Location',           mod: 'location',          icon: <FcGlobe style={{ fontSize: '16px' }} />, label: 'Functional Location' },
    { key: '/Masters/SMSSettings',              mod: 'sms_settings',       icon: <FcRules style={{ fontSize: '16px' }} />, label: 'SMS Setting' },
    { key: '/Masters/AutoMailSettings',         mod: 'automail',          icon: <FcServices style={{ fontSize: '16px' }} />, label: 'Auto Mail Setting' },
  ].filter(item => isViewAllowed(item.mod));

  const txnChildren = [
    { key: '/Transaction/TrnLineStoppage', icon: <FcExpired style={{ fontSize: '16px' }} />, label: 'Line Stoppage' },
  ].filter(item => item.key === '/Transaction/TrnLineStoppage' || isViewAllowed('trn_line_stoppage'));

  const helpChildren = [
    { key: '/Help/DocList', icon: <FcDocument style={{ fontSize: '16px' }} />, label: 'Document List' }
  ];

  const reportsChildren = [
    { key: '/MISReports/LineStoppageBreakdown', icon: <FcDocument style={{ fontSize: '16px' }} />, label: 'Line Stoppage-Breakdown' },
    { key: '/MISReports/LineStoppagePending',   icon: <FcDocument style={{ fontSize: '16px' }} />, label: 'Line Stoppage breakdown Pending' },
    { key: '/MISReports/ReasonMapping',        icon: <FcDocument style={{ fontSize: '16px' }} />, label: 'Line Stoppage Reason Report' },
    { key: '/MISReports/Service',              icon: <FcDocument style={{ fontSize: '16px' }} />, label: 'Line Stoppage-Service' },
    { key: '/MISReports/Method2',              icon: <FcDocument style={{ fontSize: '16px' }} />, label: 'Line Stoppage-Method2' },
    { key: '/MISReports/Method3',              icon: <FcDocument style={{ fontSize: '16px' }} />, label: 'Line Stoppage-Method3' },
    { key: '/MISReports/DatewiseExcel',        icon: <FcDocument style={{ fontSize: '16px' }} />, label: 'Datewise Excel' },
  ];

  const menuItems = [
    ...(isViewAllowed('dashboard') ? [{
      key: '/Dashboard',
      icon: <FcAreaChart style={{ fontSize: '18px' }} />,
      label: 'Dashboard',
    }] : []),
    ...(generalMasterChildren.length > 0 ? [{
      key: 'general-masters',
      icon: <FcServices style={{ fontSize: '18px' }} />,
      label: 'General Masters',
      children: generalMasterChildren,
    }] : []),
    ...(plantMasterChildren.length > 0 ? [{
      key: 'masters-menu',
      icon: <FcDatabase style={{ fontSize: '18px' }} />,
      label: 'Plant Masters',
      children: plantMasterChildren,
    }] : []),
    ...(txnChildren.length > 0 ? [{
      key: 'transactions-menu',
      icon: <FcProcess style={{ fontSize: '18px' }} />,
      label: 'Transactions',
      children: txnChildren,
    }] : []),
    ...(isViewAllowed('mis_reports') && reportsChildren.length > 0 ? [{
      key: 'reports-menu',
      icon: <FcBarChart style={{ fontSize: '18px' }} />,
      label: 'MIS Reports',
      children: reportsChildren,
    }] : []),
    {
      key: 'help-menu',
      icon: <FcDocument style={{ fontSize: '18px' }} />,
      label: 'Help',
      children: helpChildren,
    }
  ];

  const onOpenChange = (keys) => {
    const latestOpenKey = keys.find(key => openKeys.indexOf(key) === -1);
    if (!rootSubmenuKeys.includes(latestOpenKey)) {
      setOpenKeys(keys);
    } else {
      setOpenKeys(latestOpenKey ? [latestOpenKey] : []);
    }
  };

  useEffect(() => {
    const path = location.pathname;
    if (!path || path === '/' || path === '/Dashboard') {
      setOpenKeys([]);
      return;
    }

    let foundParentKey = null;
    for (const item of menuItems) {
      if (item.children) {
        const hasMatch = item.children.some(c => path === c.key || path.startsWith(c.key + '/'));
        if (hasMatch) {
          foundParentKey = item.key;
          break;
        }
      }
    }

    if (foundParentKey) {
      setOpenKeys([foundParentKey]);
    } else {
      if (path.startsWith('/GeneralMasters/') || path.startsWith('/SystemMasters/')) {
        setOpenKeys(['general-masters']);
      } else if (path.startsWith('/Transaction/')) {
        setOpenKeys(['transactions-menu']);
      } else if (path.startsWith('/MISReports/')) {
        setOpenKeys(['reports-menu']);
      } else {
        setOpenKeys([]);
      }
    }
  }, [location.pathname, rolePerms]);

  return (
    <Sider
      trigger={null}
      collapsible
      collapsed={collapsed}
      width={260}
      theme="light"
      className={styles.sider}
    >
      <div className={styles.logoContainer}>
        {!collapsed ? (
          <div className={styles.fullLogo}>
            <img src={raneLogo} alt="Rane Logo" className={styles.logoImg} />
          </div>
        ) : (
          <img src={raneLogo} alt="Rane Logo" className={styles.collapsedLogoImg} />
        )}
      </div>
      <Menu
        mode="inline"
        selectedKeys={[location.pathname]}
        openKeys={collapsed ? [] : openKeys}
        onOpenChange={onOpenChange}
        onClick={({ key }) => navigate(key)}
        expandIcon={({ isOpen }) => (
          isOpen ? (
            <MinusOutlined style={{ fontSize: '13px', color: '#1d4ed8', fontWeight: 'bold' }} />
          ) : (
            <PlusOutlined style={{ fontSize: '13px', color: '#64748b', fontWeight: 'bold' }} />
          )
        )}
        items={menuItems}
        className={styles.menu}
      />
    </Sider>
  );
};
