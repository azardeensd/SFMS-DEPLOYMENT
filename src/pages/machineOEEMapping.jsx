import React, { useEffect, useState } from 'react';
import { Select, Table, InputNumber, Checkbox, Button, message, Spin, Card, Input } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { FcCheckmark, FcApproval, FcCancel } from 'react-icons/fc';
import api from '../services/api';
import { useRolePermissions } from '../hooks/useRolePermissions';
import saveIcon from '../assets/save-icon.png';
import styles from './machineOEEMapping.module.css';

const { Option } = Select;

export default function MachineOEEMapping() {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [plants, setPlants] = useState([]);
  const [shops, setShops] = useState([]);
  const [categories, setCategories] = useState([]);

  const [selectedPlant, setSelectedPlant] = useState('');
  const [selectedShop, setSelectedShop] = useState('');
  const [tableData, setTableData] = useState([]);
  const [searchText, setSearchText] = useState('');

  const { canEdit } = useRolePermissions('machine_oee');

  useEffect(() => {
    fetchPlants();
  }, []);

  useEffect(() => {
    if (selectedPlant) {
      fetchShops(selectedPlant);
      fetchCategories(selectedPlant);
    } else {
      setShops([]);
      setCategories([]);
    }
  }, [selectedPlant]);

  useEffect(() => {
    if (selectedPlant && selectedShop) {
      fetchTableData(selectedPlant, selectedShop);
    } else {
      setTableData([]);
    }
  }, [selectedPlant, selectedShop]);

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

  const fetchShops = async (plantCode) => {
    try {
      const res = await api.get('/shop', { params: { plantCode } });
      setShops(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Error fetching shops:', err);
    }
  };

  const fetchCategories = async (plantCode) => {
    try {
      const res = await api.get('/machine/categories', { params: { plantcode: plantCode } });
      setCategories(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  const fetchTableData = async (plantCode, shopCode) => {
    setLoading(true);
    try {
      const res = await api.get('/machine/oee-mapping', {
        params: { plantcode: plantCode, shopcode: shopCode }
      });
      setTableData(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Error fetching OEE mapping data:', err);
      message.error('Failed to load OEE mapping data');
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
    if (!selectedPlant || !selectedShop) {
      message.warning('Please select Plant and Shop');
      return;
    }
    setSaving(true);
    try {
      await api.post('/machine/oee-mapping/save', {
        masterdata: { plant_code: selectedPlant, shop_code: selectedShop },
        listvals: tableData
      });
      message.success('Data Saved Successfully');
      fetchTableData(selectedPlant, selectedShop);
    } catch (err) {
      console.error('Error saving data:', err);
      message.error('Failed to save data');
    } finally {
      setSaving(false);
    }
  };

  const filteredData = tableData.filter((item) => {
    if (!searchText) return true;
    const term = searchText.toLowerCase();
    return Object.keys(item).some((key) => {
      const val = item[key];
      return val !== null && val !== undefined && String(val).toLowerCase().includes(term);
    });
  });

  const columns = [
    {
      title: 'Sl.No',
      key: 'rowNum',
      width: 70,
      align: 'center',
      render: (_, __, index) => index + 1,
    },
    {
      title: 'Module',
      dataIndex: 'Module_Name',
      key: 'Module_Name',
      width: 150,
    },
    {
      title: 'Line',
      dataIndex: 'Line_Name',
      key: 'Line_Name',
      width: 180,
    },
    {
      title: 'Machine Name',
      dataIndex: 'Mchn_Name',
      key: 'Mchn_Name',
      width: 180,
    },
    {
      title: 'SAP Machine Id',
      dataIndex: 'SAPMchn_Code',
      key: 'SAPMchn_Code',
      width: 150,
    },
    {
      title: 'Group',
      dataIndex: 'Groupname',
      key: 'Groupname',
      width: 140,
    },
    {
      title: 'Category',
      dataIndex: 'Category_Name',
      key: 'Category_Name',
      width: 160,
      render: (text, record, index) => (
        <Select
          style={{ width: '100%' }}
          value={text || undefined}
          placeholder="--Select--"
          onChange={(val) => handleFieldChange(index, 'Category_Name', val)}
          allowClear
        >
          {categories.map(cat => (
            <Option key={cat.Category_ID} value={cat.Category_Name}>
              {cat.Category_Name}
            </Option>
          ))}
        </Select>
      ),
    },
    {
      title: 'Output/Hour',
      dataIndex: 'outputperhr',
      key: 'outputperhr',
      width: 120,
      render: (text, record, index) => (
        <InputNumber
          min={0}
          style={{ width: '100%' }}
          value={text || 0}
          onChange={(val) => handleFieldChange(index, 'outputperhr', val)}
        />
      ),
    },
    {
      title: 'Critical Machine',
      dataIndex: 'criticalmchn',
      key: 'criticalmchn',
      width: 130,
      align: 'center',
      render: (checked, record, index) => (
        <Checkbox
          checked={!!checked}
          onChange={(e) => handleFieldChange(index, 'criticalmchn', e.target.checked)}
        />
      ),
    },
  ];

  return (
    <div className={styles.container}>
      <h2 className={styles.pageTitle}>Machine OEE Mapping - Create</h2>
      <Card className={styles.cardBox}>
        <div className={styles.filterRow} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            <div className={styles.filterGroup}>
              <label className={styles.label}>
                <FcCheckmark className={styles.checkIcon} /> Plant
              </label>
              <Select
                className={styles.selectInput}
                value={selectedPlant}
                onChange={setSelectedPlant}
                placeholder="--Select Plant--"
                disabled={!isSuperAdmin && !!userPlantCode}
              >
                {plants.map(p => (
                  <Option key={p.plant_code} value={p.plant_code}>
                    {p.plant_name}
                  </Option>
                ))}
              </Select>
            </div>

            <div className={styles.filterGroup}>
              <label className={styles.label}>
                <FcCheckmark className={styles.checkIcon} /> Shop
              </label>
              <Select
                className={styles.selectInput}
                value={selectedShop}
                onChange={setSelectedShop}
                placeholder="--Select--"
              >
                <Option value="">--Select--</Option>
                {shops.map(s => (
                  <Option key={s.shop_code} value={String(s.shop_code)}>
                    {s.shop_name}
                  </Option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <Input
              placeholder="Search Machine / Line / Module..."
              prefix={<SearchOutlined style={{ color: '#64748b' }} />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              style={{ width: '280px', borderRadius: '10px', height: '40px' }}
              allowClear
            />
          </div>
        </div>

        <div className={styles.tableWrapper}>
          <Spin spinning={loading}>
            <Table
              dataSource={filteredData}
              columns={columns}
              rowKey="Id"
              pagination={{ pageSize: 20 }}
              bordered
              size="small"
              className={styles.oeeTable}
              scroll={{ y: 450 }}
            />
          </Spin>
        </div>

        {canEdit && (
          <div className={styles.footerRow} style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              type="text"
              title="Save"
              icon={<img src={saveIcon} alt="Save" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />}
              onClick={handleSave}
              loading={saving}
              style={{ border: 'none', background: 'transparent', boxShadow: 'none', padding: 0, cursor: 'pointer' }}
            />
          </div>
        )}
      </Card>
    </div>
  );
}
