import React, { useEffect, useState } from 'react';
import { Select, Input, Checkbox, Button, message, Card, Row, Col } from 'antd';
import { FcCheckmark, FcRefresh, FcApproval } from 'react-icons/fc';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import saveIcon from '../../assets/save-icon.png';
import cancelIcon from '../../assets/cancel-icon.png';
import styles from './employee.module.css';

const { Option } = Select;

export default function EmployeeCreate() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  // Dropdown Data
  const [companies, setCompanies] = useState([]);
  const [allPlants, setAllPlants] = useState([]);
  const [filteredPlants, setFilteredPlants] = useState([]);
  const [allDepts, setAllDepts] = useState([]);
  const [filteredDepts, setFilteredDepts] = useState([]);

  // Form Controls
  const [companyCode, setCompanyCode] = useState('');
  const [selectedPlant, setSelectedPlant] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [empNo, setEmpNo] = useState('');
  const [empName, setEmpName] = useState('');

  const [designation, setDesignation] = useState('');
  const [mailId, setMailId] = useState('');
  const [mobileNo, setMobileNo] = useState('');
  const [password, setPassword] = useState('');

  const [empGroup, setEmpGroup] = useState('Plant Admin'); // Plant Admin or Super Admin
  const [adValidation, setAdValidation] = useState(false); // AD Validation checkbox

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      const [compRes, plantRes, deptRes] = await Promise.all([
        api.get('/company'),
        api.get('/plant'),
        api.get('/dept')
      ]);

      const compData = Array.isArray(compRes.data) ? compRes.data : [];
      const plantData = Array.isArray(plantRes.data) ? plantRes.data : [];
      const deptData = Array.isArray(deptRes.data) ? deptRes.data : [];

      setCompanies(compData);
      setAllPlants(plantData);
      setAllDepts(deptData);

      if (compData.length > 0) {
        const initialCompCode = compData[0].Company_Code;
        setCompanyCode(initialCompCode);
        filterPlantsForCompany(initialCompCode, plantData);
      }
    } catch (err) {
      console.error('Error fetching initial employee creation data:', err);
    }
  };

  const filterPlantsForCompany = (compCode, plantDataList = allPlants) => {
    if (!compCode) {
      setFilteredPlants([]);
      setSelectedPlant('');
      setFilteredDepts([]);
      setSelectedDept('');
      return;
    }
    const targetComp = companies.find(c => String(c.Company_Code) === String(compCode));
    const targetCompId = targetComp ? targetComp.Company_Id : null;

    const matchingPlants = plantDataList.filter(p => {
      if (p.Company_Code && String(p.Company_Code) === String(compCode)) return true;
      if (targetCompId && p.Company_Id && String(p.Company_Id) === String(targetCompId)) return true;
      return false;
    });

    const activeMatching = matchingPlants.length > 0 ? matchingPlants : plantDataList;
    setFilteredPlants(activeMatching);

    if (activeMatching.length > 0) {
      const firstPlant = activeMatching[0].plant_code;
      setSelectedPlant(firstPlant);
      filterDeptsForPlant(firstPlant);
    } else {
      setSelectedPlant('');
      setFilteredDepts([]);
      setSelectedDept('');
    }
  };

  const filterDeptsForPlant = (pCode, deptDataList = allDepts) => {
    if (!pCode) {
      setFilteredDepts([]);
      setSelectedDept('');
      return;
    }
    const matchingDepts = deptDataList.filter(d => !d.plant_code || String(d.plant_code) === String(pCode));
    setFilteredDepts(matchingDepts);
    if (matchingDepts.length > 0) {
      setSelectedDept(String(matchingDepts[0].dept_id));
    } else {
      setSelectedDept('');
    }
  };

  const handleCompanyChange = (val) => {
    setCompanyCode(val);
    filterPlantsForCompany(val);
  };

  const handlePlantChange = (val) => {
    setSelectedPlant(val);
    filterDeptsForPlant(val);
  };

  const handleReset = () => {
    if (companies.length > 0) {
      const initialCompCode = companies[0].Company_Code;
      setCompanyCode(initialCompCode);
      filterPlantsForCompany(initialCompCode);
    }
    setEmpNo('');
    setEmpName('');
    setDesignation('');
    setMailId('');
    setMobileNo('');
    setPassword('');
    setEmpGroup('Plant Admin');
    setAdValidation(false);
  };

  const handleSave = async () => {
    if (!selectedPlant || !empNo || !empName) {
      message.warning('Please complete required fields (Company, Plant, Emp No, Emp Name)');
      return;
    }
    setSaving(true);
    try {
      await api.post('/employee', {
        plantCode: selectedPlant,
        dept: selectedDept,
        empNo,
        empName,
        designation,
        mailId,
        mobileNo,
        password,
        empGroup,
        adValidation,
        isAdmin: empGroup === 'Super Admin'
      });
      message.success('Employee Profile Created Successfully');
      navigate('/GeneralMasters/Employee');
    } catch (err) {
      console.error('Error creating employee:', err);
      message.error(err.response?.data?.message || 'Failed to create employee profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.container}>
      <h2 className={styles.pageTitle}>Employee - Create</h2>
      <Row gutter={[16, 16]}>
        {/* Column 1 */}
        <Col xs={24} lg={8}>
          <Card className={styles.cardBox}>
            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FcCheckmark className={styles.checkIcon} /> Company Code
              </label>
              <Select
                className={styles.selectInput}
                value={companyCode}
                onChange={handleCompanyChange}
                placeholder="--Select Company--"
              >
                {companies.map(c => (
                  <Option key={c.Company_Code} value={c.Company_Code}>
                    {c.Company_Code} - {c.Company_Name}
                  </Option>
                ))}
              </Select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FcCheckmark className={styles.checkIcon} /> Plant
              </label>
              <Select
                className={styles.selectInput}
                value={selectedPlant}
                onChange={handlePlantChange}
                placeholder="--Select Plant--"
              >
                {filteredPlants.map(p => (
                  <Option key={p.plant_code} value={p.plant_code}>
                    {p.plant_name} ({p.plant_code})
                  </Option>
                ))}
              </Select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FcCheckmark className={styles.checkIcon} /> Department
              </label>
              <Select
                className={styles.selectInput}
                value={selectedDept}
                onChange={setSelectedDept}
                placeholder="--Select Department--"
              >
                {filteredDepts.map(d => (
                  <Option key={d.dept_id} value={String(d.dept_id)}>
                    {d.dept_name}
                  </Option>
                ))}
              </Select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FcCheckmark className={styles.checkIcon} /> Emp No
              </label>
              <Input
                className={styles.textInput}
                value={empNo}
                onChange={e => setEmpNo(e.target.value)}
                placeholder="Enter Emp No"
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FcCheckmark className={styles.checkIcon} /> Emp Name
              </label>
              <Input
                className={styles.textInput}
                value={empName}
                onChange={e => setEmpName(e.target.value)}
                placeholder="Enter Emp Name"
              />
            </div>

            <div className={styles.btnRow} style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <Button 
                type="text" 
                title="Save"
                onClick={handleSave} 
                loading={saving} 
                icon={<img src={saveIcon} alt="Save" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />}
                style={{ border: 'none', background: 'transparent', boxShadow: 'none', padding: 0, cursor: 'pointer' }}
              />
              <Button 
                type="text"
                title="Cancel" 
                onClick={handleReset} 
                icon={<img src={cancelIcon} alt="Cancel" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />}
                style={{ border: 'none', background: 'transparent', boxShadow: 'none', padding: 0, cursor: 'pointer' }}
              />
              <Button className={styles.backBtn} onClick={() => navigate('/GeneralMasters/Employee')}>
                Back to List
              </Button>
            </div>
          </Card>
        </Col>

        {/* Column 2 */}
        <Col xs={24} lg={8}>
          <Card className={styles.cardBox}>
            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FcCheckmark className={styles.checkIcon} /> Designation
              </label>
              <Input
                className={styles.textInput}
                value={designation}
                onChange={e => setDesignation(e.target.value)}
                placeholder="Enter Designation"
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FcCheckmark className={styles.checkIcon} /> Mail Id
              </label>
              <Input
                className={styles.textInput}
                value={mailId}
                onChange={e => setMailId(e.target.value)}
                placeholder="Enter Email"
              />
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
                placeholder="Enter Mobile No"
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>
                <FcCheckmark className={styles.checkIcon} /> Password
              </label>
              <Input.Password
                className={styles.textInput}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter Password"
              />
            </div>
          </Card>
        </Col>

        {/* Column 3 */}
        <Col xs={24} lg={8}>
          <Card className={styles.cardBox}>
            <div className={styles.formGroup}>
              <label className={styles.label}>
                Role Master
              </label>
              <Select
                className={styles.selectInput}
                value={empGroup}
                onChange={setEmpGroup}
              >
                <Option value="Super Admin">Super Admin </Option>
                <Option value="Plant Admin">Plant Admin </Option>
                <Option value="User">User </Option>
              </Select>
            </div>

            <div className={styles.privilegesBox}>
              <div className={styles.privTitle}>User Access & AD Verification</div>
              <div className={styles.checkboxGroup}>
                <label className={styles.checkLabel}>
                  AD Validation
                  <Checkbox 
                    checked={adValidation} 
                    onChange={e => setAdValidation(e.target.checked)} 
                    style={{ marginLeft: '12px' }}
                  />
                  <span style={{ fontSize: '12px', color: '#f00d0d', display: 'block', marginTop: '6px' }}>
                    {adValidation ? 'Verifies Emp_No, Active Status & Role' : 'Standard Username & Password Login'}
                  </span>
                </label>
              </div>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
