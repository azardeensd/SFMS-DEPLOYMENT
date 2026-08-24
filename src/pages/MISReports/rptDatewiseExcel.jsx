import React, { useState, useEffect } from 'react';
import { DataGrid } from '../../components/common/DataGrid';
import { DatePicker, Button, Space, App, Row, Col } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { FcDocument } from 'react-icons/fc';
import api from '../../services/api';
import dayjs from 'dayjs';
import styles from './rptDatewiseExcel.module.css';

const { RangePicker } = DatePicker;

export default function RptDatewiseExcel() {
  const { message } = App.useApp();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dates, setDates] = useState([dayjs().subtract(7, 'day'), dayjs()]);

  const fetchData = async () => {
    if (!dates || dates.length < 2) {
      message.warning('Please select a date range first.');
      return;
    }
    setLoading(true);
    try {
      const response = await api.get('/reports/datewise', {
        params: {
          startDate: dates[0].startOf('day').toISOString(),
          endDate: dates[1].endOf('day').toISOString()
        }
      });
      setData(response.data);
    } catch (err) {
      console.error(err);
      message.error('Failed to load datewise downtime report data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const columns = [
    { title: 'Log ID', dataIndex: 'id', key: 'id' },
    { title: 'Plant', dataIndex: 'plant_name', key: 'plant_name' },
    { title: 'Shop', dataIndex: 'shop_name', key: 'shop_name' },
    { title: 'Line', dataIndex: 'line_name', key: 'line_name' },
    { title: 'Machine', dataIndex: 'mchn_name', key: 'mchn_name' },
    { title: 'Problem Type', dataIndex: 'type_desc', key: 'type_desc' },
    { title: 'Gap Reason', dataIndex: 'gap_name', key: 'gap_name' },
    { title: 'Status', dataIndex: 'status', key: 'status', render: (val) => (val === 'O' ? 'Open' : 'Closed') },
    { title: 'Start Date & Time', dataIndex: 'entry_date', key: 'entry_date', render: (val) => val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-' },
    { title: 'End Date & Time', dataIndex: 'close_date', key: 'close_date', render: (val) => val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-' },
    { title: 'Downtime (Hours)', dataIndex: 'hours', key: 'hours' },
    { title: 'Downtime (Minutes)', dataIndex: 'mins', key: 'mins' },
    { title: 'Resolution Details', dataIndex: 'closure', key: 'closure' }
  ];

  return (
    <div className={styles.container}>
      <div style={{ marginBottom: 24, background: '#fff', padding: 24, borderRadius: 8, border: '1px solid #f0f0f0' }}>
        <div className={styles.headerSection}>
          <h2 className={styles.pageTitle}>
            <span 
              style={{
                backgroundColor: '#f0fdf4',
                border: '1px solid #bbf7d0',
                borderRadius: '10px',
                padding: '8px 10px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: '12px'
              }}
            >
              <FcDocument style={{ fontSize: '24px' }} />
            </span>
            Datewise Excel Report Exporter
          </h2>
        </div>
        <p style={{ color: '#8c8c8c' }}>Select a range to query active shop floor downtime logs and export data sheets.</p>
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
        rowKey="id"
        columns={columns}
        dataSource={data}
        loading={loading}
        onAdd={null}
      />
    </div>
  );
}
