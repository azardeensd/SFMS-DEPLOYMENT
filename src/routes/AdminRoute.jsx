import React, { useContext } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const AdminRoute = () => {
  const { user } = useContext(AuthContext);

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

  if (!hasMasterAccess) {
    return <Navigate to="/Transaction/TrnLineStoppage" replace />;
  }

  return <Outlet />;
};

export default AdminRoute;
