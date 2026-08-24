import React, { useEffect, useState } from 'react';
import { DataGrid } from '../../components/common/DataGrid';
import { Modal, Form, Input, Select, Checkbox, InputNumber, Button, Space, App, Row, Col, Switch } from 'antd';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../../services/api';
import { useRolePermissions } from '../../hooks/useRolePermissions';
import { EditOutlined } from '@ant-design/icons';
import { FcAutomotive, FcSettings } from 'react-icons/fc';
import saveIcon from '../../assets/save-icon.png';
import cancelIcon from '../../assets/cancel-icon.png';
import styles from './machine.module.css';

const machineSchema = z.object({
  mchn_code: z.string().optional(),
  mchn_name: z.string().min(2, 'Machine Name must be at least 2 characters'),
  sap_mchn_code: z.string().optional(),
  plant_code: z.string().min(1, 'Plant is required'),
  shop_code: z.string().optional(),
  module_code: z.string().optional(),
  line_code: z.string().optional(),
  group_id: z.string().optional(),
  subgroup_id: z.string().optional(),
  category_id: z.string().optional(),
  output_per_hr: z.any().optional(),
  is_rml_input: z.boolean().optional(),
  utility: z.boolean().optional(),
  critical_machine: z.boolean().optional(),
});

export default function Machine() {
  const { message } = App.useApp();
  const [data, setData] = useState([]);
  const [plants, setPlants] = useState([]);
  const [shops, setShops] = useState([]);
  const [modules, setModules] = useState([]);
  const [lines, setLines] = useState([]);
  const [groups, setGroups] = useState([]);
  const [subgroups, setSubgroups] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const { canCreate, canEdit } = useRolePermissions('machine');

  const { handleSubmit, setValue, trigger, watch, formState: { errors }, reset } = useForm({
    resolver: zodResolver(machineSchema),
    defaultValues: {
      mchn_code: '',
      mchn_name: '',
      sap_mchn_code: '',
      plant_code: '',
      shop_code: '',
      module_code: '',
      line_code: '',
      group_id: '',
      subgroup_id: '',
      category_id: '',
      output_per_hr: '',
      is_rml_input: false,
      utility: false,
      critical_machine: false
    }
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
  const selectedModule = watch('module_code');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [mRes, pRes, sRes, modRes, lRes, gRes, sgRes, catRes] = await Promise.all([
        api.get('/machine'),
        api.get('/plant'),
        api.get('/shop'),
        api.get('/module'),
        api.get('/line'),
        api.get('/generic/mst_group'),
        api.get('/generic/mst_subgroup'),
        api.get('/generic/mst_category')
      ]);

      let machinesData = Array.isArray(mRes.data) ? mRes.data : [];
      if (!isSuperAdmin && userPlantCode) {
        machinesData = machinesData.filter(m => String(m.plant_code || m.Plant_Code || '').trim() === String(userPlantCode).trim());
      }
      setData(machinesData);
      setPlants(Array.isArray(pRes.data) ? pRes.data : []);
      setShops(Array.isArray(sRes.data) ? sRes.data : []);
      setModules(Array.isArray(modRes.data) ? modRes.data : []);
      setLines(Array.isArray(lRes.data) ? lRes.data : []);
      setGroups(Array.isArray(gRes.data) ? gRes.data : []);
      setSubgroups(Array.isArray(sgRes.data) ? sgRes.data : []);
      setCategories(Array.isArray(catRes.data) ? catRes.data : []);
    } catch (err) {
      console.error(err);
      message.error('Failed to load machine master dependencies.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const userPlants = Array.isArray(plants) 
    ? plants.filter(p => !userPlantCode || userPlantCode === 'all' || userPlantCode === '*' || userPlantCode === 'ADMIN' || String(p.plant_code || p.Plant_Code || '').trim() === String(userPlantCode).trim()) 
    : [];

  const filteredShops = Array.isArray(shops) 
    ? shops.filter(s => !selectedPlant || String(s.plant_code || s.Plant_Code || s.Plant_code || '').trim() === String(selectedPlant).trim()) 
    : [];

  const filteredModules = Array.isArray(modules) 
    ? modules.filter(m => {
        const mPlant = String(m.plant_code || m.Plant_Code || m.Plant_code || '').trim();
        const mShop = String(m.shop_code || m.Shop_Code || m.Shop_code || '').trim();
        if (selectedPlant && mPlant && mPlant !== String(selectedPlant).trim()) return false;
        if (selectedShop && mShop && mShop !== String(selectedShop).trim()) return false;
        return true;
      }) 
    : [];

  const filteredLines = Array.isArray(lines) 
    ? lines.filter(l => {
        const lPlant = String(l.plant_code || l.Plant_Code || l.Plant_code || '').trim();
        const lShop = String(l.shop_code || l.Shop_Code || l.Shop_code || '').trim();
        const lModule = String(l.module_code || l.Module_Code || l.Module_code || '').trim();
        if (selectedPlant && lPlant && lPlant !== String(selectedPlant).trim()) return false;
        if (selectedShop && lShop && lShop !== String(selectedShop).trim()) return false;
        if (selectedModule && lModule && lModule !== String(selectedModule).trim()) return false;
        return true;
      }) 
    : [];

  const showAddModal = () => {
    setEditing(null);
    const defaultPlant = (userPlantCode && userPlantCode !== 'all' && userPlantCode !== '*') ? String(userPlantCode) : '';
    reset({
      mchn_code: '',
      mchn_name: '',
      sap_mchn_code: '',
      plant_code: defaultPlant,
      shop_code: '',
      module_code: '',
      line_code: '',
      group_id: '',
      subgroup_id: '',
      category_id: '',
      output_per_hr: '',
      is_rml_input: false,
      utility: false,
      critical_machine: false
    });
    setIsModalOpen(true);
  };

  const showEditModal = (r) => {
    setEditing(r);
    reset({
      mchn_code: r.mchn_code,
      mchn_name: r.mchn_name,
      sap_mchn_code: r.sap_mchn_code || r.asset_no || '',
      plant_code: r.plant_code || '',
      shop_code: r.shop_code || '',
      module_code: r.module_code || '',
      line_code: r.line_code || '',
      group_id: r.group_id ? String(r.group_id) : '',
      subgroup_id: r.subgroup_id ? String(r.subgroup_id) : '',
      category_id: r.category_id ? String(r.category_id) : '',
      output_per_hr: r.output_per_hr || '',
      is_rml_input: r.is_rml_input === true || r.is_rml_input === 'Y',
      utility: r.utility === true || r.utility === 'Y',
      critical_machine: r.critical_machine === true || r.critical_machine === 'Y'
    });
    setIsModalOpen(true);
  };

  const handleSave = async (formData) => {
    try {
      const payload = {
        ...formData,
        asset_no: formData.sap_mchn_code
      };
      if (!isSuperAdmin && userPlantCode) {
        payload.plant_code = userPlantCode;
      }
      if (editing) {
        await api.put(`/machine/${editing.mchn_code}`, payload);
        message.success('Machine updated.');
      } else {
        await api.post('/machine', payload);
        message.success('Machine created.');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      message.error(err.response?.data?.message || 'Error saving machine.');
    }
  };

  const handleToggleStatus = async (record, checked) => {
    const newStatus = checked ? 'N' : 'Y';
    setData(prev => prev.map(r => String(r.mchn_code) === String(record.mchn_code) ? { ...r, del_status: newStatus, Del_Status: newStatus } : r));
    try {
      await api.put(`/machine/${record.mchn_code}`, { del_status: newStatus });
      message.success(`Machine status changed to ${checked ? 'Active' : 'Inactive'}.`);
    } catch (err) {
      console.error(err);
      message.error('Failed to update machine status.');
      fetchData();
    }
  };

  const columns = [
    { title: 'Plant Name', dataIndex: 'plant_name', key: 'plant_name' },
    { title: 'Shop Name', dataIndex: 'shop_name', key: 'shop_name' },
    { title: 'Module Name', dataIndex: 'module_name', key: 'module_name' },
    { title: 'Line Name', dataIndex: 'line_name', key: 'line_name' },
    { title: 'Machine Code', dataIndex: 'mchn_code', key: 'mchn_code' },
    { title: 'Machine Name', dataIndex: 'mchn_name', key: 'mchn_name' },
    { title: 'SAP Machine Code', dataIndex: 'sap_mchn_code', key: 'sap_mchn_code', render: (val, r) => val || r.asset_no || '-' },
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
    }
  ];

  return (
    <div className={styles.container}>
      <div className={styles.headerSection}>
        <h2 className={styles.pageTitle}>
          <span 
            style={{
              backgroundColor: '#f3e8ff',
              border: '1px solid #e9d5ff',
              borderRadius: '10px',
              padding: '8px 10px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: '12px'
            }}
          >
            <FcAutomotive style={{ fontSize: '24px' }} />
          </span>
          Master - Machine
        </h2>
      </div>
      <DataGrid rowKey="mchn_code" columns={canEdit ? columns : columns.filter(c => c.key !== 'action')} dataSource={data} loading={loading} onAdd={canCreate ? showAddModal : null} addButtonText="Add Machine" />
      <Modal title={<span style={{ fontWeight: 700, fontSize: 18, color: '#1e293b' }}>{editing ? 'Edit Machine' : 'Add Machine'}</span>} open={isModalOpen} onCancel={() => setIsModalOpen(false)} footer={null} destroyOnHidden width={960} style={{ top: 40 }}>
        <Form layout="vertical" onFinish={handleSubmit(handleSave)} style={{ marginTop: 16 }}>
          {/* Row 1: Plant & Hierarchy */}
          <Row gutter={[16, 12]}>
            <Col xs={24} sm={12} md={6}>
              <Form.Item label={<span style={{ fontWeight: 600 }}>Plant</span>} validateStatus={errors.plant_code ? 'error' : ''} help={errors.plant_code?.message} required>
                <Select placeholder="--Select Plant--" disabled={userPlantCode && userPlantCode !== 'all' && userPlantCode !== '*' && userPlantCode !== 'ADMIN'} value={watch('plant_code') || (userPlantCode && userPlantCode !== 'all' && userPlantCode !== '*' ? String(userPlantCode) : undefined)} onChange={(v) => { setValue('plant_code', v); setValue('shop_code', ''); setValue('module_code', ''); setValue('line_code', ''); trigger('plant_code'); }} options={userPlants.map(p => ({ label: `${p.plant_name || p.Plant_Name || p.name} (${p.plant_code || p.Plant_Code})`, value: String(p.plant_code || p.Plant_Code) }))} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item label={<span style={{ fontWeight: 600 }}>Shop</span>}>
                <Select placeholder="Select Shop" value={watch('shop_code') || undefined} onChange={(v) => { setValue('shop_code', v); setValue('module_code', ''); setValue('line_code', ''); }} options={filteredShops.map(s => ({ label: s.shop_name || s.Shop_Name || s.Shop_name || `Shop ${s.shop_code || s.Shop_code}`, value: String(s.shop_code || s.Shop_code || s.Shop_Code) }))} allowClear disabled={!selectedPlant} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item label={<span style={{ fontWeight: 600 }}>Module</span>}>
                <Select placeholder="Select Module" value={watch('module_code') || undefined} onChange={(v) => { setValue('module_code', v); setValue('line_code', ''); }} options={filteredModules.map(m => ({ label: m.module_name || m.Module_Name || m.Module_name || `Module ${m.module_code || m.Module_Code}`, value: String(m.module_code || m.Module_Code || m.Module_code) }))} allowClear disabled={!selectedShop} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item label={<span style={{ fontWeight: 600 }}>Line</span>}>
                <Select placeholder="Select Line" value={watch('line_code') || undefined} onChange={(v) => setValue('line_code', v)} options={filteredLines.map(l => ({ label: l.line_name || l.Line_Name || l.Line_name || `Line ${l.line_code || l.Line_code}`, value: String(l.line_code || l.Line_code || l.Line_Code) }))} allowClear disabled={!selectedModule} />
              </Form.Item>
            </Col>
          </Row>

          {/* Row 2: Grouping & Output */}
          <Row gutter={[16, 12]}>
            <Col xs={24} sm={12} md={6}>
              <Form.Item label={<span style={{ fontWeight: 600 }}>Group</span>}>
                <Select
                  placeholder="Select Group"
                  value={watch('group_id') || undefined}
                  onChange={(v) => setValue('group_id', v)}
                  options={(Array.isArray(groups) ? groups : [])
                    .filter(g => !selectedPlant || String(g.Plant_Code || g.plant_code || '') === String(selectedPlant))
                    .map(g => ({ label: g.Groupname || g.group_name || g.GroupName || `Group ${g.ID}`, value: String(g.ID || g.id) }))}
                  allowClear
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item label={<span style={{ fontWeight: 600 }}>Subgroup</span>}>
                <Select
                  placeholder="Select Subgroup"
                  value={watch('subgroup_id') || undefined}
                  onChange={(v) => setValue('subgroup_id', v)}
                  options={(Array.isArray(subgroups) ? subgroups : [])
                    .filter(sg => !selectedPlant || String(sg.Plant_Code || sg.plant_code || '') === String(selectedPlant))
                    .map(sg => ({ label: sg.Name || sg.SubGroupName || sg.subgroup_name || sg.name || `Subgroup ${sg.Id}`, value: String(sg.Id || sg.id) }))}
                  allowClear
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item label={<span style={{ fontWeight: 600 }}>Category</span>}>
                <Select
                  placeholder="Select Category"
                  value={watch('category_id') || undefined}
                  onChange={(v) => setValue('category_id', v)}
                  options={(Array.isArray(categories) ? categories : [])
                    .filter(c => !selectedPlant || String(c.Plant_Code || c.plant_code || '') === String(selectedPlant))
                    .map(c => ({ label: c.Category_Name || c.category_name || c.name || `Category ${c.Category_ID}`, value: String(c.Category_ID || c.id) }))}
                  allowClear
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item label={<span style={{ fontWeight: 600 }}>Output per Hr</span>}>
                <InputNumber style={{ width: '100%' }} value={watch('output_per_hr') || undefined} placeholder="e.g. 50" onChange={(v) => setValue('output_per_hr', v)} />
              </Form.Item>
            </Col>
          </Row>

          {/* Row 3: Machine Identification */}
          <Row gutter={[16, 12]}>
            <Col xs={24} sm={12} md={12}>
              <Form.Item label={<span style={{ fontWeight: 600 }}>Machine Name</span>} validateStatus={errors.mchn_name ? 'error' : ''} help={errors.mchn_name?.message} required>
                <Input value={watch('mchn_name') || ''} placeholder="e.g. CNC Lathe 5-Axis" onChange={(e) => { setValue('mchn_name', e.target.value); trigger('mchn_name'); }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={12}>
              <Form.Item label={<span style={{ fontWeight: 600 }}>SAP Machine Code</span>}>
                <Input value={watch('sap_mchn_code') || ''} placeholder="e.g. SAP1004" onChange={(e) => setValue('sap_mchn_code', e.target.value)} />
              </Form.Item>
            </Col>
          </Row>

          {/* Row 4: Flags & Submit Actions */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTop: '1px solid #f1f5f9' }}>
            <Space size="large">
              <Checkbox checked={watch('is_rml_input')} onChange={(e) => setValue('is_rml_input', e.target.checked)}><span style={{ fontWeight: 500 }}>Is RML Input</span></Checkbox>
              <Checkbox checked={watch('utility')} onChange={(e) => setValue('utility', e.target.checked)}><span style={{ fontWeight: 500 }}>Utility</span></Checkbox>
              <Checkbox checked={watch('critical_machine')} onChange={(e) => setValue('critical_machine', e.target.checked)}><span style={{ fontWeight: 500 }}>Critical Machine</span></Checkbox>
            </Space>
            <Space size="middle">
              <Button type="text" title="Cancel" icon={<img src={cancelIcon} alt="Cancel" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />} onClick={() => setIsModalOpen(false)} style={{ border: 'none', background: 'transparent', boxShadow: 'none', padding: 0, cursor: 'pointer' }} />
              <Button type="text" title="Save" htmlType="submit" icon={<img src={saveIcon} alt="Save" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />} style={{ border: 'none', background: 'transparent', boxShadow: 'none', padding: 0, cursor: 'pointer' }} />
            </Space>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
