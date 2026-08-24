import React, { useEffect, useState } from 'react';
import { Select, Input, Checkbox, Button, message, Spin, Card, Row, Col } from 'antd';
import { FcCheckmark, FcApproval, FcCancel, FcRefresh, FcServices } from 'react-icons/fc';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import saveIcon from '../assets/save-icon.png';
import cancelIcon from '../assets/cancel-icon.png';
import styles from './smsSettingsCreate.module.css';

const { Option } = Select;

export default function SmsSettingsCreate() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Master Lists
  const [plants, setPlants] = useState([]);
  const [depts, setDepts] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [shops, setShops] = useState([]);
  const [types, setTypes] = useState([]);
  const [modules, setModules] = useState([]);

  // Form State
  const [selectedPlant, setSelectedPlant] = useState('');
  const [smsType, setSmsType] = useState('Line Stoppage');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedEmp, setSelectedEmp] = useState('');

  const [levelName, setLevelName] = useState('Level1');
  const [mobileNo, setMobileNo] = useState('');
  const [selectedShop, setSelectedShop] = useState('');

  const [selectedTypes, setSelectedTypes] = useState([]);
  const [selectedModules, setSelectedModules] = useState([]);

  useEffect(() => {
    fetchPlants();
  }, []);

  useEffect(() => {
    if (selectedPlant) {
      fetchDepts(selectedPlant);
      fetchShops(selectedPlant);
      fetchTypes(selectedPlant);
    }
  }, [selectedPlant]);

  useEffect(() => {
    if (selectedPlant && selectedDept) {
      fetchEmployees(selectedPlant, selectedDept);
    } else {
      setEmployees([]);
    }
  }, [selectedPlant, selectedDept]);

  useEffect(() => {
    if (selectedPlant && selectedShop) {
      fetchModules(selectedPlant, selectedShop);
    } else {
      setModules([]);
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

  const fetchDepts = async (plantCode) => {
    try {
      const res = await api.get('/dept');
      const filtered = Array.isArray(res.data) 
        ? res.data.filter(d => !d.plant_code || String(d.plant_code) === String(plantCode))
        : [];
      setDepts(filtered);
    } catch (err) {
      console.error('Error fetching departments:', err);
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

  const fetchTypes = async (plantCode) => {
    try {
      const res = await api.get('/type');
      const filtered = Array.isArray(res.data)
        ? res.data.filter(t => (!t.plant_code || String(t.plant_code) === String(plantCode)) && String(t.del_status || 'N').toUpperCase() === 'N')
        : [];
      setTypes(filtered);
    } catch (err) {
      console.error('Error fetching types:', err);
    }
  };

  const fetchEmployees = async (plantCode, deptCode) => {
    try {
      const res = await api.get('/employee');
      if (Array.isArray(res.data)) {
        const filtered = res.data.filter(e => 
          (String(e.plant_code) === String(plantCode)) && 
          (String(e.dept) === String(deptCode) || String(e.dept_id) === String(deptCode)) &&
          String(e.del_status || 'N').toUpperCase() === 'N'
        );
        setEmployees(filtered);
      }
    } catch (err) {
      console.error('Error fetching employees:', err);
    }
  };

  const fetchModules = async (plantCode, shopCode) => {
    try {
      const res = await api.get('/module');
      if (Array.isArray(res.data)) {
        const filtered = res.data.filter(m => 
          (String(m.plant_code) === String(plantCode)) && 
          (String(m.shop_code) === String(shopCode)) &&
          String(m.del_status || 'N').toUpperCase() === 'N'
        );
        setModules(filtered);
      }
    } catch (err) {
      console.error('Error fetching modules:', err);
    }
  };

  const handleEmpSelect = (empId) => {
    setSelectedEmp(empId);
    const emp = employees.find(e => String(e.emp_id) === String(empId) || String(e.emp_no) === String(empId));
    if (emp) {
      const mob = emp.mobile_no || emp.Mobile_No || emp.mobileNo || '';
      setMobileNo(mob);

      const lvl = emp.emp_level || emp.empLevel || emp.Emp_Level || '';
      if (lvl) {
        const trimmed = String(lvl).trim();
        if (/^level\s*1$/i.test(trimmed)) setLevelName('Level1');
        else if (/^level\s*2$/i.test(trimmed)) setLevelName('Level2');
        else if (/^level\s*3$/i.test(trimmed)) setLevelName('Level3');
        else if (/^level\s*4$/i.test(trimmed)) setLevelName('Level4');
        else setLevelName(trimmed);
      }
    }
  };

  const handleTypeToggle = (typeId) => {
    setSelectedTypes(prev => 
      prev.includes(typeId) ? prev.filter(id => id !== typeId) : [...prev, typeId]
    );
  };

  const handleModuleToggle = (modCode) => {
    setSelectedModules(prev => 
      prev.includes(modCode) ? prev.filter(c => c !== modCode) : [...prev, modCode]
    );
  };

  const handleReset = () => {
    setSelectedDept('');
    setSelectedEmp('');
    setMobileNo('');
    setSelectedShop('');
    setSelectedTypes([]);
    setSelectedModules([]);
  };

  const handleSave = async () => {
    if (!selectedPlant || !selectedDept || !selectedEmp || !selectedShop) {
      message.warning('Please complete all required selection fields');
      return;
    }
    setSaving(true);
    try {
      await api.post('/reports/sms-settings/save', {
        plantCode: selectedPlant,
        smsType,
        levelName,
        dept: selectedDept,
        empId: selectedEmp,
        mobileNo,
        shopCode: selectedShop,
        types: selectedTypes,
        modules: selectedModules
      });
      message.success('Data Saved Successfully');
      navigate('/Masters/SMSSettings');
    } catch (err) {
      console.error('Error saving SMS settings:', err);
      message.error('Failed to save SMS settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.headerSection}>
        <div className={styles.titleBox}>
          <div className={styles.titleIcon}>
            <FcServices style={{ fontSize: '26px' }} />
          </div>
          <div>
            <h2 className={styles.pageTitle}>SMS Escalation Settings</h2>
            <div className={styles.pageSubtitle}>Configure escalation levels, employee recipients, active problem types and target modules</div>
          </div>
        </div>
      </div>

      <Row gutter={[20, 20]}>
        {/* Left Column: Plant, SMS Type, Dept, Emp, Level & Mobile */}
        <Col xs={24} lg={8}>
          <Card className={styles.cardBox}>
            <div className={styles.cardTitleHeader}>
              <span className={styles.cardTitle}>Basic Details & Recipient</span>
            </div>

            <div className={styles.formGroup}>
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

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FcCheckmark className={styles.checkIcon} /> Sms Type
              </label>
              <Select
                className={styles.selectInput}
                value={smsType}
                onChange={setSmsType}
              >
                <Option value="Line Stoppage">Line Stoppage</Option>
                <Option value="Kanban">Kanban</Option>
              </Select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FcCheckmark className={styles.checkIcon} /> Dept Name
              </label>
              <Select
                className={styles.selectInput}
                value={selectedDept}
                onChange={setSelectedDept}
                placeholder="--Select--"
              >
                <Option value="">--Select--</Option>
                {depts.map(d => (
                  <Option key={d.dept_id} value={String(d.dept_id)}>
                    {d.dept_name}
                  </Option>
                ))}
              </Select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FcCheckmark className={styles.checkIcon} /> Emp Name
              </label>
              <Select
                className={styles.selectInput}
                value={selectedEmp || undefined}
                onChange={handleEmpSelect}
                placeholder="--Select Employee--"
                showSearch
                optionFilterProp="label"
                options={employees.map(e => ({
                  label: `${e.emp_name} (${e.emp_no || e.emp_id})`,
                  value: String(e.emp_id)
                }))}
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FcCheckmark className={styles.checkIcon} /> Level Name
              </label>
              <Select
                className={styles.selectInput}
                value={levelName}
                onChange={setLevelName}
              >
                <Option value="Level1">Level 1</Option>
                <Option value="Level2">Level 2</Option>
                <Option value="Level3">Level 3</Option>
                <Option value="Level4">Level 4</Option>
              </Select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FcCheckmark className={styles.checkIcon} /> Mobile No
              </label>
              <Input
                className={styles.textInput}
                maxLength={10}
                value={mobileNo}
                onChange={e => setMobileNo(e.target.value)}
                placeholder="Auto-fetched Mobile No"
              />
            </div>

            <div className={styles.btnRow}>
              <Button type="text" title="Save" icon={<img src={saveIcon} alt="Save" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />} onClick={handleSave} loading={saving} style={{ border: 'none', background: 'transparent', boxShadow: 'none', padding: 0, cursor: 'pointer' }} />
              <Button type="text" title="Cancel" icon={<img src={cancelIcon} alt="Cancel" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />} onClick={handleReset} style={{ border: 'none', background: 'transparent', boxShadow: 'none', padding: 0, cursor: 'pointer' }} />
              <Button className={styles.backBtn} onClick={() => navigate('/Masters/SMSSettings')}>
                Back to List
              </Button>
            </div>
          </Card>
        </Col>

        {/* Middle Column: Shop Code & Active Types */}
        <Col xs={24} lg={8}>
          <Card className={styles.cardBox}>
            <div className={styles.cardTitleHeader}>
              <span className={styles.cardTitle}>Shop & Problem Types</span>
              <span className={styles.countBadge}>{selectedTypes.length} Selected</span>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FcCheckmark className={styles.checkIcon} /> Shop Code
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

            <div className={styles.boxTable}>
              <div className={styles.tableHeader}>
                <span>Active Types</span>
                <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 500 }}>Select applicable categories</span>
              </div>
              <div className={styles.tableBody}>
                {types.map(t => {
                  const id = t.id || t.Id;
                  const isChecked = selectedTypes.includes(id);
                  return (
                    <div 
                      key={id} 
                      className={`${styles.tableRow} ${isChecked ? styles.tableRowActive : ''}`}
                      onClick={() => handleTypeToggle(id)}
                    >
                      <Checkbox
                        checked={isChecked}
                        onChange={() => handleTypeToggle(id)}
                      />
                      <span className={styles.rowText}>{t.type_desc || t.Type_Desc}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        </Col>

        {/* Right Column: Active Modules */}
        <Col xs={24} lg={8}>
          <Card className={styles.cardBox}>
            <div className={styles.cardTitleHeader}>
              <span className={styles.cardTitle}>Active Modules</span>
              <span className={styles.countBadge}>{selectedModules.length} Selected</span>
            </div>

            <div className={styles.boxTableScroll}>
              <div className={styles.tableHeader}>
                <span>Select Target Modules</span>
                <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 500 }}>{modules.length} Total</span>
              </div>
              <div className={styles.tableBodyScroll}>
                {modules.map(m => {
                  const code = m.module_code || m.Module_Code;
                  const isChecked = selectedModules.includes(code);
                  return (
                    <div 
                      key={code} 
                      className={`${styles.moduleRow} ${isChecked ? styles.moduleRowActive : ''}`}
                      onClick={() => handleModuleToggle(code)}
                    >
                      <Checkbox
                        checked={isChecked}
                        onChange={() => handleModuleToggle(code)}
                      />
                      <span className={styles.modCode}>{code}</span>
                      <span className={styles.modName}>{m.module_name || m.Module_Name}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
