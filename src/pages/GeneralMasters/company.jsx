import React, { useEffect, useState } from 'react';
import { DataGrid } from '../../components/common/DataGrid';
import { Modal, Form, Input, Button, Space, message, Switch } from 'antd';
import api from '../../services/api';
import { useRolePermissions } from '../../hooks/useRolePermissions';
import { FcBusiness, FcSettings } from 'react-icons/fc';
import saveIcon from '../../assets/save-icon.png';
import cancelIcon from '../../assets/cancel-icon.png';
import styles from './company.module.css';

export default function Company() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [form] = Form.useForm();

  const { canCreate, canEdit } = useRolePermissions('company');

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await api.get('/company');
      setData(response.data);
    } catch (err) {
      console.error(err);
      message.error('Failed to load company master data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const showAddModal = () => {
    setEditingCompany(null);
    form.resetFields();
    setIsModalOpen(true);
  };

  const showEditModal = (record) => {
    setEditingCompany(record);
    form.setFieldsValue({
      Company_Code: record.Company_Code,
      Company_Name: record.Company_Name,
      Company_Short_Name: record.Company_Short_Name || record.Company_Name
    });
    setIsModalOpen(true);
  };

  const handleSave = async (formData) => {
    try {
      if (editingCompany) {
        await api.put(`/company/${editingCompany.Company_Code}`, formData);
        message.success('Company updated successfully.');
      } else {
        await api.post('/company', formData);
        message.success('Company created successfully.');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      console.error(err);
      message.error(err.response?.data?.message || 'Error occurred while saving company details.');
    }
  };

  const handleToggleStatus = async (record, checked) => {
    setData(prev => prev.map(c => String(c.Company_Code) === String(record.Company_Code) ? { ...c, Is_active: checked } : c));
    try {
      await api.put(`/company/${record.Company_Code}`, { Is_active: checked });
      message.success(`Company status changed to ${checked ? 'Active' : 'Inactive'}.`);
      fetchData();
    } catch (err) {
      console.error(err);
      message.error('Failed to update status.');
      fetchData();
    }
  };

  const columns = [
    {
      title: 'Company Code',
      dataIndex: 'Company_Code',
      key: 'Company_Code',
    },
    {
      title: 'Company Full Name',
      dataIndex: 'Company_Name',
      key: 'Company_Name',
    },
    {
      title: 'Short Name',
      dataIndex: 'Company_Short_Name',
      key: 'Company_Short_Name',
      render: (val, record) => val || record.Company_Name,
    },
    {
      title: 'Status',
      key: 'status',
      render: (_, record) => {
        const isActive = record.Is_active !== false && record.Is_active !== 'N';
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
            title="Edit Company"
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
            <FcBusiness style={{ fontSize: '24px' }} />
          </span>
          Company Master
        </h2>
      </div>

      <DataGrid
        title="Company Master"
        rowKey="Company_Code"
        columns={canEdit ? columns : columns.filter(c => c.key !== 'action')}
        dataSource={data}
        loading={loading}
        onAdd={canCreate ? showAddModal : null}
        addButtonText="Add Company"
      />

      <Modal
        title={editingCompany ? 'Edit Company' : 'Create New Company'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form layout="vertical" form={form} onFinish={handleSave}>
          <Form.Item
            label="Company Code"
            name="Company_Code"
            rules={[{ required: true, message: 'Company Code is required' }]}
          >
            <Input
              disabled={!!editingCompany}
              placeholder="e.g. 1000"
            />
          </Form.Item>

          <Form.Item
            label="Company Full Name"
            name="Company_Name"
            rules={[{ required: true, message: 'Company Full Name is required' }]}
          >
            <Input
              placeholder="e.g. Rane Madras Limited"
            />
          </Form.Item>

          <Form.Item
            label="Short Name"
            name="Company_Short_Name"
          >
            <Input
              placeholder="e.g. RML"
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
