import React, { useEffect, useState } from 'react';
import { Select, Table, Input, Button, message, Spin, Card } from 'antd';
import { FcCheckmark } from 'react-icons/fc';
import api from '../services/api';
import saveIcon from '../assets/save-icon.png';
import styles from './smsLevelTimeMapping.module.css';

const { Option } = Select;

export default function SmsLevelTimeMapping() {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [plants, setPlants] = useState([]);
  const [selectedPlant, setSelectedPlant] = useState('');
  const [tableData, setTableData] = useState([]);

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

  useEffect(() => {
    fetchPlants();
  }, []);

  useEffect(() => {
    if (selectedPlant) {
      fetchTableData(selectedPlant);
    } else {
      setTableData([]);
    }
  }, [selectedPlant]);

  const fetchPlants = async () => {
    try {
      const res = await api.get('/plant');
      if (Array.isArray(res.data) && res.data.length > 0) {
        setPlants(res.data);
        if (!isSuperAdmin && userPlantCode) {
          setSelectedPlant(userPlantCode);
        } else {
          const varanavasi = res.data.find(p => p.plant_code === '1150' || p.plant_name.includes('VARANAVASI'));
          const defaultPlant = varanavasi ? varanavasi.plant_code : res.data[0].plant_code;
          setSelectedPlant(defaultPlant);
        }
      }
    } catch (err) {
      console.error('Error fetching plants:', err);
    }
  };

  const fetchTableData = async (plantCode) => {
    setLoading(true);
    try {
      const res = await api.get('/reports/sms-time-mapping', {
        params: { plantcode: plantCode }
      });
      setTableData(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Error fetching SMS time mapping:', err);
      message.error('Failed to load SMS time mapping');
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = (index, field, value) => {
    setTableData(prev => {
      const newData = [...prev];
      newData[index] = { ...newData[index], [field]: value };
      return newData;
    });
  };

  const handleSave = async () => {
    if (!selectedPlant) {
      message.warning('Please select a Plant');
      return;
    }
    setSaving(true);
    try {
      await api.post('/reports/sms-time-mapping/save', {
        masterdata: { plant_code: selectedPlant },
        listvals: tableData
      });
      message.success('Data Saved Successfully');
      fetchTableData(selectedPlant);
    } catch (err) {
      console.error('Error saving data:', err);
      message.error('Failed to save data');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      title: '#',
      key: 'rowNum',
      width: 50,
      render: (_, __, index) => index + 1,
    },
    {
      title: 'Type',
      dataIndex: 'Type',
      key: 'Type',
      width: 180,
    },
    {
      title: 'Level 1(in Mins)',
      dataIndex: 'Level1',
      key: 'Level1',
      width: 160,
      render: (text, record, index) => (
        <Input
          style={{ textAlign: 'right' }}
          value={text ?? '0'}
          onChange={(e) => handleFieldChange(index, 'Level1', e.target.value)}
        />
      ),
    },
    {
      title: 'Level 2(in Mins)',
      dataIndex: 'Level2',
      key: 'Level2',
      width: 160,
      render: (text, record, index) => (
        <Input
          style={{ textAlign: 'right' }}
          value={text ?? '0'}
          onChange={(e) => handleFieldChange(index, 'Level2', e.target.value)}
        />
      ),
    },
    {
      title: 'Level 3(in Mins)',
      dataIndex: 'Level3',
      key: 'Level3',
      width: 160,
      render: (text, record, index) => (
        <Input
          style={{ textAlign: 'right' }}
          value={text ?? '0'}
          onChange={(e) => handleFieldChange(index, 'Level3', e.target.value)}
        />
      ),
    },
    {
      title: 'Level 4(in Mins)',
      dataIndex: 'Level4',
      key: 'Level4',
      width: 160,
      render: (text, record, index) => (
        <Input
          style={{ textAlign: 'right' }}
          value={text ?? '0'}
          onChange={(e) => handleFieldChange(index, 'Level4', e.target.value)}
        />
      ),
    },
  ];

  return (
    <div className={styles.container}>
      <h2 className={styles.pageTitle}>Employee Level SMS Settings - Create</h2>
      <Card className={styles.cardBox}>
        <div className={styles.filterRow}>
          <div className={styles.filterGroup}>
            <label className={styles.label}>
              <FcCheckmark className={styles.checkIcon} /> Plant
            </label>
            <Select
              className={styles.selectInput}
              value={selectedPlant}
              onChange={setSelectedPlant}
              placeholder="--Select Plant--"
            >
              {plants.map(p => (
                <Option key={p.plant_code} value={p.plant_code}>
                  {p.plant_name}
                </Option>
              ))}
            </Select>
          </div>
        </div>

        <div className={styles.tableWrapper}>
          <Spin spinning={loading}>
            <Table
              dataSource={tableData}
              columns={columns}
              rowKey="Id"
              pagination={false}
              bordered
              size="small"
              className={styles.smsTable}
            />
          </Spin>
        </div>

        <div className={styles.footerRow}>
          <Button
            type="text"
            title="Save"
            icon={<img src={saveIcon} alt="Save" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />}
            onClick={handleSave}
            loading={saving}
            style={{ border: 'none', background: 'transparent', boxShadow: 'none', padding: 0, cursor: 'pointer' }}
          />
        </div>
      </Card>
    </div>
  );
}
