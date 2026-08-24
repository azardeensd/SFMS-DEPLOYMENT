import React, { useEffect, useState } from 'react';
import { DataGrid } from '../../components/common/DataGrid';
import { Modal, Form, Input, Select, Button, Space, message, Switch } from 'antd';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../../services/api';
import { useRolePermissions } from '../../hooks/useRolePermissions';
import { EditOutlined } from '@ant-design/icons';
import { FcFolder, FcSettings } from 'react-icons/fc';
import saveIcon from '../../assets/save-icon.png';
import cancelIcon from '../../assets/cancel-icon.png';
import styles from './module.module.css';

const moduleSchema = z.object({
  module_name: z.string().min(2, 'Module Name must be at least 2 characters'),
  plant_code: z.string().min(1, 'Plant is required'),
  shop_code: z.string().optional(),
});

export default function Module() {
  const [data, setData] = useState([]);
  const [plants, setPlants] = useState([]);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const { canCreate, canEdit } = useRolePermissions('module');

  const { handleSubmit, setValue, trigger, watch, formState: { errors }, reset } = useForm({
    resolver: zodResolver(moduleSchema),
    defaultValues: { module_code: '', module_name: '', plant_code: '', shop_code: '' }
  });

  const getStoredUser = () => {
    try {
      const sUser = sessionStorage.getItem('user');
      if (sUser) return JSON.parse(sUser);
      const lUser = localStorage.getItem('user');
      if (lUser) return JSON.parse(lUser);
    } catch (e) {}
    return {};
  };

  const storedUser = getStoredUser();
  const userPlantCode = storedUser?.plantCode || storedUser?.plant_code;
  const userRole = storedUser?.empGroup || storedUser?.role || (storedUser?.isAdmin ? 'Super Admin' : 'Plant Admin');
  const isSuperAdmin = userRole === 'Super Admin' || storedUser?.isAdmin === 1 || userPlantCode === 'all' || userPlantCode === '*';

  const selectedPlant = watch('plant_code');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [modRes, plantRes, shopRes] = await Promise.all([api.get('/module'), api.get('/plant'), api.get('/shop')]);
      let modsData = Array.isArray(modRes.data) ? modRes.data : [];
      if (!isSuperAdmin && userPlantCode) {
        modsData = modsData.filter(m => String(m.plant_code || m.Plant_Code || '').trim() === String(userPlantCode).trim());
      }
      setData(modsData);
      setPlants(plantRes.data);
      setShops(shopRes.data);
    } catch (err) {
      message.error('Failed to load module data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const filteredShops = shops.filter(s => !selectedPlant || String(s.plant_code || s.Plant_Code || '').trim() === String(selectedPlant).trim());

  const showAddModal = () => { 
    setEditing(null); 
    reset({
      module_code: '',
      module_name: '',
      plant_code: (!isSuperAdmin && userPlantCode) ? String(userPlantCode) : '',
      shop_code: ''
    }); 
    setIsModalOpen(true); 
  };
  const showEditModal = (r) => {
    setEditing(r);
    reset({ module_code: r.module_code, module_name: r.module_name, plant_code: r.plant_code, shop_code: r.shop_code || '' });
    setIsModalOpen(true);
  };

  const handleSave = async (formData) => {
    try {
      const payload = { ...formData };
      if (!isSuperAdmin && userPlantCode) {
        payload.plant_code = userPlantCode;
      }
      if (editing) {
        await api.put(`/module/${editing.module_code}`, payload);
        message.success('Module updated.');
      } else {
        await api.post('/module', payload);
        message.success('Module created.');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      message.error(err.response?.data?.message || 'Error saving module.');
    }
  };

  const handleToggleStatus = async (record, checked) => {
    const newStatus = checked ? 'N' : 'Y';
    setData(prev => prev.map(r => String(r.module_code) === String(record.module_code) ? { ...r, del_status: newStatus, Del_Status: newStatus } : r));
    try {
      await api.put(`/module/${record.module_code}`, { del_status: newStatus });
      message.success(`Module status changed to ${checked ? 'Active' : 'Inactive'}.`);
    } catch (err) {
      console.error(err);
      message.error('Failed to update module status.');
      fetchData();
    }
  };

  const columns = [
    { title: 'Plant Code', dataIndex: 'plant_name', key: 'plant_name', render: (val, r) => val || r.plant_code || '-' },
    { title: 'Module Name', dataIndex: 'module_name', key: 'module_name' },
    {
      title: 'Status',
      key: 'status',
      render: (_, record) => {
        const delVal = record.del_status ?? record.Del_Status;
        const isActive = String(delVal).toUpperCase() === 'N' || delVal === null || delVal === undefined;
        return (
          <Switch
            checked={isActive}
            disabled={!canEdit}
            onChange={(checked) => handleToggleStatus(record, checked)}
            checkedChildren="Active"
            unCheckedChildren="Inactive"
            style={{
              backgroundColor: isActive ? '#16a34a' : '#ef4444'
            }}
          />
        );
      }
    },
    {
      title: 'Action', key: 'action',
      render: (_, record) => (
        <Space>
          <Button 
            type="text" 
            icon={<EditOutlined style={{ fontSize: '18px', color: '#2563eb' }} />} 
            onClick={() => showEditModal(record)} 
            title="Edit"
            style={{
              backgroundColor: '#eff6ff',
              borderRadius: '8px',
              padding: '6px',
              border: '1px solid #dbeafe',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          />
        </Space>
      )
    }
  ];

  return (
    <div className={styles.container}>
      <div className={styles.headerSection}>
        <h2 className={styles.pageTitle}>
          <span 
            style={{
              backgroundColor: '#eff6ff',
              border: '1px solid #dbeafe',
              borderRadius: '10px',
              padding: '8px 10px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: '12px'
            }}
          >
            <FcFolder style={{ fontSize: '24px' }} />
          </span>
          Module Master
        </h2>
      </div>
      <DataGrid rowKey="module_code" columns={canEdit ? columns : columns.filter(c => c.key !== 'action')} dataSource={data} loading={loading} onAdd={canCreate ? showAddModal : null} addButtonText="Add Module" />
      <Modal title={editing ? 'Edit Module' : 'Add Module'} open={isModalOpen} onCancel={() => setIsModalOpen(false)} footer={null} destroyOnHidden>
        <Form layout="vertical" onFinish={handleSubmit(handleSave)}>
          <Form.Item label="Module Name" validateStatus={errors.module_name ? 'error' : ''} help={errors.module_name?.message} required>
            <Input defaultValue={editing?.module_name} placeholder="e.g. Assembly Module" onChange={(e) => { setValue('module_name', e.target.value); trigger('module_name'); }} />
          </Form.Item>
          <Form.Item label="Plant" validateStatus={errors.plant_code ? 'error' : ''} help={errors.plant_code?.message} required>
            <Select placeholder="Select Plant" value={selectedPlant || editing?.plant_code || undefined} onChange={(v) => { setValue('plant_code', v); setValue('shop_code', ''); trigger('plant_code'); }} options={plants.map(p => ({ label: p.plant_name, value: p.plant_code }))} disabled={!isSuperAdmin && !!userPlantCode} />
          </Form.Item>
          <Form.Item label="Shop (Optional)">
            <Select placeholder="Select Shop" value={editing?.shop_code || undefined} onChange={(v) => setValue('shop_code', v)} options={filteredShops.map(s => ({ label: s.shop_name, value: s.shop_code }))} allowClear disabled={!selectedPlant} />
          </Form.Item>
          <div className="modal-footer-btns" style={{ display: 'flex', justifyContent: 'flex-end', gap: '16px', alignItems: 'center', marginTop: '24px' }}>
            <Button type="text" title="Cancel" icon={<img src={cancelIcon} alt="Cancel" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />} onClick={() => setIsModalOpen(false)} style={{ border: 'none', background: 'transparent', boxShadow: 'none', padding: 0, cursor: 'pointer' }} />
            <Button type="text" title="Save" htmlType="submit" icon={<img src={saveIcon} alt="Save" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />} style={{ border: 'none', background: 'transparent', boxShadow: 'none', padding: 0, cursor: 'pointer' }} />
          </div>
        </Form>
      </Modal>
    </div>
  );
}
