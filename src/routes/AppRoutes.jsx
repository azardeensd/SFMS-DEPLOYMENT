import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import AdminRoute from './AdminRoute';
import { Layout as AppLayout } from '../components/common/Layout';
import { Spin } from 'antd';

// ─── Lazy-loaded pages ─────────────────────────────────────────────
const Login = lazy(() => import('../pages/Login/login'));
const Dashboard = lazy(() => import('../pages/Dashboard/dashboard'));
const GenericMaster = lazy(() => import('../pages/GenericMaster'));

// General Masters
const Company = lazy(() => import('../pages/GeneralMasters/company'));
const Plant = lazy(() => import('../pages/GeneralMasters/plant'));
const Dept = lazy(() => import('../pages/GeneralMasters/dept'));
const Employee = lazy(() => import('../pages/GeneralMasters/employee'));
const EmployeeCreate = lazy(() => import('../pages/GeneralMasters/employeeCreate'));
const Shop = lazy(() => import('../pages/GeneralMasters/shop'));
const Module = lazy(() => import('../pages/GeneralMasters/module'));
const Line = lazy(() => import('../pages/GeneralMasters/line'));
const Machine = lazy(() => import('../pages/GeneralMasters/machine'));

const MachineOEEMapping = lazy(() => import('../pages/machineOEEMapping'));
const SmsLevelTimeMapping = lazy(() => import('../pages/smsLevelTimeMapping'));
const SmsSettingsCreate = lazy(() => import('../pages/smsSettingsCreate'));
const AutoMailSettingsCreate = lazy(() => import('../pages/autoMailSettingsCreate'));

// System Masters
const Type = lazy(() => import('../pages/SystemMasters/type'));
const Gap = lazy(() => import('../pages/SystemMasters/gap'));
const RoleMaster = lazy(() => import('../pages/SystemMasters/roleMaster'));

// Transactions
const TrnLineStoppage = lazy(() => import('../pages/Transactions/trnLineStoppage'));

// MIS Reports
const RptDatewiseExcel = lazy(() => import('../pages/MISReports/rptDatewiseExcel'));
const RptLineStoppageBreakdown = lazy(() => import('../pages/MISReports/rptLineStoppageBreakdown'));
const RptLineStoppagePending = lazy(() => import('../pages/MISReports/rptLineStoppagePending'));
const RptLineStoppageReason = lazy(() => import('../pages/MISReports/rptLineStoppageReason'));
const RptLineStoppageMethod3 = lazy(() => import('../pages/MISReports/rptLineStoppageMethod3'));
const RptLineStoppageMethod2 = lazy(() => import('../pages/MISReports/rptLineStoppageMethod2'));
const RptLineStoppageService = lazy(() => import('../pages/MISReports/rptLineStoppageService'));

const SuspenseFallback = (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
    <Spin size="large" description="Loading..." />
  </div>
);

export default function AppRoutes() {
  return (
    <Suspense fallback={SuspenseFallback}>
      <Routes>
        {/* Public */}
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Protected (inside layout) */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            {/* Accessible to all logged-in users (including is_admin=0) */}
            <Route path="/Transaction/TrnLineStoppage" element={<TrnLineStoppage />} />

            {/* Admin-only routes (is_admin=1) */}
            <Route element={<AdminRoute />}>
              <Route path="/Dashboard" element={<Dashboard />} />
              <Route path="/dashboard" element={<Dashboard />} />

              {/* General Masters */}
              <Route path="/GeneralMasters/Company" element={<Company />} />
              <Route path="/GeneralMasters/Plant" element={<Plant />} />
              <Route path="/GeneralMasters/Vendor" element={<GenericMaster type="vendor" />} />
              <Route path="/GeneralMasters/Dept" element={<Dept />} />
              <Route path="/GeneralMasters/Employee" element={<Employee />} />
              <Route path="/GeneralMasters/Employee/Create" element={<EmployeeCreate />} />
              <Route path="/GeneralMasters/Shift" element={<GenericMaster type="shift" />} />
              <Route path="/GeneralMasters/Breakdown" element={<GenericMaster type="breakdown" />} />
              <Route path="/GeneralMasters/Category" element={<GenericMaster type="category" />} />
              <Route path="/GeneralMasters/Group" element={<GenericMaster type="group" />} />
              <Route path="/GeneralMasters/SubGroup" element={<GenericMaster type="subgroup" />} />
              <Route path="/SystemMasters/Type" element={<Type />} />
              <Route path="/GeneralMasters/Phenomena" element={<GenericMaster type="phenomena_mchn" />} />
              <Route path="/GeneralMasters/ClosureReason" element={<GenericMaster type="phenomena_others" />} />
              <Route path="/SystemMasters/Gap" element={<Gap />} />
              <Route path="/GeneralMasters/LineStoppageReasonMapping" element={<GenericMaster type="linestoppage_mapping" />} />

              {/* Masters */}
              <Route path="/GeneralMasters/Shop" element={<Shop />} />
              <Route path="/GeneralMasters/Module" element={<Module />} />
              <Route path="/GeneralMasters/Line" element={<Line />} />
              <Route path="/GeneralMasters/Machine" element={<Machine />} />
              <Route path="/Masters/MachineOEEMapping" element={<MachineOEEMapping />} />
              <Route path="/SystemMasters/Location" element={<GenericMaster type="location" />} />
              <Route path="/Masters/SmsLevelTimeMapping" element={<SmsLevelTimeMapping />} />
              <Route path="/Masters/SMSSettings" element={<GenericMaster type="sms_settings" />} />
              <Route path="/Masters/SMSSettings/Create" element={<SmsSettingsCreate />} />
              <Route path="/Masters/AutoMailSettings" element={<GenericMaster type="automail" />} />
              <Route path="/Masters/AutoMailSettings/Create" element={<AutoMailSettingsCreate />} />
              <Route path="/SystemMasters/Role" element={<RoleMaster />} />

              {/* Transactions */}
              <Route path="/Transaction/DocList" element={<GenericMaster type="doclist" />} />

              {/* Help */}
              <Route path="/Help/DocList" element={<GenericMaster type="doclist" />} />

              {/* MIS Reports */}
              <Route path="/MISReports/LineStoppageBreakdown" element={<RptLineStoppageBreakdown />} />
              <Route path="/MISReports/LineStoppagePending" element={<RptLineStoppagePending />} />
              <Route path="/MISReports/ReasonMapping" element={<RptLineStoppageReason />} />
              <Route path="/MISReports/Service" element={<RptLineStoppageService />} />
              <Route path="/MISReports/Method2" element={<RptLineStoppageMethod2 />} />
              <Route path="/MISReports/Method3" element={<RptLineStoppageMethod3 />} />
              <Route path="/MISReports/DatewiseExcel" element={<RptDatewiseExcel />} />
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/Transaction/TrnLineStoppage" replace />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
