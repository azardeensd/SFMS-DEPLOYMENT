import { useState, useEffect } from 'react';
import api from '../services/api';

export function useRolePermissions(moduleKey) {
  const getStoredUser = () => {
    try {
      const sUser = sessionStorage.getItem('user');
      if (sUser) return JSON.parse(sUser);
      const lUser = localStorage.getItem('user');
      if (lUser) return JSON.parse(lUser);
      const sfmsUser = localStorage.getItem('sfms_user');
      if (sfmsUser) return JSON.parse(sfmsUser);
    } catch (e) {}
    return {};
  };

  const storedUser = getStoredUser();
  const userRole = storedUser?.empGroup || storedUser?.role || (storedUser?.isAdmin ? 'Super Admin' : 'Plant Admin');
  const isSuperAdmin = userRole === 'Super Admin' || storedUser?.isAdmin === 1;

  const [perms, setPerms] = useState(null);
  const [loadingPerms, setLoadingPerms] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function fetchPerms() {
      try {
        const res = await api.get('/role/permissions', { params: { roleName: userRole } });
        if (isMounted && res.data && res.data.permissions) {
          setPerms(res.data.permissions);
        }
      } catch (err) {
        console.error('Error fetching role perms:', err);
      } finally {
        if (isMounted) setLoadingPerms(false);
      }
    }
    if (userRole) {
      fetchPerms();
    } else {
      setLoadingPerms(false);
    }
    return () => { isMounted = false; };
  }, [userRole]);

  if (isSuperAdmin) {
    return { canCreate: true, canEdit: true, canView: true, isSuperAdmin: true, loadingPerms: false };
  }

  const modPerm = perms?.[moduleKey];
  const canCreate = modPerm ? modPerm.create === true : false;
  const canEdit = modPerm ? modPerm.edit === true : false;
  const canView = modPerm ? (modPerm.view === true || modPerm.create === true || modPerm.edit === true) : false;

  return { canCreate, canEdit, canView, isSuperAdmin: false, loadingPerms };
}
