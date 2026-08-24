import React, { useState } from 'react';
import { Layout as AntLayout } from 'antd';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { Outlet } from 'react-router-dom';
import styles from './Layout.module.css';

const { Content } = AntLayout;

export const Layout = () => {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <AntLayout className={styles.layoutContainer}>
      <Sidebar collapsed={collapsed} />
      <AntLayout>
        <Header collapsed={collapsed} setCollapsed={setCollapsed} />
        <Content className={styles.content}>
          <div className={styles.contentInner}>
            <Outlet />
          </div>
        </Content>
      </AntLayout>
    </AntLayout>
  );
};
