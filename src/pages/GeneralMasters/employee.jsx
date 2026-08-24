import React, { useEffect, useState } from 'react';
import { DataGrid } from '../../components/common/DataGrid';
import { Modal, Form, Input, Select, Switch as AntSwitch, Button, Space, message, Tag } from 'antd';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../../services/api';
import { useRolePermissions } from '../../hooks/useRolePermissions';
import { EditOutlined } from '@ant-design/icons';
import { FcConferenceCall, FcSettings, FcCheckmark, FcCancel } from 'react-icons/fc';
import styles from './employee.module.css';
import { useNavigate } from 'react-router-dom';

const employeeSchema = z.object({
  Emp_No: z.string().min(2, 'Employee Number must be at least 2 characters'),
  Emp_Name: z.string().min(3, 'Employee Name must be at least 3 characters'),
  Dept: z.string().min(1, 'Department is required'),
  Designation: z.string().min(2, 'Designation must be at least 2 characters'),
  Mail_Id: z.string().email('Please enter a valid email address'),
  Mobile_No: z.string().length(10, 'Mobile Number must be exactly 10 digits'),
  is_admin: z.boolean().default(false),
  Password: z.string().min(4, 'Password must be at least 4 characters'),
  Plant_Code: z.string().min(1, 'Plant Code is required'),
});

export default function Employee() {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [plants, setPlants] = useState([]);
  const [depts, setDepts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);

  const { canCreate, canEdit } = useRolePermissions('employee');

  const { handleSubmit, setValue, trigger, formState: { errors }, reset } = useForm({
    resolver: zodResolver(employeeSchema),
    defaultValues: { Emp_No: '', Emp_Name: '', Dept: '', Designation: '', Mail_Id: '', Mobile_No: '', is_admin: false, Password: '', Plant_Code: '' }
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [empRes, plantRes, deptRes] = await Promise.all([
        api.get('/employee'),
        api.get('/plant'),
        api.get('/dept')
      ]);
      setData(empRes.data);
      setPlants(plantRes.data);
      setDepts(deptRes.data);
    } catch (err) {
      console.error(err);
      message.error('Failed to load employee registry data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const showAddModal = () => {
    navigate('/GeneralMasters/Employee/Create');
  };

  const showEditModal = (record) => {
    setEditingEmployee(record);
    reset({
      Emp_No: record.emp_no,
      Emp_Name: record.emp_name,
      Dept: String(record.dept),
      Designation: record.designation,
      Mail_Id: record.mail_id,
      Mobile_No: record.mobile_no,
      is_admin: !!record.is_admin,
      Password: record.pwd || '',
      Plant_Code: record.plant_code
    });
    setIsModalOpen(true);
  };

  const handleSave = async (formData) => {
    try {
      const mappedData = {
        empNo: formData.Emp_No,
        empName: formData.Emp_Name,
        dept: formData.Dept,
        designation: formData.Designation,
        mailId: formData.Mail_Id,
        mobileNo: formData.Mobile_No,
        isAdmin: formData.is_admin,
        password: formData.Password,
        plantCode: formData.Plant_Code
      };

      if (editingEmployee) {
        await api.put(`/employee/${editingEmployee.emp_id}`, mappedData);
        message.success('Employee profile updated successfully.');
      } else {
        await api.post('/employee', mappedData);
        message.success('Employee profile created successfully.');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      console.error(err);
      message.error(err.response?.data?.message || 'Error occurred while saving employee profile.');
    }
  };

  const handleToggleStatus = async (record, checked) => {
    const newStatus = checked ? 'N' : 'Y';
    setData(prev => prev.map(e => String(e.emp_id) === String(record.emp_id) ? { ...e, del_status: newStatus, Del_Status: newStatus } : e));
    try {
      await api.put(`/employee/${record.emp_id}`, { del_status: newStatus });
      message.success(`Employee status changed to ${checked ? 'Active' : 'Inactive'}.`);
      fetchData();
    } catch (err) {
      console.error(err);
      message.error('Failed to update employee status.');
      fetchData();
    }
  };

  const columns = [
    { title: 'Plant Code', dataIndex: 'plant_code', key: 'plant_code' },
    { title: 'Emp Code', dataIndex: 'emp_no', key: 'emp_no' },
    { title: 'Emp Name', dataIndex: 'emp_name', key: 'emp_name' },
    { title: 'Designation', dataIndex: 'designation', key: 'designation' },
    { title: 'Department', dataIndex: 'dept_name', key: 'dept_name' },
    { title: 'Mail ID', dataIndex: 'mail_id', key: 'mail_id' },
    { title: 'Mobile No', dataIndex: 'mobile_no', key: 'mobile_no' },
    {
      title: 'Is Admin',
      key: 'is_admin',
      render: (_, record) => {
        const isAdmin = Number(record.is_admin) === 1 || record.is_admin === true;
        return (
          <Tag color={isAdmin ? 'purple' : 'blue'}>
            {isAdmin ? 'Admin' : 'User'}
          </Tag>
        );
      }
    },
    {
      title: 'Status',
      key: 'status',
      render: (_, record) => {
        const isActive = record.del_status === 'N' || record.del_status === null;
        return (
          <AntSwitch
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
              backgroundColor: '#fdf2f8',
              border: '1px solid #fbcfe8',
              borderRadius: '10px',
              padding: '8px 10px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: '12px'
            }}
          >
            <FcConferenceCall style={{ fontSize: '24px' }} />
          </span>
          Employee Master
        </h2>
      </div>

      <DataGrid
        title="Employee Master"
        rowKey="emp_id"
        columns={canEdit ? columns : columns.filter(c => c.key !== 'action')}
        dataSource={data}
        loading={loading}
        onAdd={canCreate ? showAddModal : null}
        addButtonText="Add Employee"
      />

      <Modal
        title={editingEmployee ? 'Edit Employee Profile' : 'Create New Employee Profile'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form layout="vertical" onFinish={handleSubmit(handleSave)}>
          <Form.Item
            label="Employee No / ID"
            validateStatus={errors.Emp_No ? 'error' : ''}
            help={errors.Emp_No?.message}
            required
          >
            <Input
              disabled={!!editingEmployee}
              placeholder="e.g. 10452"
              defaultValue={editingEmployee?.emp_no}
              onChange={(e) => {
                setValue('Emp_No', e.target.value);
                trigger('Emp_No');
              }}
            />
          </Form.Item>

          <Form.Item
            label="Full Name"
            validateStatus={errors.Emp_Name ? 'error' : ''}
            help={errors.Emp_Name?.message}
            required
          >
            <Input
              placeholder="e.g. Rajesh Kumar"
              defaultValue={editingEmployee?.emp_name}
              onChange={(e) => {
                setValue('Emp_Name', e.target.value);
                trigger('Emp_Name');
              }}
            />
          </Form.Item>

          <Form.Item
            label="Plant Associated"
            validateStatus={errors.Plant_Code ? 'error' : ''}
            help={errors.Plant_Code?.message}
            required
          >
            <Select
              placeholder="Select Plant"
              value={editingEmployee?.plant_code || undefined}
              onChange={(value) => {
                setValue('Plant_Code', value);
                trigger('Plant_Code');
              }}
              options={plants.map(p => ({ label: `${p.plant_name} (${p.plant_code})`, value: p.plant_code }))}
            />
          </Form.Item>

          <Form.Item
            label="Department"
            validateStatus={errors.Dept ? 'error' : ''}
            help={errors.Dept?.message}
            required
          >
            <Select
              placeholder="Select Department"
              value={editingEmployee?.dept ? String(editingEmployee.dept) : undefined}
              onChange={(value) => {
                setValue('Dept', value);
                trigger('Dept');
              }}
              options={depts.map(d => ({ label: `${d.dept_name} (${d.plant_code})`, value: String(d.dept_id) }))}
            />
          </Form.Item>

          <Form.Item
            label="Designation"
            validateStatus={errors.Designation ? 'error' : ''}
            help={errors.Designation?.message}
            required
          >
            <Input
              placeholder="e.g. Senior Technician"
              defaultValue={editingEmployee?.designation}
              onChange={(e) => {
                setValue('Designation', e.target.value);
                trigger('Designation');
              }}
            />
          </Form.Item>

          <Form.Item
            label="Email Address"
            validateStatus={errors.Mail_Id ? 'error' : ''}
            help={errors.Mail_Id?.message}
            required
          >
            <Input
              placeholder="e.g. rajesh@company.com"
              defaultValue={editingEmployee?.mail_id}
              onChange={(e) => {
                setValue('Mail_Id', e.target.value);
                trigger('Mail_Id');
              }}
            />
          </Form.Item>

          <Form.Item
            label="Mobile Number"
            validateStatus={errors.Mobile_No ? 'error' : ''}
            help={errors.Mobile_No?.message}
            required
          >
            <Input
              placeholder="10-digit number"
              defaultValue={editingEmployee?.mobile_no}
              onChange={(e) => {
                setValue('Mobile_No', e.target.value);
                trigger('Mobile_No');
              }}
            />
          </Form.Item>

          <Form.Item
            label="Password"
            validateStatus={errors.Password ? 'error' : ''}
            help={errors.Password?.message}
            required
          >
            <Input.Password
              placeholder="Min 4 characters"
              defaultValue={editingEmployee?.pwd}
              onChange={(e) => {
                setValue('Password', e.target.value);
                trigger('Password');
              }}
            />
          </Form.Item>

          <Form.Item style={{ textAlign: 'right', marginTop: 24, marginBottom: 0 }}>
            <Space>
              <Button 
                type="text"
                onClick={() => setIsModalOpen(false)} 
                icon={<FcCancel style={{ fontSize: '24px' }} />} 
                title="Cancel"
                style={{
                  border: 'none',
                  background: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 0
                }}
              />
              <Button 
                type="text" 
                htmlType="submit" 
                icon={<FcCheckmark style={{ fontSize: '24px' }} />} 
                title="Save"
                style={{
                  border: 'none',
                  background: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 0
                }}
              />
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
