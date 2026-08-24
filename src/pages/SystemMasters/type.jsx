import React, { useEffect, useState } from 'react';
import { DataGrid } from '../../components/common/DataGrid';
import { App, Modal, Form, Input, Select, Button, Switch } from 'antd';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../../services/api';
import { useRolePermissions } from '../../hooks/useRolePermissions';
import { EditOutlined } from '@ant-design/icons';
import { FcRules, FcSettings } from 'react-icons/fc';
import saveIcon from '../../assets/save-icon.png';
import cancelIcon from '../../assets/cancel-icon.png';
import styles from './type.module.css';

const typeSchema = z.object({
  type_desc: z.string().min(2, 'Type Description must be at least 2 characters'),
  plant_code: z.string().min(1, 'Plant is required'),
});

export default function Type() {
  const { message } = App.useApp();
  const [data, setData] = useState([]);
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const { canCreate, canEdit } = useRolePermissions('problem_type');

  const { handleSubmit, setValue, trigger, formState: { errors }, reset } = useForm({
    resolver: zodResolver(typeSchema),
    defaultValues: { type_desc: '', plant_code: '' }
  });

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
  const userPlantCode = storedUser?.plantCode || storedUser?.plant_code;
  const userRole = storedUser?.empGroup || storedUser?.role || (storedUser?.isAdmin ? 'Super Admin' : 'Plant Admin');
  const isSuperAdmin = userRole === 'Super Admin' || storedUser?.isAdmin === 1 || userPlantCode === 'all' || userPlantCode === '*';
  const userPlants = plants.filter(p => !userPlantCode || userPlantCode === 'all' || userPlantCode === '*' || userPlantCode === 'ADMIN' || String(p.plant_code) === String(userPlantCode));

  const fetchData = async () => {
    setLoading(true);
    try {
      const [typeRes, plantRes] = await Promise.all([api.get('/type'), api.get('/plant')]);
      let typeData = Array.isArray(typeRes.data) ? typeRes.data : [];
      if (!isSuperAdmin && userPlantCode) {
        typeData = typeData.filter(t => String(t.plant_code || t.Plant_Code || '').trim() === String(userPlantCode).trim());
      }
      setData(typeData);
      setPlants(plantRes.data);
    } catch (err) {
      message.error('Failed to load problem type data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const showAddModal = () => {
    setEditing(null);
    const defPlant = (userPlantCode && userPlantCode !== 'all' && userPlantCode !== '*' && userPlantCode !== 'ADMIN') ? userPlantCode : '';
    reset({ type_desc: '', plant_code: defPlant });
    setIsModalOpen(true);
  };

  const showEditModal = (r) => {
    setEditing(r);
    reset({ type_desc: r.type_desc, plant_code: r.plant_code });
    setIsModalOpen(true);
  };

  const handleSave = async (formData) => {
    try {
      if (editing) {
        await api.put(`/type/${editing.id}`, formData);
        message.success('Problem type updated.');
      } else {
        await api.post('/type', formData);
        message.success('Problem type created.');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      message.error(err.response?.data?.message || 'Error saving problem type.');
    }
  };

  const handleToggleStatus = async (record, checked) => {
    const statusVal = checked ? 'N' : 'Y';
    setData(prev => prev.map(t => String(t.id) === String(record.id) ? { ...t, del_status: statusVal, Del_Status: statusVal } : t));
    try {
      await api.put(`/type/${record.id}`, { del_status: statusVal });
      message.success('Problem type status updated.');
      fetchData();
    } catch (err) {
      console.error(err);
      message.error('Failed to update status.');
      fetchData();
    }
  };

  const columns = [
    { title: 'Plant Code', dataIndex: 'plant_name', key: 'plant_name', render: (val, r) => val || r.plant_code || '-' },
    { title: 'Problem Type Name', dataIndex: 'type_desc', key: 'type_desc' },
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
      title: 'Action',
      key: 'action',
      render: (_, record) => (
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
            <FcRules style={{ fontSize: '24px' }} />
          </span>
          Problem Type Master
        </h2>
      </div>
      <DataGrid
        rowKey="id"
        columns={canEdit ? columns : columns.filter(c => c.key !== 'action')}
        dataSource={data}
        loading={loading}
        onAdd={canCreate ? showAddModal : null}
        addButtonText="Add Problem Type"
      />
      <Modal title={editing ? 'Edit Problem Type' : 'Add Problem Type'} open={isModalOpen} onCancel={() => setIsModalOpen(false)} footer={null} destroyOnHidden>
        <Form layout="vertical" onFinish={handleSubmit(handleSave)}>
          <Form.Item label="Plant" validateStatus={errors.plant_code ? 'error' : ''} help={errors.plant_code?.message} required>
            <Select placeholder="Select Plant" value={editing?.plant_code || undefined} onChange={(v) => { setValue('plant_code', v); trigger('plant_code'); }} options={userPlants.map(p => ({ label: p.plant_name, value: p.plant_code }))} />
          </Form.Item>
          <Form.Item label="Problem Type Name" validateStatus={errors.type_desc ? 'error' : ''} help={errors.type_desc?.message} required>
            <Input defaultValue={editing?.type_desc} placeholder="e.g. Breakdown" onChange={(e) => { setValue('type_desc', e.target.value); trigger('type_desc'); }} />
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
