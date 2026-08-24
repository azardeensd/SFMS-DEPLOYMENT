import React from 'react';
import { ConfigProvider, App as AntdApp } from 'antd';
import { AuthProvider } from './context/AuthContext';
import AppRoutes from './routes/AppRoutes';
import { ErrorBoundary } from './components/common/ErrorBoundary';

const themeConfig = {
  token: {
    colorPrimary: '#2563eb',
    colorSuccess: '#10b981',
    colorWarning: '#f59e0b',
    colorError: '#ef4444',
    colorInfo: '#3b82f6',
    colorBgLayout: '#f8fafc',
    colorTextBase: '#0f172a',
    colorTextSecondary: '#475569',
    colorBorder: '#e2e8f0',
    borderRadius: 10,
    fontFamily: "'Plus Jakarta Sans', 'Segoe UI', sans-serif",
  },
  components: {
    Layout: { bodyBg: '#f8fafc', headerBg: '#1B4EF5', siderBg: '#ffffff' },
    Card: { borderRadiusLG: 16 },
    Button: { borderRadius: 10, fontWeight: 600, controlHeight: 40 },
    Table: { headerBg: '#f1f5f9', headerColor: '#334155', headerFontWeight: 700, borderRadius: 12 },
    Modal: { borderRadiusLG: 20 },
    Input: { controlHeight: 40, borderRadius: 10 },
    Select: { controlHeight: 40, borderRadius: 10 },
  }
};

export default function App() {
  return (
    <ConfigProvider theme={themeConfig}>
      <AntdApp>
        <AuthProvider>
          <ErrorBoundary>
            <AppRoutes />
          </ErrorBoundary>
        </AuthProvider>
      </AntdApp>
    </ConfigProvider>
  );
}
