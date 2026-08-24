import React, { useEffect, useState } from 'react';
import { DataGrid } from '../../components/common/DataGrid';
import { Modal, Form, Input, Select, Button, Space, message, Switch } from 'antd';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../../services/api';
import { useRolePermissions } from '../../hooks/useRolePermissions';
import { EditOutlined } from '@ant-design/icons';
import { FcTimeline, FcSettings } from 'react-icons/fc';
import saveIcon from '../../assets/save-icon.png';
import cancelIcon from '../../assets/cancel-icon.png';
import styles from './line.module.css';

const lineSchema = z.object({
  line_name: z.string().min(2, 'Line Name must be at least 2 characters'),
  plant_code: z.string().min(1, 'Plant is required'),
  shop_code: z.string().optional(),
  module_code: z.string().optional(),
});

export default function Line() {
  const [data, setData] = useState([]);
  const [plants, setPlants] = useState([]);
  const [shops, setShops] = useState([]);
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const { canCreate, canEdit } = useRolePermissions('line');

  const { handleSubmit, setValue, trigger, watch, formState: { errors }, reset } = useForm({
    resolver: zodResolver(lineSchema),
    defaultValues: { line_code: '', line_name: '', plant_code: '', shop_code: '', module_code: '' }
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
  const selectedShop = watch('shop_code');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [lineRes, plantRes, shopRes, modRes] = await Promise.all([
        api.get('/line'), api.get('/plant'), api.get('/shop'), api.get('/module')
      ]);
      let linesData = Array.isArray(lineRes.data) ? lineRes.data : [];
      if (!isSuperAdmin && userPlantCode) {
        linesData = linesData.filter(l => String(l.plant_code || l.Plant_Code || '').trim() === String(userPlantCode).trim());
      }
      setData(linesData); setPlants(plantRes.data); setShops(shopRes.data); setModules(modRes.data);
    } catch (err) { message.error('Failed to load line data.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const filteredShops = shops.filter(s => !selectedPlant || String(s.plant_code || s.Plant_Code || '').trim() === String(selectedPlant).trim());
  const filteredModules = modules.filter(m => !selectedShop || String(m.shop_code || m.Shop_Code || '').trim() === String(selectedShop).trim());

  const showAddModal = () => { 
    setEditing(null); 
    reset({
      line_code: '',
      line_name: '',
      plant_code: (!isSuperAdmin && userPlantCode) ? String(userPlantCode) : '',
      shop_code: '',
      module_code: ''
    }); 
    setIsModalOpen(true); 
  };
  const showEditModal = (r) => { 
    setEditing(r); 
    reset({ line_code: r.line_code, line_name: r.line_name, plant_code: r.plant_code, shop_code: r.shop_code || '', module_code: r.module_code || '' }); 
    setIsModalOpen(true); 
  };

  const handleSave = async (formData) => {
    try {
      const payload = { ...formData };
      if (!isSuperAdmin && userPlantCode) {
        payload.plant_code = userPlantCode;
      }
      if (editing) { await api.put(`/line/${editing.line_code}`, payload); message.success('Line updated.'); }
      else { await api.post('/line', formData); message.success('Line created.'); }
      setIsModalOpen(false); fetchData();
    } catch (err) { message.error(err.response?.data?.message || 'Error saving line.'); }
  };

  const handleToggleStatus = async (record, checked) => {
    const newStatus = checked ? 'N' : 'Y';
    // Optimistically update local table state so row stays in place
    setData(prevData => prevData.map(item => 
      String(item.line_code) === String(record.line_code) 
        ? { ...item, del_status: newStatus, Del_Status: newStatus } 
        : item
    ));
    try {
      await api.put(`/line/${record.line_code}`, { del_status: newStatus });
      message.success(`Line status changed to ${checked ? 'Active' : 'Inactive'}.`);
    } catch (err) {
      console.error(err);
      message.error('Failed to update line status.');
      fetchData();
    }
  };

  const columns = [
    { title: 'Plant Code', dataIndex: 'plant_name', key: 'plant_name', render: (val, r) => val || r.plant_code || '-' },
    { title: 'Shop Name', dataIndex: 'shop_name', key: 'shop_name' },
    { title: 'Module Name', dataIndex: 'module_name', key: 'module_name' },
    { title: 'Line Name', dataIndex: 'line_name', key: 'line_name' },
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
              backgroundColor: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: '10px',
              padding: '8px 10px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: '12px'
            }}
          >
            <FcTimeline style={{ fontSize: '24px' }} />
          </span>
          Production Line Master
        </h2>
      </div>
      <DataGrid rowKey="line_code" columns={canEdit ? columns : columns.filter(c => c.key !== 'action')} dataSource={data} loading={loading} onAdd={canCreate ? showAddModal : null} addButtonText="Add Line" />
      <Modal title={editing ? 'Edit Line' : 'Add Line'} open={isModalOpen} onCancel={() => setIsModalOpen(false)} footer={null} destroyOnHidden>
        <Form layout="vertical" onFinish={handleSubmit(handleSave)}>
          <Form.Item label="Plant" validateStatus={errors.plant_code ? 'error' : ''} help={errors.plant_code?.message} required>
            <Select placeholder="Select Plant" value={selectedPlant || editing?.plant_code || undefined} onChange={(v) => { setValue('plant_code', v); setValue('shop_code', ''); setValue('module_code', ''); trigger('plant_code'); }} options={plants.map(p => ({ label: p.plant_name, value: p.plant_code }))} disabled={!isSuperAdmin && !!userPlantCode} />
          </Form.Item>
          <Form.Item label="Shop (Optional)">
            <Select placeholder="Select Shop" value={editing?.shop_code || undefined} onChange={(v) => { setValue('shop_code', v); setValue('module_code', ''); }} options={filteredShops.map(s => ({ label: s.shop_name, value: s.shop_code }))} allowClear disabled={!selectedPlant} />
          </Form.Item>
          <Form.Item label="Module (Optional)">
            <Select placeholder="Select Module" value={editing?.module_code || undefined} onChange={(v) => setValue('module_code', v)} options={filteredModules.map(m => ({ label: m.module_name, value: m.module_code }))} allowClear disabled={!selectedShop} />
          </Form.Item>
          <Form.Item label="Line Name" validateStatus={errors.line_name ? 'error' : ''} help={errors.line_name?.message} required>
            <Input defaultValue={editing?.line_name} placeholder="e.g. Assembly Line 1" onChange={(e) => { setValue('line_name', e.target.value); trigger('line_name'); }} />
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
