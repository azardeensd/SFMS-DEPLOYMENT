import React, { useState, useEffect, useContext } from 'react';
import { Form, Select, DatePicker, Input, Button, Space, Card, Row, Col, App } from 'antd';
import { SearchOutlined, DownloadOutlined } from '@ant-design/icons';
import { FcDocument } from 'react-icons/fc';
import { DataGrid } from '../../components/common/DataGrid';
import { AuthContext } from '../../context/AuthContext';
import api from '../../services/api';
import dayjs from 'dayjs';
import * as XLSX from 'xlsx';

export default function RptLineStoppageService() {
  const { message } = App.useApp();
  const { user } = useContext(AuthContext);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);

  const userPlantCode = user?.plantCode || user?.plant_code || '';

  const [shops, setShops] = useState([]);
  const [modules, setModules] = useState([]);
  const [lines, setLines] = useState([]);
  const [machines, setMachines] = useState([]);

  useEffect(() => {
    fetchInitialMasters();
    fetchData({});
  }, []);

  const fetchInitialMasters = async () => {
    try {
      const shopRes = userPlantCode ? await api.get(`/shop?plantCode=${userPlantCode}`) : await api.get('/shop');
      setShops(shopRes.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const onShopChange = async (shopCode) => {
    form.setFieldsValue({ moduleCode: undefined, lineCode: undefined, machineCode: undefined });
    setModules([]); setLines([]); setMachines([]);
    if (!shopCode) return;

    try {
      const modRes = await api.get(`/module?plantCode=${userPlantCode}&shopCode=${shopCode}`);
      setModules(modRes.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const onModuleChange = async (moduleCode) => {
    const shopCode = form.getFieldValue('shopCode');
    form.setFieldsValue({ lineCode: undefined, machineCode: undefined });
    setLines([]); setMachines([]);
    if (!moduleCode) return;

    try {
      const lineRes = await api.get(`/line?plantCode=${userPlantCode}&shopCode=${shopCode}&moduleCode=${moduleCode}`);
      setLines(lineRes.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const onLineChange = async (lineCode) => {
    const shopCode = form.getFieldValue('shopCode');
    const moduleCode = form.getFieldValue('moduleCode');
    form.setFieldsValue({ machineCode: undefined });
    setMachines([]);
    if (!lineCode) return;

    try {
      const mchnRes = await api.get(`/machine?plantCode=${userPlantCode}&shopCode=${shopCode}&moduleCode=${moduleCode}&lineCode=${lineCode}`);
      setMachines(mchnRes.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchData = async (values = {}) => {
    setLoading(true);
    try {
      const params = {
        plantCode: userPlantCode,
        shopCode: values.shopCode || '',
        moduleCode: values.moduleCode || '',
        lineCode: values.lineCode || '',
        machineCode: values.machineCode || '',
        shift: values.shift || '',
        startDate: values.fromDate ? values.fromDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
        endDate: values.toDate ? values.toDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
      };
      const res = await api.get('/reports/service', { params });
      setData(res.data || []);
    } catch (err) {
      console.error(err);
      message.error('Failed to fetch Line Stoppage Report Service.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = () => {
    if (!data || data.length === 0) {
      message.warning('No data available to export.');
      return;
    }
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Service_Report');
    XLSX.writeFile(wb, `Line_Stoppage_Service_${dayjs().format('YYYYMMDD_HHmmss')}.xlsx`);
  };

  const columns = [
    { title: 'SLNo', dataIndex: 'slno', key: 'slno', width: 60 },
    { title: 'Plant Name', dataIndex: 'plant_name', key: 'plant_name' },
    { title: 'Shop Name', dataIndex: 'shop_name', key: 'shop_name' },
    { title: 'Module Name', dataIndex: 'module_name', key: 'module_name' },
    { title: 'Line Name', dataIndex: 'line_name', key: 'line_name' },
    { title: 'Machine Name', dataIndex: 'machine_name', key: 'machine_name' },
    { title: 'Start Date', dataIndex: 'start_date', key: 'start_date' },
    { title: 'Start Time', dataIndex: 'start_time', key: 'start_time' },
    { title: 'End Date', dataIndex: 'end_date', key: 'end_date' },
    { title: 'End Time', dataIndex: 'end_time', key: 'end_time' },
    { title: 'Type Desc', dataIndex: 'type_desc', key: 'type_desc' },
    { title: 'Reason Desc', dataIndex: 'reason_desc', key: 'reason_desc' },
    { title: 'SAP Mchn code', dataIndex: 'sapmchn_code', key: 'sapmchn_code' },
    { title: 'Shift Name', dataIndex: 'shift_name', key: 'shift_name' },
    { title: 'Service type', dataIndex: 'servicetype', key: 'servicetype' },
    { title: 'Reason', dataIndex: 'reason', key: 'reason' },
    { title: 'Breakdown type', dataIndex: 'breakdown_type', key: 'breakdown_type' }
  ];

  return (
    <div style={{ padding: '16px' }}>
      <Card style={{ marginBottom: 16 }}>
        <h3 style={{ margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
          <FcDocument style={{ fontSize: 22 }} />
          Line Stoppage Report Service
        </h3>
        <Form
          form={form}
          layout="vertical"
          onFinish={fetchData}
          initialValues={{
            fromDate: dayjs(),
            toDate: dayjs()
          }}
        >
          <Row gutter={[12, 12]}>
            <Col xs={24} sm={12} md={6} lg={4}>
              <Form.Item label="Shop Name" name="shopCode">
                <Select placeholder="--Select--" onChange={onShopChange} allowClear>
                  {shops.map(s => {
                    const code = s.Shop_code || s.shop_code;
                    const name = s.Shop_Name || s.shop_name;
                    return <Select.Option key={code} value={code}>{name}</Select.Option>;
                  })}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6} lg={4}>
              <Form.Item label="Module Name" name="moduleCode">
                <Select placeholder="Select" onChange={onModuleChange} allowClear>
                  {modules.map(m => {
                    const code = m.Module_Code || m.module_code;
                    const name = m.Module_Name || m.module_name;
                    return <Select.Option key={code} value={code}>{name}</Select.Option>;
                  })}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6} lg={4}>
              <Form.Item label="Line Name" name="lineCode">
                <Select placeholder="Select" onChange={onLineChange} allowClear>
                  {lines.map(l => {
                    const code = l.Line_code || l.line_code;
                    const name = l.Line_Name || l.line_name;
                    return <Select.Option key={code} value={code}>{name}</Select.Option>;
                  })}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6} lg={4}>
              <Form.Item label="Machine Name" name="machineCode">
                <Select placeholder="Select" allowClear>
                  {machines.map(m => {
                    const code = m.Mchn_code || m.mchn_code;
                    const name = m.Mchn_Name || m.mchn_name;
                    return <Select.Option key={code} value={code}>{name}</Select.Option>;
                  })}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6} lg={4}>
              <Form.Item label="Shift" name="shift">
                <Select placeholder="--Select--" allowClear>
                  <Select.Option value="1">Shift A</Select.Option>
                  <Select.Option value="2">Shift B</Select.Option>
                  <Select.Option value="3">Shift C</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6} lg={4}>
              <Form.Item label="From Date" name="fromDate">
                <DatePicker format="YYYY-MM-DD" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6} lg={4}>
              <Form.Item label="To Date" name="toDate">
                <DatePicker format="YYYY-MM-DD" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6} lg={4}>
              <Form.Item label="From Min" name="fromMin">
                <Input placeholder="From Min" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6} lg={4}>
              <Form.Item label="To Min" name="toMin">
                <Input placeholder="To Min" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6} lg={4} style={{ display: 'flex', alignItems: 'flex-end', marginBottom: 24 }}>
              <Space>
                <Button type="primary" style={{ backgroundColor: '#6f42c1' }} icon={<SearchOutlined />} htmlType="submit" loading={loading}>
                  View
                </Button>
                <Button style={{ backgroundColor: '#ff9800', color: '#fff', borderColor: '#ff9800' }} icon={<DownloadOutlined />} onClick={handleExportExcel}>
                  Download
                </Button>
              </Space>
            </Col>
          </Row>
        </Form>
      </Card>

      <DataGrid
        title="Line Stoppage Report Service"
        rowKey="slno"
        columns={columns}
        dataSource={data}
        loading={loading}
        onAdd={null}
      />
    </div>
  );
}
