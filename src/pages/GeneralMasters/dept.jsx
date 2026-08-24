import React, { useEffect, useState } from 'react';
import { DataGrid } from '../../components/common/DataGrid';
import { Modal, Form, Input, Select, Button, Space, message, Switch } from 'antd';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../../services/api';
import { useRolePermissions } from '../../hooks/useRolePermissions';
import { FcOrganization, FcSettings } from 'react-icons/fc';
import saveIcon from '../../assets/save-icon.png';
import cancelIcon from '../../assets/cancel-icon.png';
import styles from './dept.module.css';

const deptSchema = z.object({
  dept_name: z.string().min(2, 'Department Name must be at least 2 characters'),
  plant_code: z.string().min(1, 'Plant Code is required'),
});

export default function Dept() {
  const [data, setData] = useState([]);
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);

  const { canCreate, canEdit } = useRolePermissions('dept');

  const { handleSubmit, setValue, trigger, formState: { errors }, reset } = useForm({
    resolver: zodResolver(deptSchema),
    defaultValues: { dept_name: '', plant_code: '' }
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [deptRes, plantRes] = await Promise.all([
        api.get('/dept'),
        api.get('/plant')
      ]);
      setData(deptRes.data);
      setPlants(plantRes.data);
    } catch (err) {
      console.error(err);
      message.error('Failed to load department or plant data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const showAddModal = () => {
    setEditingDept(null);
    reset({ dept_name: '', plant_code: '' });
    setIsModalOpen(true);
  };

  const showEditModal = (record) => {
    setEditingDept(record);
    reset({ dept_name: record.dept_name, plant_code: record.plant_code });
    setIsModalOpen(true);
  };

  const handleSave = async (formData) => {
    try {
      if (editingDept) {
        await api.put(`/dept/${editingDept.dept_id}`, formData);
        message.success('Department updated successfully.');
      } else {
        await api.post('/dept', formData);
        message.success('Department created successfully.');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      console.error(err);
      message.error(err.response?.data?.message || 'Error occurred while saving department.');
    }
  };

  const handleToggleStatus = async (record, checked) => {
    const newStatus = checked ? 'N' : 'Y';
    setData(prev => prev.map(d => String(d.dept_id) === String(record.dept_id) ? { ...d, del_status: newStatus, Del_Status: newStatus } : d));
    try {
      await api.put(`/dept/${record.dept_id}`, { del_status: newStatus });
      message.success(`Department status changed to ${checked ? 'Active' : 'Inactive'}.`);
      fetchData();
    } catch (err) {
      console.error(err);
      message.error('Failed to update department status.');
      fetchData();
    }
  };

  const columns = [
    {
      title: 'S.No',
      key: 'sno',
      width: 70,
      render: (_, __, index) => index + 1,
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
      title: 'Department Name',
      dataIndex: 'dept_name',
      key: 'dept_name',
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
            icon={<FcSettings style={{ fontSize: '20px' }} />} 
            onClick={() => showEditModal(record)} 
            title="Edit Department"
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
            <FcOrganization style={{ fontSize: '24px' }} />
          </span>
          Department Master
        </h2>
      </div>

      <DataGrid
        title="Department Master"
        rowKey="dept_id"
        columns={canEdit ? columns : columns.filter(c => c.key !== 'action')}
        dataSource={data}
        loading={loading}
        onAdd={canCreate ? showAddModal : null}
        addButtonText="Add Department"
      />

      <Modal
        title={editingDept ? 'Edit Department' : 'Create New Department'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form layout="vertical" onFinish={handleSubmit(handleSave)}>
          <Form.Item
            label="Department Name"
            validateStatus={errors.dept_name ? 'error' : ''}
            help={errors.dept_name?.message}
            required
          >
            <Input
              placeholder="e.g. Assembly Dept"
              defaultValue={editingDept?.dept_name}
              onChange={(e) => {
                setValue('dept_name', e.target.value);
                trigger('dept_name');
              }}
            />
          </Form.Item>

          <Form.Item
            label="Plant Associated"
            validateStatus={errors.plant_code ? 'error' : ''}
            help={errors.plant_code?.message}
            required
          >
            <Select
              disabled={!!editingDept}
              placeholder="Select Plant"
              value={editingDept?.plant_code || undefined}
              onChange={(value) => {
                setValue('plant_code', value);
                trigger('plant_code');
              }}
              options={plants.map(p => ({ label: `${p.plant_name} (${p.plant_code})`, value: p.plant_code }))}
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
