import React, { useEffect, useState } from 'react';
import { DataGrid } from '../../components/common/DataGrid';
import { Modal, Form, Input, Select, Button, Space, message, Switch } from 'antd';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../../services/api';
import { FcFactory, FcSettings } from 'react-icons/fc';
import { EditOutlined } from '@ant-design/icons';
import saveIcon from '../../assets/save-icon.png';
import cancelIcon from '../../assets/cancel-icon.png';
import styles from './plant.module.css';

const plantSchema = z.object({
  company_code: z.string().optional(),
  plant_code: z.string().min(1, 'Plant Code is required'),
  plant_name: z.string().min(2, 'Plant Name must be at least 2 characters'),
});

export default function Plant() {
  const [data, setData] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlant, setEditingPlant] = useState(null);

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
  const userRole = storedUser?.empGroup || storedUser?.role || (storedUser?.isAdmin ? 'Super Admin' : 'Plant Admin');
  const isSuperAdmin = userRole === 'Super Admin' || storedUser?.isAdmin === 1;

  const [rolePerms, setRolePerms] = useState(null);

  useEffect(() => {
    async function fetchPerms() {
      try {
        const res = await api.get('/role/permissions', { params: { roleName: userRole } });
        if (res.data && res.data.permissions) {
          setRolePerms(res.data.permissions);
        }
      } catch (err) {
        console.error('Error fetching perms:', err);
      }
    }
    if (userRole) fetchPerms();
  }, [userRole]);

  const canCreate = isSuperAdmin || (rolePerms?.plant?.create === true);
  const canEdit = isSuperAdmin || (rolePerms?.plant?.edit === true);

  const { handleSubmit, setValue, trigger, formState: { errors }, reset } = useForm({
    resolver: zodResolver(plantSchema),
    defaultValues: { company_code: '', plant_code: '', plant_name: '' }
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [plantRes, companyRes] = await Promise.all([
        api.get('/plant'),
        api.get('/company')
      ]);
      setData(plantRes.data);
      setCompanies(companyRes.data || []);
    } catch (err) {
      console.error(err);
      message.error('Failed to load plant registry data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const showAddModal = () => {
    setEditingPlant(null);
    reset({ company_code: '', plant_code: '', plant_name: '' });
    setIsModalOpen(true);
  };

  const showEditModal = (record) => {
    setEditingPlant(record);
    reset({
      company_code: record.Company_Code || record.company_code || '',
      plant_code: record.plant_code,
      plant_name: record.plant_name
    });
    setIsModalOpen(true);
  };

  const handleSave = async (formData) => {
    try {
      if (editingPlant) {
        await api.put(`/plant/${editingPlant.plant_code}`, { plant_name: formData.plant_name });
        message.success('Plant updated successfully.');
      } else {
        await api.post('/plant', formData);
        message.success('Plant created successfully.');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      console.error(err);
      message.error(err.response?.data?.message || 'Error occurred while saving plant details.');
    }
  };

  const handleToggleStatus = async (record, checked) => {
    const newStatus = checked ? 'N' : 'Y';
    setData(prev => prev.map(p => String(p.plant_code) === String(record.plant_code) ? { ...p, del_status: newStatus, Del_Status: newStatus } : p));
    try {
      await api.put(`/plant/${record.plant_code}`, { del_status: newStatus });
      message.success(`Plant status changed to ${checked ? 'Active' : 'Inactive'}.`);
      fetchData();
    } catch (err) {
      console.error(err);
      message.error('Failed to update plant status.');
      fetchData();
    }
  };

  const columns = [
    {
      title: 'Company Code',
      dataIndex: 'Company_Code',
      key: 'Company_Code',
      render: (val, record) => val || record.company_code || '-',
    },
    {
      title: 'Plant Code',
      dataIndex: 'plant_code',
      key: 'plant_code',
    },
    {
      title: 'Plant Name',
      dataIndex: 'plant_name',
      key: 'plant_name',
    },
    {
      title: 'Status',
      key: 'status',
      render: (_, record) => {
        const isActive = record.del_status === 'N' || record.del_status === null;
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
        <Space size="middle">
          <Button 
            type="text"
            icon={<EditOutlined style={{ fontSize: '18px', color: '#2563eb' }} />} 
            onClick={() => showEditModal(record)} 
            title="Edit"
            style={{
              backgroundColor: '#eff6ff',
              borderRadius: '8px',
              border: '1px solid #dbeafe',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          />
        </Space>
      ),
    },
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
            <FcFactory style={{ fontSize: '24px' }} />
          </span>
          Plant Master
        </h2>
      </div>

      <DataGrid
        title="Plant Master"
        rowKey="plant_code"
        columns={canEdit ? columns : columns.filter(c => c.key !== 'action')}
        dataSource={data}
        loading={loading}
        onAdd={canCreate ? showAddModal : null}
        addButtonText="Add Plant"
      />

      <Modal
        title={editingPlant ? 'Edit Plant' : 'Create New Plant'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form layout="vertical" onFinish={handleSubmit(handleSave)}>
          <Form.Item
            label="Company Code"
            validateStatus={errors.company_code ? 'error' : ''}
            help={errors.company_code?.message}
          >
            <Select
              disabled={!!editingPlant}
              placeholder="Select Company Code"
              defaultValue={editingPlant?.Company_Code || editingPlant?.company_code}
              onChange={(val) => {
                setValue('company_code', val);
                trigger('company_code');
              }}
              options={companies.map(c => ({
                label: `${c.Company_Code} - ${c.Company_Name}`,
                value: c.Company_Code
              }))}
              allowClear
            />
          </Form.Item>

          <Form.Item
            label="Plant Code"
            validateStatus={errors.plant_code ? 'error' : ''}
            help={errors.plant_code?.message}
            required
          >
            <Input
              disabled={!!editingPlant}
              placeholder="e.g. 1150"
              defaultValue={editingPlant?.plant_code}
              onChange={(e) => {
                setValue('plant_code', e.target.value);
                trigger('plant_code');
              }}
            />
          </Form.Item>

          <Form.Item
            label="Plant Name"
            validateStatus={errors.plant_name ? 'error' : ''}
            help={errors.plant_name?.message}
            required
          >
            <Input
              placeholder="e.g. Plant Chennai"
              defaultValue={editingPlant?.plant_name}
              onChange={(e) => {
                setValue('plant_name', e.target.value);
                trigger('plant_name');
              }}
            />
          </Form.Item>

          <Form.Item style={{ textAlign: 'right', marginTop: 24, marginBottom: 0 }}>
            <Space size="middle">
              <Button 
                type="text"
                onClick={() => setIsModalOpen(false)} 
                icon={<img src={cancelIcon} alt="Cancel" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />} 
                title="Cancel"
                style={{
                  border: 'none',
                  background: 'transparent',
                  boxShadow: 'none',
                  padding: 0,
                  cursor: 'pointer'
                }}
              />
              <Button 
                type="text" 
                htmlType="submit" 
                icon={<img src={saveIcon} alt="Save" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />} 
                title="Save"
                style={{
                  border: 'none',
                  background: 'transparent',
                  boxShadow: 'none',
                  padding: 0,
                  cursor: 'pointer'
                }}
              />
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}