import React, { useEffect, useState } from 'react';
import { DataGrid } from '../../components/common/DataGrid';
import { Modal, Form, Input, Select, InputNumber, Button, Space, Table, message, Popconfirm, Row, Col } from 'antd';
import { EditOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { FcEngineering } from 'react-icons/fc';
import api from '../../services/api';
import styles from './gap.module.css';

export default function Tool() {
  const [data, setData] = useState([]);
  const [plants, setPlants] = useState([]);
  const [shops, setShops] = useState([]);
  const [modules, setModules] = useState([]);
  const [lines, setLines] = useState([]);
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  // Form states
  const [plantCode, setPlantCode] = useState('');
  const [shopCode, setShopCode] = useState('');
  const [moduleCode, setModuleCode] = useState('');
  const [lineCode, setLineCode] = useState('');
  const [mchnCode, setMchnCode] = useState('');
  
  // Table rows in modal
  const [toolItems, setToolItems] = useState([
    { key: Date.now(), part_no: '', tool_name: '', norms: '', cost: '' }
  ]);

  const filteredShops = shops.filter(s => s.plant_code === plantCode);
  const filteredModules = modules.filter(m => m.plant_code === plantCode && m.shop_code === shopCode);
  const filteredLines = lines.filter(l => l.plant_code === plantCode && l.shop_code === shopCode && l.module_code === moduleCode);
  const filteredMachines = machines.filter(mc => mc.plant_code === plantCode && mc.line_code === lineCode);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [toolRes, plantRes, shopRes, modRes, lineRes, mchnRes] = await Promise.all([
        api.get('/generic/mst_tool').catch(() => ({ data: [] })),
        api.get('/plant'), api.get('/shop'), api.get('/module'), api.get('/line'), api.get('/machine')
      ]);
      setData(toolRes.data || []);
      setPlants(plantRes.data || []);
      setShops(shopRes.data || []);
      setModules(modRes.data || []);
      setLines(lineRes.data || []);
      setMachines(mchnRes.data || []);
    } catch (err) {
      message.error('Failed to load Tool master data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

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
  const userPlants = plants.filter(p => !userPlantCode || userPlantCode === 'all' || userPlantCode === '*' || userPlantCode === 'ADMIN' || String(p.plant_code) === String(userPlantCode));

  const showAddModal = () => {
    setEditing(null);
    const defPlant = (userPlantCode && userPlantCode !== 'all' && userPlantCode !== '*' && userPlantCode !== 'ADMIN') ? userPlantCode : '';
    setPlantCode(defPlant);
    setShopCode('');
    setModuleCode('');
    setLineCode('');
    setMchnCode('');
    setToolItems([{ key: Date.now(), part_no: '', tool_name: '', norms: '', cost: '' }]);
    setIsModalOpen(true);
  };

  const showEditModal = (r) => {
    setEditing(r);
    setPlantCode(r.Plant_Code || r.plant_code || '');
    setShopCode(r.Shop_Code || r.shop_code || '');
    setModuleCode(r.Module_Code || r.module_code || '');
    setLineCode(r.Line_Code || r.line_code || '');
    setMchnCode(r.Machine_Code || r.mchn_code || '');
    setToolItems([
      { key: Date.now(), part_no: r.Part_No || '', tool_name: r.Tool_Name || r.name || '', norms: r.Norms || '', cost: r.Cost || '' }
    ]);
    setIsModalOpen(true);
  };

  const handleAddItemRow = () => {
    setToolItems(prev => [...prev, { key: Date.now() + Math.random(), part_no: '', tool_name: '', norms: '', cost: '' }]);
  };

  const handleRemoveItemRow = (key) => {
    setToolItems(prev => prev.filter(item => item.key !== key));
  };

  const handleItemChange = (key, field, val) => {
    setToolItems(prev => prev.map(item => item.key === key ? { ...item, [field]: val } : item));
  };

  const handleSave = async () => {
    if (!plantCode) {
      message.error('Please select a Plant.');
      return;
    }
    try {
      const selectedMachine = machines.find(mc => mc.mchn_code === mchnCode);
      for (const item of toolItems) {
        const payload = {
          Plant_Code: plantCode,
          Shop_Code: shopCode,
          Module_Code: moduleCode,
          Line_Code: lineCode,
          Machine_Code: mchnCode,
          Machine_Name: selectedMachine?.mchn_name || '',
          Part_No: item.part_no,
          Tool_Name: item.tool_name,
          Norms: item.norms,
          Cost: item.cost
        };
        if (editing) {
          await api.put(`/generic/mst_tool/${editing.Id || editing.id}`, payload);
        } else {
          await api.post('/generic/mst_tool', payload);
        }
      }
      message.success('Tool details saved successfully.');
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      message.error(err.response?.data?.message || 'Error saving tool details.');
    }
  };

  const handleDelete = async (record) => {
    try {
      await api.delete(`/generic/mst_tool/${record.Id || record.id}`);
      message.success('Tool record deleted.');
      fetchData();
    } catch (err) {
      message.error('Failed to delete tool record.');
    }
  };

  const columns = [
    { title: 'Plant Name', dataIndex: 'Plant_Name', key: 'Plant_Name', render: (val, r) => val || r.plant_name || r.Plant_Code || '-' },
    { title: 'Shop Name', dataIndex: 'Shop_Name', key: 'Shop_Name', render: (val, r) => val || r.shop_name || r.Shop_Code || '-' },
    { title: 'Module Name', dataIndex: 'Module_Name', key: 'Module_Name', render: (val, r) => val || r.module_name || r.Module_Code || '-' },
    { title: 'Line Name', dataIndex: 'Line_Name', key: 'Line_Name', render: (val, r) => val || r.line_name || r.Line_Code || '-' },
    { title: 'Machine Code', dataIndex: 'Machine_Code', key: 'Machine_Code', render: (val, r) => val || r.mchn_code || '-' },
    { title: 'Machine Name', dataIndex: 'Machine_Name', key: 'Machine_Name', render: (val, r) => val || r.mchn_name || '-' },
    {
      title: 'Action', key: 'action',
      render: (_, record) => (
        <Space>
          <Button type="primary" ghost icon={<EditOutlined />} onClick={() => showEditModal(record)} />
          <Popconfirm title="Delete this Tool?" onConfirm={() => handleDelete(record)} okText="Yes" cancelText="No">
            <Button type="primary" danger ghost icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      )
    }
  ];

  const itemColumns = [
    {
      title: 'Part No', dataIndex: 'part_no', key: 'part_no',
      render: (_, r) => <Input value={r.part_no} onChange={(e) => handleItemChange(r.key, 'part_no', e.target.value)} placeholder="Part No" />
    },
    {
      title: 'Tool Name', dataIndex: 'tool_name', key: 'tool_name',
      render: (_, r) => <Input value={r.tool_name} onChange={(e) => handleItemChange(r.key, 'tool_name', e.target.value)} placeholder="Tool Name" />
    },
    {
      title: 'Norms', dataIndex: 'norms', key: 'norms',
      render: (_, r) => <Input value={r.norms} onChange={(e) => handleItemChange(r.key, 'norms', e.target.value)} placeholder="Norms" />
    },
    {
      title: 'Cost', dataIndex: 'cost', key: 'cost',
      render: (_, r) => <InputNumber style={{ width: '100%' }} value={r.cost} onChange={(v) => handleItemChange(r.key, 'cost', v)} placeholder="Cost" />
    },
    {
      title: '', key: 'remove',
      render: (_, r) => (
        <Button danger type="text" icon={<DeleteOutlined />} onClick={() => handleRemoveItemRow(r.key)} disabled={toolItems.length <= 1} />
      )
    }
  ];

  return (
    <div className={styles.container}>
      <div className={styles.headerSection}>
        <h2 className={styles.pageTitle}>
          <span style={{ backgroundColor: '#e0f2fe', border: '1px solid #bae6fd', borderRadius: '10px', padding: '8px 10px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginRight: '12px' }}>
            <FcEngineering style={{ fontSize: '24px' }} />
          </span>
          Master - Tools
        </h2>
      </div>
      <DataGrid rowKey={(r) => r.Id || r.id || Math.random()} columns={columns} dataSource={data} loading={loading} onAdd={showAddModal} addButtonText="Add Tool" />
      
      <Modal title={editing ? 'Edit Tool' : 'Add Tool'} open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={handleSave} destroyOnHidden width={750} okText="Save">
        <Form layout="vertical" style={{ marginTop: 12 }}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Plant" required>
                <Select placeholder="--Select Plant--" disabled={userPlantCode && userPlantCode !== 'all' && userPlantCode !== '*' && userPlantCode !== 'ADMIN'} value={plantCode || userPlantCode || undefined} onChange={(v) => { setPlantCode(v); setShopCode(''); setModuleCode(''); setLineCode(''); setMchnCode(''); }} options={userPlants.map(p => ({ label: `${p.plant_name} (${p.plant_code})`, value: p.plant_code }))} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Shop">
                <Select placeholder="Select Shop" value={shopCode || undefined} onChange={(v) => { setShopCode(v); setModuleCode(''); setLineCode(''); setMchnCode(''); }} options={filteredShops.map(s => ({ label: s.shop_name, value: s.shop_code }))} allowClear disabled={!plantCode} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="Module">
                <Select placeholder="Select Module" value={moduleCode || undefined} onChange={(v) => { setModuleCode(v); setLineCode(''); setMchnCode(''); }} options={filteredModules.map(m => ({ label: m.module_name, value: m.module_code }))} allowClear disabled={!shopCode} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Line">
                <Select placeholder="Select Line" value={lineCode || undefined} onChange={(v) => { setLineCode(v); setMchnCode(''); }} options={filteredLines.map(l => ({ label: l.line_name, value: l.line_code }))} allowClear disabled={!moduleCode} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={24}>
              <Form.Item label="Machine">
                <Select placeholder="Select Machine" value={mchnCode || undefined} onChange={(v) => setMchnCode(v)} options={filteredMachines.map(mc => ({ label: `${mc.mchn_code} - ${mc.mchn_name}`, value: mc.mchn_code }))} allowClear disabled={!lineCode} />
              </Form.Item>
            </Col>
          </Row>

          <div style={{ marginTop: 12, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h4 style={{ margin: 0, fontWeight: 600 }}>Tool Details Table</h4>
            <Button type="dashed" icon={<PlusOutlined />} onClick={handleAddItemRow}>Add Row</Button>
          </div>

          <Table pagination={false} columns={itemColumns} dataSource={toolItems} rowKey="key" size="small" />
        </Form>
      </Modal>
    </div>
  );
}
