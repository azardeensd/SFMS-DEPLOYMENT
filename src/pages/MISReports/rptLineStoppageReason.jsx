import React, { useState, useEffect, useContext } from 'react';
import { Form, Select, Button, Space, Card, Row, Col, App } from 'antd';
import { SearchOutlined, DownloadOutlined } from '@ant-design/icons';
import { FcDocument } from 'react-icons/fc';
import { DataGrid } from '../../components/common/DataGrid';
import { AuthContext } from '../../context/AuthContext';
import api from '../../services/api';
import dayjs from 'dayjs';
import * as XLSX from 'xlsx';

export default function RptLineStoppageReason() {
  const { message } = App.useApp();
  const { user } = useContext(AuthContext);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);

  const userPlantCode = user?.plantCode || user?.plant_code || '';

  const [types, setTypes] = useState([]);
  const [groups, setGroups] = useState([]);
  const [reasons, setReasons] = useState([]);

  useEffect(() => {
    fetchInitialMasters();
    fetchData({});
  }, []);

  const fetchInitialMasters = async () => {
    try {
      const [typeRes, groupRes, gapRes] = await Promise.allSettled([
        api.get('/type'),
        api.get('/generic/mst_group'),
        api.get('/gap')
      ]);
      setTypes(typeRes.status === 'fulfilled' ? (typeRes.value.data || []) : []);
      setGroups(groupRes.status === 'fulfilled' ? (groupRes.value.data || []) : []);
      setReasons(gapRes.status === 'fulfilled' ? (gapRes.value.data || []) : []);
    } catch (err) {
      console.error('Error loading initial report masters:', err);
    }
  };

  const fetchData = async (values = {}) => {
    setLoading(true);
    try {
      const params = {
        plantCode: userPlantCode,
        typeCode: values.typeCode || '',
        groupCode: values.groupCode || '',
        reasonCode: values.reasonCode || ''
      };
      const res = await api.get('/reports/reason', { params });
      setData(res.data || []);
    } catch (err) {
      console.error(err);
      message.error('Failed to fetch Line Stoppage Reason report.');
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
    XLSX.utils.book_append_sheet(wb, ws, 'Reason_Report');
    XLSX.writeFile(wb, `Line_Stoppage_Reason_Report_${dayjs().format('YYYYMMDD_HHmmss')}.xlsx`);
  };

  const columns = [
    { title: 'SLNo', dataIndex: 'slno', key: 'slno', width: 80 },
    { title: 'Plant Name', dataIndex: 'plant_name', key: 'plant_name' },
    { title: 'Type Name', dataIndex: 'type_name', key: 'type_name' },
    { title: 'Group Name', dataIndex: 'group_name', key: 'group_name' },
    { title: 'Reason Name', dataIndex: 'reason_name', key: 'reason_name' }
  ];

  return (
    <div style={{ padding: '16px' }}>
      <Card style={{ marginBottom: 16 }}>
        <h3 style={{ margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
          <FcDocument style={{ fontSize: 22 }} />
          Line Stoppage Reason Report
        </h3>
        <Form
          form={form}
          layout="vertical"
          onFinish={fetchData}
        >
          <Row gutter={[12, 12]}>
            <Col xs={24} sm={12} md={6}>
              <Form.Item label="Type Name" name="typeCode">
                <Select placeholder="--Select Type--" allowClear>
                  {types.map(t => {
                    const id = t.Id || t.id;
                    const desc = t.Type_Desc || t.type_desc;
                    return <Select.Option key={id} value={id}>{desc}</Select.Option>;
                  })}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item label="Group Name" name="groupCode">
                <Select placeholder="--Select Group--" allowClear>
                  {groups.map(g => {
                    const id = g.ID || g.Id || g.id;
                    const name = g.Groupname || g.groupname || g.Group_Name;
                    return <Select.Option key={id} value={id}>{name}</Select.Option>;
                  })}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item label="Reason Name" name="reasonCode">
                <Select placeholder="--Select Reason--" allowClear>
                  {reasons.map(r => {
                    const id = r.Id || r.id;
                    const name = r.Gap_Name || r.gap_name;
                    return <Select.Option key={id} value={id}>{name}</Select.Option>;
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

      <DataGrid
        title="Line Stoppage Reason Report"
        rowKey="slno"
        columns={columns}
        dataSource={data}
        loading={loading}
        onAdd={null}
      />
    </div>
  );
}
