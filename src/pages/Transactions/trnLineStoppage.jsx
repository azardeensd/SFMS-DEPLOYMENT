import React, { useEffect, useState, useContext } from 'react';
import { DataGrid } from '../../components/common/DataGrid';
import { Modal, Form, Input, Select, Switch, Button, Space, App, Popconfirm, DatePicker, Row, Col, Card } from 'antd';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../../services/api';
import { AuthContext } from '../../context/AuthContext';
import { DeleteOutlined, CheckCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { FcExpired } from 'react-icons/fc';
import dayjs from 'dayjs';
import saveIcon from '../../assets/save-icon.png';
import cancelIcon from '../../assets/cancel-icon.png';
import styles from './trnLineStoppage.module.css';

const stoppageOpenSchema = z.object({
  servicetype: z.string().min(1, 'Stoppage type is required'),
  plant_code: z.string().min(1, 'Plant Code is required'),
  shop_code: z.string().min(1, 'Shop is required'),
  module_code: z.string().min(1, 'Module is required'),
  line_code: z.string().min(1, 'Line is required'),
  machine_code: z.string().min(1, 'Machine is required'),
  type_code: z.string().min(1, 'Problem Type is required'),
  linereason_code: z.string().min(1, 'Stoppage Reason is required'),
  reason: z.string().min(5, 'Remarks must be at least 5 characters'),
  loto: z.boolean().default(false),
  entry_date: z.any().refine(val => val !== null, { message: 'Entry Date is required' }),
  emp_no: z.string().optional(),
  emp_name: z.string().optional(),
  functional_location: z.string().optional(),
});

const stoppageCloseSchema = z.object({
  close_date: z.any().refine(val => val !== null, { message: 'Close Date is required' }),
  closure: z.string().min(1, 'Reason is required'),
  phenomena: z.string().optional(),
  closed_by_emp_no: z.string().optional(),
  closed_by_emp_name: z.string().optional(),
});

export default function TrnLineStoppage() {
  const { user } = useContext(AuthContext);
  const { message } = App.useApp();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  // Metadata dropdown state lists
  const [metadata, setMetadata] = useState({
    plants: [],
    shops: [],
    modules: [],
    lines: [],
    machines: [],
    types: [],
    reasons: [],
    breakdowns: [],
    mappings: [],
    employees: [],
    funcLocations: [],
    phenomena: [],
  });

  const [isCloseOpen, setIsCloseOpen] = useState(false);
  const [resolvingItem, setResolvingItem] = useState(null);

  // Form Hooks
  const openForm = useForm({
    resolver: zodResolver(stoppageOpenSchema),
    defaultValues: {
      servicetype: 'Breakdown',
      plant_code: '',
      shop_code: '',
      module_code: '',
      line_code: '',
      machine_code: '',
      type_code: '',
      linereason_code: '',
      reason: '',
      loto: false,
      entry_date: null,
      emp_no: '',
      emp_name: '',
      functional_location: ''
    }
  });

  const closeForm = useForm({
    resolver: zodResolver(stoppageCloseSchema),
    defaultValues: { close_date: null, closure: '', phenomena: '', closed_by_emp_no: '', closed_by_emp_name: '' }
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await api.get('/trnLineStoppage');
      let txnData = Array.isArray(response.data) ? response.data : [];
      const userRole = user?.empGroup || user?.role || (user?.isAdmin ? 'Super Admin' : 'Plant Admin');
      const isSuperAdmin = userRole === 'Super Admin' || user?.isAdmin === 1 || user?.plantCode === 'all' || user?.plantCode === '*';

      if (!isSuperAdmin && user?.plantCode) {
        txnData = txnData.filter(r => {
          const rPlant = String(r.plant_code || r.Plant_Code || r.Plant || '').trim();
          return !rPlant || rPlant === String(user.plantCode).trim() || (rPlant === '1150' && String(user.plantCode).trim() === '1150') || (r.plant_name && r.plant_name.includes('VARANAVASI') && String(user.plantCode).trim() === '1150');
        });
      }
      setData(txnData);
    } catch (err) {
      console.error(err);
      message.error('Failed to load downtime transaction logs.');
    } finally {
      setLoading(false);
    }
  };

  const fetchDropdowns = async () => {
    try {
      const [plantsRes, shopsRes, modulesRes, linesRes, machinesRes, typesRes, reasonsRes, breakdownsRes, mappingsRes, empRes, funcRes, phenRes, closureRes] = await Promise.all([
        api.get('/plant'),
        api.get('/shop'),
        api.get('/module'),
        api.get('/line'),
        api.get('/machine'),
        api.get('/type?activeOnly=true'),
        api.get('/gap'), // Line Stoppage Reasons (Gaps)
        api.get('/generic/Mst_BreakDown'), // Breakdown Types
        api.get(`/generic/Mst_TypeReason_Mapping${user?.plantCode ? `?plant_code=${user.plantCode}` : ''}`), // Type-Reason Mappings
        api.get('/employee'), // Employees list
        api.get('/generic/mst_Functional_Location'), // Functional Locations list
        api.get('/generic/Phenomena'), // Phenomena list
        api.get('/generic/Mst_Closure'), // Closure Reasons / Phenomena by Problem Type
      ]);
      setMetadata({
        plants: Array.isArray(plantsRes.data) ? plantsRes.data : [],
        shops: Array.isArray(shopsRes.data) ? shopsRes.data : [],
        modules: Array.isArray(modulesRes.data) ? modulesRes.data : [],
        lines: Array.isArray(linesRes.data) ? linesRes.data : [],
        machines: Array.isArray(machinesRes.data) ? machinesRes.data : [],
        types: Array.isArray(typesRes.data) ? typesRes.data : [],
        reasons: Array.isArray(reasonsRes.data) ? reasonsRes.data : [],
        breakdowns: Array.isArray(breakdownsRes.data) ? breakdownsRes.data : [],
        mappings: Array.isArray(mappingsRes.data) ? mappingsRes.data : [],
        employees: Array.isArray(empRes.data) ? empRes.data : [],
        funcLocations: Array.isArray(funcRes.data) ? funcRes.data : [],
        phenomena: Array.isArray(phenRes.data) ? phenRes.data : [],
        closures: Array.isArray(closureRes.data) ? closureRes.data : [],
      });
    } catch (err) {
      console.error(err);
      message.error('Failed to pre-fetch hierarchy lists.');
    }
  };

  useEffect(() => {
    fetchData();
    fetchDropdowns();
  }, []);

  // Pre-fill user plant, employee info, and start time
  useEffect(() => {
    if (user?.plantCode) {
      openForm.setValue('plant_code', String(user.plantCode));
    }
    const empNoVal = user?.empNo || user?.empCode || user?.empId;
    if (empNoVal) {
      openForm.setValue('emp_no', String(empNoVal));
    }
    if (user?.empName || user?.name) {
      openForm.setValue('emp_name', String(user.empName || user.name));
    }
    openForm.setValue('entry_date', dayjs());
  }, [user, metadata.plants]);

  const showCloseModal = (record) => {
    setResolvingItem(record);
    const empNo = user?.empNo || user?.empCode || user?.empId ? String(user.empNo || user.empCode || user.empId) : '';
    const empName = user?.empName || user?.name ? String(user.empName || user.name) : '';
    closeForm.reset({
      close_date: dayjs(),
      closure: '',
      phenomena: '',
      closed_by_emp_no: empNo,
      closed_by_emp_name: empName,
    });
    setIsCloseOpen(true);
  };

  const handleOpenSave = async (formData) => {
    try {
      const postData = {
        ...formData,
        entry_date: formData.entry_date.toISOString(),
        loto: formData.loto ? 1 : 0
      };
      await api.post('/trnLineStoppage', postData);
      message.success('Downtime incident logged successfully.');
      
      // Reset form options to empty except plant, type, and entry time
      handleResetForm();
      fetchData();
    } catch (err) {
      console.error(err);
      message.error(err.response?.data?.message || 'Failed to open downtime incident.');
    }
  };

  const handleResetForm = () => {
    openForm.reset({
      servicetype: 'Breakdown',
      plant_code: (!isSuperAdmin && user?.plantCode) ? String(user.plantCode) : '',
      shop_code: '',
      module_code: '',
      line_code: '',
      machine_code: '',
      type_code: '',
      linereason_code: '',
      reason: '',
      loto: false,
      entry_date: dayjs(),
      emp_no: user?.empNo || user?.empCode || user?.empId ? String(user.empNo || user.empCode || user.empId) : '',
      emp_name: user?.empName || user?.name ? String(user.empName || user.name) : '',
      functional_location: ''
    });
  };

  const handleCloseSave = async (formData) => {
    try {
      const putData = {
        ...formData,
        close_date: formData.close_date.toISOString()
      };
      await api.put(`/trnLineStoppage/${resolvingItem.id}`, putData);
      message.success('Stoppage resolved and closed successfully.');
      setIsCloseOpen(false);
      fetchData();
    } catch (err) {
      console.error(err);
      message.error(err.response?.data?.message || 'Failed to close ticket.');
    }
  };

  const handleDelete = async (record) => {
    try {
      await api.delete(`/trnLineStoppage/${record.id}`);
      message.success('Transaction record removed.');
      fetchData();
    } catch (err) {
      console.error(err);
      message.error('Failed to delete transaction entry.');
    }
  };

  // Filter lists based on selected plant / shop / line
  const activePlant = openForm.watch('plant_code');
  const activeShop = openForm.watch('shop_code');
  const activeModule = openForm.watch('module_code');
  const activeLine = openForm.watch('line_code');
  const activeMachineCode = openForm.watch('machine_code');

  const selectedMachineObj = (metadata.machines || []).find(
    m => String(m.mchn_code || m.Mchn_code || '').trim() === String(activeMachineCode || '').trim()
  );
  const selectedSapMachineCode = selectedMachineObj
    ? (selectedMachineObj.sap_mchn_code || selectedMachineObj.SAPMchn_Code || selectedMachineObj.asset_no || selectedMachineObj.Asset_No || '')
    : '';

  const activeTypeCode = openForm.watch('type_code');

  const mappedReasonIds = new Set(
    (metadata.mappings || [])
      .filter(m => 
        String(m.Type_Code || m.type_code) === String(activeTypeCode) &&
        (!activePlant || String(m.Plant_Code || m.plant_code) === String(activePlant))
      )
      .map(m => String(m.Reason_Code || m.reason_code))
  );

  const filteredReasons = metadata.reasons.filter(r => {
    if (activePlant && String(r.plant_code || r.Plant_Code || '') !== String(activePlant)) {
      return false;
    }
    if (activeTypeCode) {
      if (mappedReasonIds.size > 0) {
        return mappedReasonIds.has(String(r.id || r.Id));
      }
      const rType = String(r.type_code || r.Type_Code || r.problem_type || '');
      if (rType) {
        return rType === String(activeTypeCode);
      }
    }
    return true;
  });

  const userRole = user?.empGroup || user?.role || (user?.isAdmin ? 'Super Admin' : 'Plant Admin');
  const isSuperAdmin = userRole === 'Super Admin' || user?.isAdmin === 1 || user?.plantCode === 'all' || user?.plantCode === '*';
  const userPlants = metadata.plants.filter(p => !user?.plantCode || user?.plantCode === 'all' || user?.plantCode === '*' || user?.plantCode === 'ADMIN' || String(p.plant_code) === String(user?.plantCode));

  const filteredShops = metadata.shops.filter(s => String(s.plant_code) === String(activePlant));
  const filteredModules = metadata.modules.filter(m => String(m.plant_code) === String(activePlant) && String(m.shop_code) === String(activeShop));
  const filteredLines = metadata.lines.filter(l => String(l.plant_code) === String(activePlant) && String(l.shop_code) === String(activeShop) && String(l.module_code) === String(activeModule));
  const filteredMachines = metadata.machines.filter(m => String(m.plant_code) === String(activePlant) && String(m.shop_code) === String(activeShop) && String(m.module_code) === String(activeModule) && String(m.line_code) === String(activeLine));

  const filteredFuncLocs = metadata.funcLocations.filter(fl => {
    if (activePlant && String(fl.Plant_Code || fl.plant_code || '').trim() !== String(activePlant).trim()) return false;
    if (activeLine && String(fl.Line_Code || fl.line_code || '').trim() !== String(activeLine).trim()) return false;
    return true;
  });

  const columns = [
    { 
      title: 'S.No', 
      key: 'sno', 
      width: 60,
      render: (_, __, index) => index + 1 
    },
    { 
      title: 'Entry Date', 
      dataIndex: 'entry_date', 
      key: 'entry_date',
      render: (val, r) => {
        const d = val || r.CreatedDt || r.created_on || r.starttime;
        return d ? dayjs(d).format('YYYY-MM-DD HH:mm') : '-';
      }
    },
    { title: 'Shop Name', dataIndex: 'shop_name', key: 'shop_name', render: (val, r) => val || r.Shop_Name || r.shop_code || '-' },
    { title: 'Module Name', dataIndex: 'module_name', key: 'module_name', render: (val, r) => val || r.Module_Name || r.module_code || '-' },
    { title: 'Line Name', dataIndex: 'line_name', key: 'line_name', render: (val, r) => val || r.Line_Name || r.line_code || '-' },
    { title: 'Machine Name', dataIndex: 'mchn_name', key: 'mchn_name', render: (val, r) => val || r.Machine_Name || r.mchn_code || '-' },
    { title: 'Problem Type', dataIndex: 'type_desc', key: 'type_desc', render: (val, r) => val || r.Type_Desc || r.problem_type || '-' },
    { title: 'Reason Name', dataIndex: 'gap_name', key: 'gap_name', render: (val, r) => val || r.Reason_Name || r.linereason_code || '-' },
    { title: 'Details', dataIndex: 'reason', key: 'reason', render: (val, r) => val || r.Details || r.remarks || '-' },
    { title: 'Start Time', dataIndex: 'starttime', key: 'starttime', render: (val, r) => val ? dayjs(val).format('YYYY-MM-DD HH:mm') : (r.entry_date ? dayjs(r.entry_date).format('YYYY-MM-DD HH:mm') : '-') },
    { title: 'Notification No', dataIndex: 'notification_no', key: 'notification_no', render: (val, r) => val || r.Notification_No || r.notification || '-' },
    { title: 'Functional Location', dataIndex: 'functional_location', key: 'functional_location', render: (val, r) => val || r.Functional_Location || r.funcloc || '-' },
    { title: 'Sap Mchn Code', dataIndex: 'sap_mchn_code', key: 'sap_mchn_code', render: (val, r) => val || r.SAP_Mchn_Code || r.sap_mchn || '-' },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          {record.status === 'O' && (
            <Button 
              type="primary" 
              icon={<CheckCircleOutlined />} 
              onClick={() => showCloseModal(record)}
              className={styles.stopBtn}
            >
              Stop
            </Button>
          )}
        </Space>
      ),
    },
    { title: 'Emp No', dataIndex: 'emp_no', key: 'emp_no', render: (val, r) => val || r.Emp_No || r.emp_no || r.Created_By || r.created_by || r.emp_id || '-' },
    { title: 'Emp Name', dataIndex: 'emp_name', key: 'emp_name', render: (val, r) => val || r.Emp_Name || r.created_by_name || '-' },
    { title: 'Sap Remark', dataIndex: 'sap_remark', key: 'sap_remark', render: (val, r) => val || r.SAP_Remark || r.sap_remarks || '-' },
    { 
      title: 'Closed Status', 
      dataIndex: 'status', 
      key: 'status', 
      render: (val) => (val === 'O' ? <span className={styles.openStatus}>Open</span> : <span className={styles.closedStatus}>Closed</span>) 
    },
  ];

  return (
    <div className={styles.container}>
      <div className={styles.headerSection}>
        <h2 className={styles.pageTitle}>
          <span className={styles.titleIconWrapper}>
            <FcExpired className={styles.titleIcon} />
          </span>
          Line Stoppage Transaction logging
        </h2>
      </div>

      {/* 3-BOX DOWNTIME INCIDENT LOGGING FORM */}
      <Form layout="vertical" onFinish={openForm.handleSubmit(handleOpenSave)} className={styles.formWrapper}>
        <Row gutter={[20, 20]}>
          {/* BOX 1: Plant, Stoppage Type, Shop, Module */}
          <Col xs={24} lg={8}>
            <Card 
              title={<span className={styles.cardTitle}>1. Location & Classification</span>} 
              className={styles.formCard}
              styles={{ body: { padding: '20px' } }}
            >
              {/* Plant */}
              <Form.Item
                label={<span className={styles.fieldLabel}>Plant</span>}
                validateStatus={openForm.formState.errors.plant_code ? 'error' : ''}
                help={openForm.formState.errors.plant_code?.message}
                required
              >
                <Select
                  placeholder="Select Plant"
                  value={openForm.watch('plant_code') || undefined}
                  onChange={(value) => {
                    openForm.setValue('plant_code', value);
                    openForm.setValue('shop_code', '');
                    openForm.setValue('module_code', '');
                    openForm.setValue('line_code', '');
                    openForm.setValue('machine_code', '');
                    openForm.trigger('plant_code');
                  }}
                  options={metadata.plants.map(p => ({ label: `${p.plant_name} (${p.plant_code})`, value: String(p.plant_code) }))}
                  disabled={!isSuperAdmin && !!user?.plantCode}
                />
              </Form.Item>

              {/* Stoppage Type */}
              <Form.Item
                label={<span className={styles.fieldLabel}>Stoppage Type</span>}
                validateStatus={openForm.formState.errors.servicetype ? 'error' : ''}
                help={openForm.formState.errors.servicetype?.message}
                required
              >
                <Select
                  placeholder="Select Type"
                  value={openForm.watch('servicetype')}
                  onChange={(value) => {
                    openForm.setValue('servicetype', value);
                    openForm.trigger('servicetype');
                  }}
                  options={[
                    { label: 'Breakdown', value: 'Breakdown' },
                    { label: 'Service', value: 'Service' }
                  ]}
                />
              </Form.Item>

              {/* Shop */}
              <Form.Item
                label={<span className={styles.fieldLabel}>Shop</span>}
                validateStatus={openForm.formState.errors.shop_code ? 'error' : ''}
                help={openForm.formState.errors.shop_code?.message}
                required
              >
                <Select
                  placeholder="Select Shop"
                  value={openForm.watch('shop_code') || undefined}
                  onChange={(value) => {
                    openForm.setValue('shop_code', value);
                    openForm.setValue('module_code', '');
                    openForm.setValue('line_code', '');
                    openForm.setValue('machine_code', '');
                    openForm.trigger('shop_code');
                  }}
                  options={filteredShops.map(s => ({ label: s.shop_name, value: String(s.shop_code) }))}
                  disabled={!activePlant}
                />
              </Form.Item>

              {/* Module */}
              <Form.Item
                label={<span className={styles.fieldLabel}>Module</span>}
                validateStatus={openForm.formState.errors.module_code ? 'error' : ''}
                help={openForm.formState.errors.module_code?.message}
                required
              >
                <Select
                  placeholder="Select Module"
                  value={openForm.watch('module_code') || undefined}
                  onChange={(value) => {
                    openForm.setValue('module_code', value);
                    openForm.setValue('line_code', '');
                    openForm.setValue('machine_code', '');
                    openForm.trigger('module_code');
                  }}
                  options={filteredModules.map(m => ({ label: m.module_name, value: String(m.module_code) }))}
                  disabled={!activeShop}
                />
              </Form.Item>

              {/* Emp No & Emp Name */}
              <Row gutter={12}>
                <Col span={12}>
                  <Form.Item label={<span className={styles.fieldLabel}>Emp No</span>} className={styles.noMarginBottom}>
                    <Input
                      placeholder="Emp No"
                      value={openForm.watch('emp_no') || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        openForm.setValue('emp_no', val);
                        const emp = (metadata.employees || []).find(emp => String(emp.emp_no || emp.Emp_No || emp.emp_id || emp.Emp_Id || '').trim().toLowerCase() === String(val).trim().toLowerCase());
                        if (emp) {
                          openForm.setValue('emp_name', emp.emp_name || emp.emp_firstname || '');
                        }
                      }}
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label={<span className={styles.fieldLabel}>Emp Name</span>} className={styles.noMarginBottom}>
                    <Input
                      placeholder="Emp Name"
                      value={openForm.watch('emp_name') || ''}
                      onChange={(e) => openForm.setValue('emp_name', e.target.value)}
                    />
                  </Form.Item>
                </Col>
              </Row>
            </Card>
          </Col>

          {/* BOX 2: Production Line, Machine Asset, Problem Type */}
          <Col xs={24} lg={8}>
            <Card 
              title={<span className={styles.cardTitle}>2. Line & Asset Details</span>} 
              className={styles.formCard}
              styles={{ body: { padding: '20px' } }}
            >
              {/* Production Line & Functional Location */}
              <Row gutter={12}>
                <Col span={12}>
                  <Form.Item
                    label={<span className={styles.fieldLabel}>Production Line</span>}
                    validateStatus={openForm.formState.errors.line_code ? 'error' : ''}
                    help={openForm.formState.errors.line_code?.message}
                    required
                  >
                    <Select
                      placeholder="Select Line"
                      value={openForm.watch('line_code') || undefined}
                      onChange={(value) => {
                        openForm.setValue('line_code', value);
                        openForm.setValue('machine_code', '');
                        // Auto-fill Functional Location based on selected line
                        const match = (metadata.funcLocations || []).find(fl => String(fl.Line_Code || fl.line_code || '').trim() === String(value).trim());
                        if (match) {
                          openForm.setValue('functional_location', (match.Functional_Location || match.functional_location || '').trim());
                        } else {
                          openForm.setValue('functional_location', '');
                        }
                        openForm.trigger('line_code');
                      }}
                      options={filteredLines.map(l => ({ label: l.line_name, value: String(l.line_code) }))}
                      disabled={!activeModule}
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label={<span className={styles.fieldLabel}>Functional Location</span>}>
                    <Select
                      placeholder="Select Func Loc"
                      value={openForm.watch('functional_location') || undefined}
                      onChange={(value) => openForm.setValue('functional_location', value)}
                      options={filteredFuncLocs.map(fl => ({
                        label: (fl.Functional_Location || fl.functional_location || '').trim(),
                        value: (fl.Functional_Location || fl.functional_location || '').trim()
                      }))}
                      allowClear
                      showSearch
                    />
                  </Form.Item>
                </Col>
              </Row>

              {/* Machine Asset */}
              <Form.Item
                label={<span className={styles.fieldLabel}>Machine Asset</span>}
                validateStatus={openForm.formState.errors.machine_code ? 'error' : ''}
                help={openForm.formState.errors.machine_code?.message}
                required
              >
                <Select
                  placeholder="Select Machine"
                  value={openForm.watch('machine_code') || undefined}
                  onChange={(value) => {
                    openForm.setValue('machine_code', value);
                    openForm.trigger('machine_code');
                  }}
                  options={filteredMachines.map(m => ({ label: m.mchn_name, value: String(m.mchn_code) }))}
                  disabled={!activeLine}
                  showSearch
                  optionFilterProp="label"
                />
              </Form.Item>

              {/* SAP Machine Code */}
              <Form.Item
                label={<span className={styles.subFieldLabel}>SAP Machine Code</span>}
              >
                <Input
                  value={selectedSapMachineCode || '-'}
                  readOnly
                  placeholder="SAP Machine Code"
                  className={styles.readOnlyInput}
                />
              </Form.Item>

              {/* Problem Type */}
              <Form.Item
                label={<span className={styles.fieldLabel}>Problem Type</span>}
                validateStatus={openForm.formState.errors.type_code ? 'error' : ''}
                help={openForm.formState.errors.type_code?.message}
                required
                className={styles.noMarginBottom}
              >
                <Select
                  placeholder="Select Problem Type"
                  value={openForm.watch('type_code') || undefined}
                  onChange={(value) => {
                    openForm.setValue('type_code', value);
                    openForm.setValue('linereason_code', '');
                    openForm.trigger('type_code');
                  }}
                  options={metadata.types.filter(t => String(t.plant_code) === String(activePlant) && (t.del_status === 'N' || t.Del_Status === 'N')).map(t => ({ label: t.type_desc, value: String(t.id) }))}
                  disabled={!activePlant}
                />
              </Form.Item>
            </Card>
          </Col>

          {/* BOX 3: Stoppage Reason, Incident Start Date & Time, Detailed Stoppage Reason Remarks, LOTO Applied */}
          <Col xs={24} lg={8}>
            <Card 
              title={<span className={styles.cardTitle}>3. Reason & Action</span>} 
              className={styles.formCard}
              styles={{ body: { padding: '20px' } }}
            >
              {/* Stoppage Reason */}
              <Form.Item
                label={<span className={styles.fieldLabel}>Stoppage Reason</span>}
                validateStatus={openForm.formState.errors.linereason_code ? 'error' : ''}
                help={openForm.formState.errors.linereason_code?.message}
                required
              >
                <Select
                  placeholder="Select Gap Stoppage Reason"
                  value={openForm.watch('linereason_code') || undefined}
                  onChange={(value) => {
                    openForm.setValue('linereason_code', value);
                    openForm.trigger('linereason_code');
                  }}
                  options={filteredReasons.map(r => ({ label: r.gap_name, value: String(r.id || r.Id) }))}
                  disabled={!activePlant || !activeTypeCode}
                />
              </Form.Item>

              {/* Incident Start Date & Time */}
              <Form.Item
                label={<span className={styles.fieldLabel}>Incident Start Date & Time</span>}
                required
              >
                <DatePicker 
                  showTime 
                  className={styles.fullWidth}
                  value={openForm.watch('entry_date')}
                  onChange={(date) => {
                    openForm.setValue('entry_date', date);
                  }}
                />
              </Form.Item>

              {/* Detailed Stoppage Reason Remarks */}
              <Form.Item
                label={<span className={styles.fieldLabel}>Detailed Stoppage Reason Remarks</span>}
                validateStatus={openForm.formState.errors.reason ? 'error' : ''}
                help={openForm.formState.errors.reason?.message}
                required
              >
                <Input
                  placeholder="Provide comments on breakdown parameter..."
                  value={openForm.watch('reason') || ''}
                  onChange={(e) => {
                    openForm.setValue('reason', e.target.value);
                    openForm.trigger('reason');
                  }}
                />
              </Form.Item>

              {/* LOTO Applied & Log Downtime Button */}
              <div className={styles.lotoRow}>
                <div className={styles.lotoToggleGroup}>
                  <span className={styles.lotoLabel}>LOTO Applied</span>
                  <Switch 
                    checked={openForm.watch('loto') || false}
                    onChange={(checked) => openForm.setValue('loto', checked)} 
                  />
                </div>
                <Space size="small">
                  <Button 
                    type="default" 
                    size="large" 
                    onClick={handleResetForm} 
                    className={styles.resetBtn}
                  >
                    Reset
                  </Button>
                  <Button type="primary" htmlType="submit" size="large" className={styles.submitBtn}>
                    Log Downtime
                  </Button>
                </Space>
              </div>
            </Card>
          </Col>
        </Row>
      </Form>

      <DataGrid
        rowKey="id"
        columns={columns}
        dataSource={data}
        loading={loading}
        onAdd={null}
      />

      {/* MODAL: RESOLVE DOWNTIME INCIDENT */}
      <Modal
        title={<span className={styles.modalTitle}>Resolve Downtime Incident</span>}
        open={isCloseOpen}
        onCancel={() => setIsCloseOpen(false)}
        footer={null}
        destroyOnHidden
        width={760}
      >
        <Form layout="vertical" onFinish={closeForm.handleSubmit(handleCloseSave)} className={styles.modalForm}>
          {/* Row 1: Closure Date & Time (Current date & time, non-editable) & Phenomena */}
          <Row gutter={[16, 12]}>
            <Col xs={24} sm={12}>
              <Form.Item
                label={<span className={styles.modalFieldLabel}>Closure Date & Time</span>}
                required
              >
                <DatePicker 
                  showTime 
                  className={styles.fullWidth}
                  value={closeForm.watch('close_date')}
                  disabled
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item
                label={<span className={styles.modalFieldLabel}>Phenomena</span>}
              >
                <Select
                  placeholder="Select Phenomena"
                  value={closeForm.watch('phenomena') || undefined}
                  onChange={(value) => closeForm.setValue('phenomena', value)}
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  options={(() => {
                    const resTypeCode = String(resolvingItem?.type_code || '').trim();
                    const resTypeDesc = String(resolvingItem?.type_desc || '').trim().toLowerCase();
                    const resPlant = String(resolvingItem?.plant_code || '').trim();

                    // 1. Get closure reasons matching this problem type (from Mst_Closure)
                    const closureMatches = (metadata.closures || []).filter(c => {
                      if (String(c.Del_Status || c.del_status || 'N').toUpperCase() === 'Y') return false;
                      const cPlant = String(c.Plant_Code || c.plant_code || '').trim();
                      if (resPlant && cPlant && cPlant !== resPlant) return false;

                      const cType = String(c.Type || c.type || c.type_code || '').trim();
                      if (resTypeCode && cType === resTypeCode) return true;
                      
                      // Check if type description matches
                      const matchedType = (metadata.types || []).find(t => String(t.id || t.Id) === cType);
                      if (matchedType && String(matchedType.type_desc || matchedType.Type_Desc || '').trim().toLowerCase() === resTypeDesc) {
                        return true;
                      }
                      return false;
                    }).map(c => (c.Reason || c.reason || '').trim()).filter(Boolean);

                    // 2. Get phenomena matching this problem type (from Phenomena table)
                    const phenMatches = (metadata.phenomena || []).filter(ph => {
                      if (String(ph.Del_status || ph.del_status || 'N').toUpperCase() === 'Y') return false;
                      const phPlant = String(ph.Plant_Code || ph.plant_code || '').trim();
                      if (resPlant && phPlant && phPlant !== resPlant) return false;

                      const phDept = String(ph.Dept || ph.dept || '').trim().toLowerCase();
                      if (resTypeCode && phDept === resTypeCode) return true;
                      if (resTypeDesc && phDept === resTypeDesc) return true;
                      if (phDept === 'maintenance' && (resTypeDesc.includes('machine') || resTypeDesc.includes('maint') || resTypeCode === '2' || resTypeCode === '21')) return true;
                      return false;
                    }).map(ph => (ph.Name || ph.name || '').trim()).filter(Boolean);

                    // 3. Combine unique labels
                    const combined = Array.from(new Set([...closureMatches, ...phenMatches]));

                    // Fallback to plant-level active items if problem type specific match is empty
                    let finalLabels = combined;
                    if (finalLabels.length === 0) {
                      const fallbackClosures = (metadata.closures || [])
                        .filter(c => String(c.Del_Status || c.del_status || 'N').toUpperCase() !== 'Y' && (!resPlant || String(c.Plant_Code || c.plant_code || '').trim() === resPlant))
                        .map(c => (c.Reason || c.reason || '').trim()).filter(Boolean);
                      const fallbackPhens = (metadata.phenomena || [])
                        .filter(ph => String(ph.Del_status || ph.del_status || 'N').toUpperCase() !== 'Y' && (!resPlant || String(ph.Plant_Code || ph.plant_code || '').trim() === resPlant))
                        .map(ph => (ph.Name || ph.name || '').trim()).filter(Boolean);
                      finalLabels = Array.from(new Set([...fallbackClosures, ...fallbackPhens]));
                    }

                    return finalLabels.map(lbl => ({ label: lbl, value: lbl }));
                  })()}
                />
              </Form.Item>
            </Col>
          </Row>

          {/* Row 2: Closed by Emp No & Closed by Emp Name */}
          <Row gutter={[16, 12]}>
            <Col xs={24} sm={12}>
              <Form.Item label={<span className={styles.modalFieldLabel}>Closed by Emp No</span>}>
                <Input 
                  placeholder="Emp No" 
                  value={closeForm.watch('closed_by_emp_no') || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    closeForm.setValue('closed_by_emp_no', val);
                    const emp = (metadata.employees || []).find(emp => String(emp.emp_no || emp.Emp_No || emp.emp_id || emp.Emp_Id || '').trim().toLowerCase() === String(val).trim().toLowerCase());
                    if (emp) {
                      closeForm.setValue('closed_by_emp_name', emp.emp_name || emp.emp_firstname || '');
                    }
                  }}
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item label={<span className={styles.modalFieldLabel}>Closed by Emp Name</span>}>
                <Input 
                  placeholder="Emp Name" 
                  value={closeForm.watch('closed_by_emp_name') || ''}
                  onChange={(e) => closeForm.setValue('closed_by_emp_name', e.target.value)}
                />
              </Form.Item>
            </Col>
          </Row>

          {/* Row 3: Reason typing box */}
          <Row gutter={[16, 12]}>
            <Col xs={24}>
              <Form.Item
                label={<span className={styles.modalFieldLabel}>Reason / Resolution Details</span>}
                validateStatus={closeForm.formState.errors.closure ? 'error' : ''}
                help={closeForm.formState.errors.closure?.message}
                required
              >
                <Input.TextArea
                  rows={3}
                  placeholder="Type resolution reason / details here..."
                  value={closeForm.watch('closure') || ''}
                  onChange={(e) => {
                    closeForm.setValue('closure', e.target.value);
                    closeForm.trigger('closure');
                  }}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item className={styles.modalActions}>
            <Space size="middle">
              <Button type="text" title="Cancel" icon={<img src={cancelIcon} alt="Cancel" className={styles.btnIconImg} />} onClick={() => setIsCloseOpen(false)} className={styles.iconBtn} />
              <Button type="text" title="Close Ticket (Save)" htmlType="submit" icon={<img src={saveIcon} alt="Save" className={styles.btnIconImg} />} className={styles.iconBtn} />
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
