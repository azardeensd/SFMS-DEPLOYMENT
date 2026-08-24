import React, { useEffect, useState } from 'react';
import { DataGrid } from '../../components/common/DataGrid';
import { Modal, Form, Input, Select, Button, Space, message, Switch } from 'antd';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../../services/api';
import { useRolePermissions } from '../../hooks/useRolePermissions';
import { EditOutlined } from '@ant-design/icons';
import { FcShop, FcSettings } from 'react-icons/fc';
import saveIcon from '../../assets/save-icon.png';
import cancelIcon from '../../assets/cancel-icon.png';
import styles from './shop.module.css';

const shopSchema = z.object({
  shop_code: z.string().min(1, 'Shop Code is required'),
  shop_name: z.string().min(2, 'Shop Name must be at least 2 characters'),
  plant_code: z.string().min(1, 'Plant is required'),
});

export default function Shop() {
  const [data, setData] = useState([]);
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const { canCreate, canEdit } = useRolePermissions('shop');

  const { handleSubmit, setValue, trigger, watch, formState: { errors }, reset } = useForm({
    resolver: zodResolver(shopSchema),
    defaultValues: { shop_code: '', shop_name: '', plant_code: '' }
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
      const [shopRes, plantRes] = await Promise.all([api.get('/shop'), api.get('/plant')]);
      let shopsData = Array.isArray(shopRes.data) ? shopRes.data : [];
      if (!isSuperAdmin && userPlantCode) {
        shopsData = shopsData.filter(s => String(s.plant_code || s.Plant_Code || '').trim() === String(userPlantCode).trim());
      }
      setData(shopsData);
      setPlants(plantRes.data);
    } catch (err) {
      message.error('Failed to load shop data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const showAddModal = () => { 
    setEditing(null); 
    reset({
      shop_code: '',
      shop_name: '',
      plant_code: (!isSuperAdmin && userPlantCode) ? String(userPlantCode) : ''
    }); 
    setIsModalOpen(true); 
  };
  const showEditModal = (r) => {
    setEditing(r);
    reset({ shop_code: r.shop_code, shop_name: r.shop_name, plant_code: r.plant_code });
    setIsModalOpen(true);
  };

  const handleSave = async (formData) => {
    try {
      const payload = { ...formData };
      if (!isSuperAdmin && userPlantCode) {
        payload.plant_code = userPlantCode;
      }
      if (editing) {
        await api.put(`/shop/${editing.shop_code}`, payload);
        message.success('Shop updated.');
      } else {
        await api.post('/shop', payload);
        message.success('Shop created.');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      message.error(err.response?.data?.message || 'Error saving shop.');
    }
  };

  const handleToggleStatus = async (record, checked) => {
    const newStatus = checked ? 'N' : 'Y';
    setData(prev => prev.map(r => String(r.shop_code) === String(record.shop_code) ? { ...r, del_status: newStatus, Del_Status: newStatus } : r));
    try {
      await api.put(`/shop/${record.shop_code}`, { del_status: newStatus });
      message.success(`Shop status changed to ${checked ? 'Active' : 'Inactive'}.`);
    } catch (err) {
      console.error(err);
      message.error('Failed to update shop status.');
      fetchData();
    }
  };

  const columns = [
    { title: 'Plant Code', dataIndex: 'plant_name', key: 'plant_name', render: (val, r) => val || r.plant_code || '-' },
    { title: 'Shop Name', dataIndex: 'shop_name', key: 'shop_name' },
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
            <FcShop style={{ fontSize: '24px' }} />
          </span>
          Shop Master
        </h2>
      </div>
      <DataGrid rowKey="shop_code" columns={canEdit ? columns : columns.filter(c => c.key !== 'action')} dataSource={data} loading={loading} onAdd={canCreate ? showAddModal : null} addButtonText="Add Shop" />
      <Modal title={editing ? 'Edit Shop' : 'Add Shop'} open={isModalOpen} onCancel={() => setIsModalOpen(false)} footer={null} destroyOnHidden>
        <Form layout="vertical" onFinish={handleSubmit(handleSave)}>
          <Form.Item label="Shop Code" validateStatus={errors.shop_code ? 'error' : ''} help={errors.shop_code?.message} required>
            <Input disabled={!!editing} defaultValue={editing?.shop_code} placeholder="e.g. SHOP01" onChange={(e) => { setValue('shop_code', e.target.value); trigger('shop_code'); }} />
          </Form.Item>
          <Form.Item label="Shop Name" validateStatus={errors.shop_name ? 'error' : ''} help={errors.shop_name?.message} required>
            <Input defaultValue={editing?.shop_name} placeholder="e.g. Press Shop" onChange={(e) => { setValue('shop_name', e.target.value); trigger('shop_name'); }} />
          </Form.Item>
          <Form.Item label="Plant" validateStatus={errors.plant_code ? 'error' : ''} help={errors.plant_code?.message} required>
            <Select placeholder="Select Plant" value={selectedPlant || editing?.plant_code || undefined} onChange={(v) => { setValue('plant_code', v); trigger('plant_code'); }} options={plants.map(p => ({ label: p.plant_name, value: p.plant_code }))} disabled={!isSuperAdmin && !!userPlantCode} />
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
