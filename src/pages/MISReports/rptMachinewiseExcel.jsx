import React, { useState, useEffect } from 'react';
import { DataGrid } from '../../components/common/DataGrid';
import { DatePicker, Button, Space, App, Row, Col } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { FcAutomotive } from 'react-icons/fc';
import api from '../../services/api';
import dayjs from 'dayjs';
import styles from './rptMachinewiseExcel.module.css';

const { RangePicker } = DatePicker;

export default function RptMachinewiseExcel() {
  const { message } = App.useApp();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dates, setDates] = useState([dayjs().subtract(30, 'day'), dayjs()]);

  const fetchData = async () => {
    if (!dates || dates.length < 2) {
      message.warning('Please select a date range first.');
      return;
    }
    setLoading(true);
    try {
      const response = await api.get('/reports/machinewise', {
        params: {
          startDate: dates[0].startOf('day').toISOString(),
          endDate: dates[1].endOf('day').toISOString()
        }
      });
      setData(response.data);
    } catch (err) {
      console.error(err);
      message.error('Failed to load machine-wise report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const columns = [
    { title: 'Machine Name', dataIndex: 'mchn_name', key: 'mchn_name' },
    { title: 'Stoppage Count', dataIndex: 'stoppage_count', key: 'stoppage_count' },
    { title: 'Total Downtime (Hours)', dataIndex: 'total_hours', key: 'total_hours' },
  ];

  return (
    <div className={styles.container}>
      <div style={{ marginBottom: 24, background: '#fff', padding: 24, borderRadius: 8, border: '1px solid #f0f0f0' }}>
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
            Machine-wise Downtime Excel Exporter
          </h2>
        </div>
        <p style={{ color: '#8c8c8c' }}>Analyze downtime frequency and duration grouped by each machine asset.</p>
        <Row align="middle" gutter={16}>
          <Col>
            <RangePicker
              value={dates}
              onChange={(values) => setDates(values)}
              style={{ width: 350 }}
            />
          </Col>
          <Col>
            <Button
              type="primary"
              icon={<SearchOutlined />}
              onClick={fetchData}
              loading={loading}
            >
              Generate Report
            </Button>
          </Col>
        </Row>
      </div>

      <DataGrid
        rowKey="mchn_name"
        columns={columns}
        dataSource={data}
        loading={loading}
        onAdd={null}
      />
    </div>
  );
}
