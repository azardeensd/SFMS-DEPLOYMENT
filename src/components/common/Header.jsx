import React, { useContext } from 'react';
import { Layout, Button, Dropdown, Avatar, Typography, Tag } from 'antd';
import { 
  MenuUnfoldOutlined, 
  MenuFoldOutlined, 
  UserOutlined, 
  LogoutOutlined,
  EnvironmentOutlined,
  SafetyCertificateOutlined
} from '@ant-design/icons';
import { AuthContext } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import styles from './Header.module.css';

const { Header: AntHeader } = Layout;
const { Text } = Typography;

export const Header = ({ collapsed, setCollapsed }) => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const username = user?.empName || user?.emp_name || user?.username || 'User';
  const plantCode = user?.plantCode || user?.plant_code || user?.plantName || 'Global';
  const roleName = user?.empGroup || user?.emp_group || user?.role || (Number(user?.isAdmin) === 1 ? 'Super Admin' : 'Plant Admin');

  const handleLogout = () => {
    logout();
    navigate('/Login');
  };

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: <Text strong>{username}</Text>,
    },
    {
      key: 'plant',
      icon: <EnvironmentOutlined />,
      label: <Text type="secondary">Plant: {plantCode}</Text>,
    },
    {
      key: 'role',
      icon: <SafetyCertificateOutlined />,
      label: <Text type="secondary">Role: {roleName}</Text>,
    },
    {
      type: 'divider',
    },
    {
      key: 'logout',
      icon: <LogoutOutlined className={styles.logoutIcon} />,
      label: <span className={styles.logoutLabel}>Sign Out</span>,
      onClick: handleLogout,
    },
  ];

  return (
    <AntHeader className={styles.header}>
      {/* Left Side: Toggle & App Title */}
      <div className={styles.headerLeft}>
        <Button
          type="text"
          icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          onClick={() => setCollapsed(!collapsed)}
          className={styles.toggleBtn}
        />
        <span className={styles.title}>
          Shop Floor Management System
        </span>
      </div>

      {/* Right Side: Username, Plant, Role */}
      <div className={styles.headerRight}>
        {/* Plant Badge */}
        <Tag icon={<EnvironmentOutlined />} className={styles.plantBadge}>
          {plantCode}
        </Tag>

        {/* Role Badge */}
        <Tag icon={<SafetyCertificateOutlined />} className={styles.roleBadge}>
          {roleName}
        </Tag>

        {/* User Profile Dropdown */}
        <Dropdown menu={{ items: userMenuItems }} trigger={['click']} placement="bottomRight">
          <div className={styles.profileWrapper}>
            <Avatar className={styles.avatar} icon={<UserOutlined />} />
            <span className={styles.profileText}>{username}</span>
          </div>
        </Dropdown>
      </div>
    </AntHeader>
  );
};
