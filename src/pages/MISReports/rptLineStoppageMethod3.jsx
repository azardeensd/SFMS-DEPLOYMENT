import React, { useState, useEffect, useContext } from 'react';
import { Form, Select, DatePicker, Button, Space, Card, Row, Col, App, Table } from 'antd';
import { SearchOutlined, DownloadOutlined } from '@ant-design/icons';
import { FcDocument } from 'react-icons/fc';
import { AuthContext } from '../../context/AuthContext';
import api from '../../services/api';
import dayjs from 'dayjs';
import * as XLSX from 'xlsx';

export default function RptLineStoppageMethod3() {
  const { message } = App.useApp();
  const { user } = useContext(AuthContext);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [types, setTypes] = useState([]);

  const userPlantCode = user?.plantCode || user?.plant_code || '';

  useEffect(() => {
    fetchInitialMasters();
    fetchData({});
  }, []);

  const fetchInitialMasters = async () => {
    try {
      const typeRes = await api.get('/type');
      setTypes(typeRes.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchData = async (values = {}) => {
    setLoading(true);
    try {
      const params = {
        plantCode: userPlantCode,
        startDate: values.fromDate ? values.fromDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
        endDate: values.toDate ? values.toDate.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
        typeCode: values.typeCode || ''
      };
      const res = await api.get('/reports/method3', { params });
      setData(res.data || []);
    } catch (err) {
      console.error(err);
      message.error('Failed to fetch Line Stoppage Report Method3.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = () => {
    if (!data || data.length === 0) {
      message.warning('No data available to export.');
      return;
    }
    const exportData = data.map(item => ({
      'Plant': item.plant_name,
      'Module': item.module_name,
      'Line': item.line_name,
      'Man Occ': item.man_occ,
      'Man Hours': item.man_hrs,
      'Machine Occ': item.machine_occ,
      'Machine Hours': item.machine_hrs,
      'Method Occ': item.method_occ,
      'Method Hours': item.method_hrs,
      'Material Occ': item.material_occ,
      'Material Hours': item.material_hrs,
      'Quality Occ': item.quality_occ,
      'Quality Hours': item.quality_hrs,
      'Others Occ': item.others_occ,
      'Others Hours': item.others_hrs
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Method3_Report');
    XLSX.writeFile(wb, `Line_Stoppage_Method3_${dayjs().format('YYYYMMDD_HHmmss')}.xlsx`);
  };

  const columns = [
    { title: 'Plant', dataIndex: 'plant_name', key: 'plant_name', width: 140 },
    { title: 'Module', dataIndex: 'module_name', key: 'module_name', width: 140 },
    { title: 'Line', dataIndex: 'line_name', key: 'line_name', width: 140 },
    {
      title: 'Man',
      children: [
        { title: 'occ', dataIndex: 'man_occ', key: 'man_occ', align: 'center' },
        { title: 'Hours', dataIndex: 'man_hrs', key: 'man_hrs', align: 'center' }
      ]
    },
    {
      title: 'Machine',
      children: [
        { title: 'occ', dataIndex: 'machine_occ', key: 'machine_occ', align: 'center' },
        { title: 'Hours', dataIndex: 'machine_hrs', key: 'machine_hrs', align: 'center' }
      ]
    },
    {
      title: 'Method',
      children: [
        { title: 'occ', dataIndex: 'method_occ', key: 'method_occ', align: 'center' },
        { title: 'Hours', dataIndex: 'method_hrs', key: 'method_hrs', align: 'center' }
      ]
    },
    {
      title: 'Material',
      children: [
        { title: 'occ', dataIndex: 'material_occ', key: 'material_occ', align: 'center' },
        { title: 'Hours', dataIndex: 'material_hrs', key: 'material_hrs', align: 'center' }
      ]
    },
    {
      title: 'Quality',
      children: [
        { title: 'occ', dataIndex: 'quality_occ', key: 'quality_occ', align: 'center' },
        { title: 'Hours', dataIndex: 'quality_hrs', key: 'quality_hrs', align: 'center' }
      ]
    },
    {
      title: 'Others',
      children: [
        { title: 'occ', dataIndex: 'others_occ', key: 'others_occ', align: 'center' },
        { title: 'Hours', dataIndex: 'others_hrs', key: 'others_hrs', align: 'center' }
      ]
    }
  ];

  return (
    <div style={{ padding: '16px' }}>
      <Card style={{ marginBottom: 16 }}>
        <h3 style={{ margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
          <FcDocument style={{ fontSize: 22 }} />
          Line Stoppage Report Method3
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
            <Col xs={24} sm={12} md={6}>
              <Form.Item label="From Date" name="fromDate">
                <DatePicker format="YYYY-MM-DD" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item label="To Date" name="toDate">
                <DatePicker format="YYYY-MM-DD" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item label="Type Name" name="typeCode">
                <Select placeholder="--Select--" allowClear>
                  {types.map(t => {
                    const id = t.Id || t.id;
                    const desc = t.Type_Desc || t.type_desc;
                    return <Select.Option key={id} value={id}>{desc}</Select.Option>;
                  })}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6} style={{ display: 'flex', alignItems: 'flex-end', marginBottom: 24 }}>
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

      <Card>
        <Table
          bordered
          columns={columns}
          dataSource={data}
          loading={loading}
          pagination={{ pageSize: 15 }}
          scroll={{ x: 'max-content' }}
        />
      </Card>
    </div>
  );
}
