import React, { useState, useEffect } from 'react';
import { Table, Checkbox, Select, Button, message } from 'antd';
import { FcRules } from 'react-icons/fc';
import api from '../../services/api';
import saveIcon from '../../assets/save-icon.png';
import styles from './roleMaster.module.css';

const { Option } = Select;

const MODULE_LIST = [
  { key: 'dashboard', name: 'Reports Dashboard', category: 'Analytics' },
  { key: 'company', name: 'Company Master', category: 'General Masters' },
  { key: 'plant', name: 'Plant Master', category: 'General Masters' },
  { key: 'vendor', name: 'Vendor Master', category: 'General Masters' },
  { key: 'dept', name: 'Department Master', category: 'General Masters' },
  { key: 'employee', name: 'Employee Master', category: 'General Masters' },
  { key: 'shift', name: 'Shift Master', category: 'General Masters' },
  { key: 'breakdown', name: 'Breakdown Master', category: 'General Masters' },
  { key: 'category', name: 'Category Master', category: 'General Masters' },
  { key: 'group', name: 'Group Master', category: 'General Masters' },
  { key: 'subgroup', name: 'Sub Group Master', category: 'General Masters' },
  { key: 'problem_type', name: 'Problem Type Master', category: 'System Masters' },
  { key: 'phenomena_mchn', name: 'Phenomena (Machine)', category: 'General Masters' },
  { key: 'phenomena_others', name: 'Phenomena (Closure)', category: 'General Masters' },
  { key: 'gap', name: 'Line Stoppage Reason Master', category: 'System Masters' },
  { key: 'linestoppage_mapping', name: 'Line Stoppage Reason Mapping', category: 'General Masters' },
  { key: 'shop', name: 'Shop Master', category: 'Masters' },
  { key: 'module', name: 'Module Master', category: 'Masters' },
  { key: 'line', name: 'Line Master', category: 'Masters' },
  { key: 'machine', name: 'Machine Master', category: 'Masters' },
  { key: 'machine_oee', name: 'Machine OEE Mapping', category: 'Masters' },
  { key: 'location', name: 'Functional Location', category: 'System Masters' },
  { key: 'sms_level_time', name: 'SMS Level and Time Mapping', category: 'Masters' },
  { key: 'sms_settings', name: 'SMS Settings', category: 'Masters' },
  { key: 'automail', name: 'Automail Settings', category: 'Masters' },
  { key: 'trn_line_stoppage', name: 'Line Stoppage Transaction', category: 'Transactions' },
  { key: 'mis_reports', name: 'MIS Reports', category: 'Reports' },
];

export default function RoleMaster() {
  const [selectedRole, setSelectedRole] = useState('Plant Admin');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // Permissions State: { moduleKey: { view: true, edit: false, create: false } }
  const [permissions, setPermissions] = useState({});

  useEffect(() => {
    fetchRolePermissions(selectedRole);
  }, [selectedRole]);

  const fetchRolePermissions = async (roleName) => {
    setLoading(true);
    try {
      const res = await api.get('/role/permissions', { params: { roleName } });
      if (res.data && res.data.permissions && Object.keys(res.data.permissions).length > 0) {
        setPermissions(res.data.permissions);
      } else {
        // Fallback default permissions
        const initialPerms = {};
        MODULE_LIST.forEach(m => {
          if (roleName === 'Super Admin') {
            initialPerms[m.key] = { view: true, edit: true, create: true };
          } else if (roleName === 'Plant Admin') {
            initialPerms[m.key] = { 
              view: true, 
              edit: m.category !== 'General Masters', 
              create: m.category !== 'General Masters' 
            };
          } else {
            const isTxn = m.key === 'trn_line_stoppage';
            initialPerms[m.key] = {
              view: isTxn || m.category === 'Reports',
              edit: false,
              create: isTxn
            };
          }
        });
        setPermissions(initialPerms);
      }
    } catch (err) {
      console.error('Error fetching role permissions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = (moduleKey, action, checked) => {
    setPermissions(prev => {
      const cur = prev[moduleKey] || { view: false, create: false, edit: false };
      const updated = { ...cur, [action]: checked };
      if ((action === 'create' || action === 'edit') && checked) {
        updated.view = true;
      }
      if (action === 'view' && !checked) {
        updated.create = false;
        updated.edit = false;
      }
      return { ...prev, [moduleKey]: updated };
    });
  };

  const handleSaveRole = async () => {
    setSaving(true);
    try {
      await api.post('/role/save', {
        roleName: selectedRole,
        permissions
      });
      message.success(`Permissions updated and stored in SFMS DB for ${selectedRole}`);
    } catch (err) {
      console.error('Failed to save role permissions:', err);
      message.error('Failed to update role permissions in DB');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      title: 'Sl.No',
      key: 'sl_no',
      width: 80,
      align: 'center',
      render: (_, __, idx) => (
        <span style={{ fontWeight: 600, color: '#64748b' }}>{idx + 1}</span>
      ),
    },
    {
      title: 'Module Name',
      dataIndex: 'name',
      key: 'name',
      render: (name) => (
        <div className={styles.moduleName}>
          <span>{name}</span>
        </div>
      )
    },
    {
      title: 'View Access',
      key: 'view',
      align: 'center',
      width: 150,
      render: (_, record) => (
        <Checkbox
          className={styles.checkboxView}
          checked={permissions[record.key]?.view || false}
          onChange={(e) => handleToggle(record.key, 'view', e.target.checked)}
        />
      )
    },
    {
      title: 'Create Access',
      key: 'create',
      align: 'center',
      width: 150,
      render: (_, record) => (
        <Checkbox
          className={styles.checkboxCreate}
          checked={permissions[record.key]?.create || false}
          onChange={(e) => handleToggle(record.key, 'create', e.target.checked)}
        />
      )
    },
    {
      title: 'Edit Access',
      key: 'edit',
      align: 'center',
      width: 150,
      render: (_, record) => (
        <Checkbox
          className={styles.checkboxEdit}
          checked={permissions[record.key]?.edit || false}
          onChange={(e) => handleToggle(record.key, 'edit', e.target.checked)}
        />
      )
    },
  ];

  return (
    <div className={styles.container}>
      {/* Header Section */}
      <div className={styles.headerCard}>
        <div className={styles.headerFlex}>
          <div className={styles.titleGroup}>
            <div className={styles.iconBadge}>
              <FcRules />
            </div>
            <div>
              <h2 className={styles.pageTitle}>Role Access Management Master</h2>
              <p className={styles.pageSubtitle}>Configure granular view, create, and edit permissions per role</p>
            </div>
          </div>

          <div className={styles.controlsWrapper}>
            <div className={styles.roleSelectorWrapper}>
              <span className={styles.roleLabel}>Target Role:</span>
              <Select
                value={selectedRole}
                onChange={setSelectedRole}
                className={styles.roleSelect}
                size="large"
              >
                <Option value="Super Admin">Super Admin (All Plants Access)</Option>
                <Option value="Plant Admin">Plant Admin (Single Plant Access)</Option>
                <Option value="User">User (Line Stoppage Operator / Viewer)</Option>
              </Select>
            </div>

            <Button
              type="text"
              title="Save Role Permissions"
              icon={<img src={saveIcon} alt="Save" style={{ width: '32px', height: '32px', objectFit: 'contain' }} />}
              onClick={handleSaveRole}
              loading={saving}
              className={styles.saveBtn}
              style={{ border: 'none', background: 'transparent', boxShadow: 'none', padding: 0, cursor: 'pointer' }}
            />
          </div>
        </div>
      </div>

      {/* Main Table Section */}
      <div className={styles.mainCard}>
        <div className={styles.cardHeaderBar}>
          <div className={styles.cardHeaderTitle}>
            <span>Module Permission Matrix</span>
            <span className={styles.roleBadge}>{selectedRole}</span>
          </div>
        </div>

        <div className={styles.tableContainer}>
          <Table
            className={styles.customTable}
            loading={loading}
            columns={columns}
            dataSource={MODULE_LIST}
            rowKey="key"
            pagination={false}
            bordered={false}
            size="middle"
          />
        </div>
      </div>
    </div>
  );
}
