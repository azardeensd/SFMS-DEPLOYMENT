import React, { useEffect, useState } from 'react';
import { DataGrid } from '../../components/common/DataGrid';
import { App, Modal, Form, Input, Select, Checkbox, Button, Switch } from 'antd';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../../services/api';
import { useRolePermissions } from '../../hooks/useRolePermissions';
import { EditOutlined } from '@ant-design/icons';
import { FcDoNotInsert, FcSettings } from 'react-icons/fc';
import saveIcon from '../../assets/save-icon.png';
import cancelIcon from '../../assets/cancel-icon.png';
import styles from './gap.module.css';

const PROBLEM_TYPES = ['Man', 'Machine', 'Material', 'Method', 'Quality', 'Safety'];

const gapSchema = z.object({
  gap_name: z.string().min(2, 'Stoppage Reason must be at least 2 characters'),
  plant_code: z.string().min(1, 'Plant is required'),
  dept_code: z.string().optional(),
  problem_types: z.array(z.string()).optional(),
});

export default function Gap() {
  const { message } = App.useApp();
  const [data, setData] = useState([]);
  const [plants, setPlants] = useState([]);
  const [depts, setDepts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [plantCode, setPlantCode] = useState('');
  const [deptCode, setDeptCode] = useState('');

  const { canCreate, canEdit } = useRolePermissions('gap');

  const { handleSubmit, setValue, trigger, formState: { errors }, reset } = useForm({
    resolver: zodResolver(gapSchema),
    defaultValues: { gap_name: '', plant_code: '', dept_code: '', problem_types: [] }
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
  const userPlants = Array.isArray(plants) ? plants.filter(p => !userPlantCode || userPlantCode === 'all' || userPlantCode === '*' || userPlantCode === 'ADMIN' || String(p.plant_code) === String(userPlantCode)) : [];

  const filteredDepts = Array.isArray(depts) ? depts.filter(d => {
    if (!plantCode) return true;
    const dPlant = String(d.plant_code || d.Plant_Code || '').trim();
    return !dPlant || dPlant === String(plantCode).trim();
  }) : [];

  const uniqueDepts = [];
  const seenDeptKeys = new Set();
  filteredDepts.forEach(d => {
    const key = `${d.dept_id || d.id || d.dept_code || d.dept_name}`;
    if (!seenDeptKeys.has(key)) {
      seenDeptKeys.add(key);
      uniqueDepts.push(d);
    }
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [gapRes, plantRes, deptRes] = await Promise.all([
        api.get('/gap'),
        api.get('/plant'),
        api.get('/dept')
      ]);

      const deptList = Array.isArray(deptRes.data) ? deptRes.data : [];
      setPlants(Array.isArray(plantRes.data) ? plantRes.data : []);
      setDepts(deptList);

      let gapData = Array.isArray(gapRes.data) ? gapRes.data : [];
      if (!isSuperAdmin && userPlantCode) {
        gapData = gapData.filter(g => String(g.plant_code || g.Plant_Code || '').trim() === String(userPlantCode).trim());
      }

      gapData = gapData.map(g => {
        const dVal = g.Dept || g.dept || g.dept_code || g.dept_id;
        const dObj = deptList.find(d => String(d.dept_id || d.id) === String(dVal) || String(d.dept_name || '').toLowerCase() === String(dVal || '').toLowerCase() || String(d.dept_code || '').toLowerCase() === String(dVal || '').toLowerCase());
        const pObj = (Array.isArray(plantRes.data) ? plantRes.data : []).find(p => String(p.plant_code) === String(g.plant_code || g.Plant_Code));

        return {
          ...g,
          plant_name: pObj ? pObj.plant_name : (g.plant_name || g.Plant_Name || g.plant_code || '-'),
          dept_name: dObj ? dObj.dept_name : (g.dept_name || g.Dept_Name || dVal || '-')
        };
      });

      setData(gapData);
    } catch (err) {
      console.error(err);
      message.error('Failed to load stoppage reason data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const showAddModal = () => {
    setEditing(null);
    setSelectedTypes([]);
    const defPlant = (userPlantCode && userPlantCode !== 'all' && userPlantCode !== '*' && userPlantCode !== 'ADMIN') ? userPlantCode : '';
    setPlantCode(defPlant);
    setDeptCode('');
    reset({ gap_name: '', plant_code: defPlant, dept_code: '', problem_types: [] });
    setIsModalOpen(true);
  };

  const showEditModal = (r) => {
    setEditing(r);
    setPlantCode(r.plant_code || r.Plant_Code || '');
    const curDept = r.Dept || r.dept || r.dept_code || r.dept_id || '';
    setDeptCode(curDept);

    const rawTypes = r.problem_types || r.problem_type || r.type_desc || r.Type_Desc || '';
    const typesArr = rawTypes ? (Array.isArray(rawTypes) ? rawTypes : String(rawTypes).split(',').map(s => s.trim())) : [];
    setSelectedTypes(typesArr);
    reset({ gap_name: r.gap_name || r.Gap_Name, plant_code: r.plant_code || r.Plant_Code, dept_code: curDept, problem_types: typesArr });
    setIsModalOpen(true);
  };

  const handleSave = async (formData) => {
    try {
      const payload = {
        gap_name: formData.gap_name,
        plant_code: plantCode,
        dept: deptCode,
        problem_types: selectedTypes.join(',')
      };
      if (editing) {
        await api.put(`/gap/${editing.id}`, payload);
        message.success('Stoppage reason updated.');
      } else {
        await api.post('/gap', payload);
        message.success('Stoppage reason created.');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      message.error(err.response?.data?.message || 'Error saving stoppage reason.');
    }
  };

  const handleToggleStatus = async (record, checked) => {
    const statusVal = checked ? 'N' : 'Y';
    setData(prev => prev.map(g => String(g.id) === String(record.id) ? { ...g, del_status: statusVal, Del_Status: statusVal } : g));
    try {
      await api.put(`/gap/${record.id}`, { del_status: statusVal });
      message.success('Stoppage reason status updated.');
      fetchData();
    } catch (err) {
      console.error(err);
      message.error('Failed to update status.');
      fetchData();
    }
  };

  const columns = [
    { title: 'Plant Name', dataIndex: 'plant_name', key: 'plant_name', render: (val, r) => val || r.plant_code || '-' },
    { title: 'Stoppage Reason (Gap)', dataIndex: 'gap_name', key: 'gap_name', render: (val, r) => val || r.Gap_Name || '-' },
    { title: 'Problem Type', dataIndex: 'problem_types', key: 'problem_types', render: (val, r) => val || r.problem_type || r.type_desc || r.Type_Desc || '-' },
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
            <FcDoNotInsert style={{ fontSize: '24px' }} />
          </span>
          Line Stoppage Reason Master
        </h2>
      </div>
      <DataGrid rowKey="id" columns={canEdit ? columns : columns.filter(c => c.key !== 'action')} dataSource={data} loading={loading} onAdd={canCreate ? showAddModal : null} addButtonText="Add Stoppage Reason" />
      <Modal title={editing ? 'Edit Stoppage Reason' : 'Add Stoppage Reason'} open={isModalOpen} onCancel={() => setIsModalOpen(false)} footer={null} destroyOnHidden>
        <Form layout="vertical" onFinish={handleSubmit(handleSave)}>
          <Form.Item label="Plant" validateStatus={errors.plant_code ? 'error' : ''} help={errors.plant_code?.message} required>
            <Select placeholder="Select Plant" value={plantCode || undefined} onChange={(v) => { setPlantCode(v); setValue('plant_code', v); trigger('plant_code'); }} options={userPlants.map(p => ({ label: p.plant_name, value: p.plant_code }))} />
          </Form.Item>
          <Form.Item label="Stoppage Reason (Gap)" validateStatus={errors.gap_name ? 'error' : ''} help={errors.gap_name?.message} required>
            <Input defaultValue={editing?.gap_name} placeholder="e.g. Material Shortage" onChange={(e) => { setValue('gap_name', e.target.value); trigger('gap_name'); }} />
          </Form.Item>
          <Form.Item label="Problem Types">
            <Checkbox.Group options={PROBLEM_TYPES} value={selectedTypes} onChange={setSelectedTypes} />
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
