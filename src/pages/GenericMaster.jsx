import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DataGrid } from '../components/common/DataGrid';
import { App, Modal, Form, Input, Button, Space, message as staticMessage, Popconfirm, Select, Switch, TimePicker, Checkbox, Row, Col } from 'antd';
import dayjs from 'dayjs';
import api from '../services/api';
import saveIcon from '../assets/save-icon.png';
import cancelIcon from '../assets/cancel-icon.png';
import * as XLSX from 'xlsx';
import { EditOutlined, DownloadOutlined, UploadOutlined } from '@ant-design/icons';
import { FcSettings, FcApproval } from 'react-icons/fc';
import {
  FcShop,
  FcCalendar,
  FcHighPriority,
  FcBookmark,
  FcMindMap,
  FcGenealogy,
  FcElectricity,
  FcGlobe,
  FcEngineering,
  FcServices,
  FcRules,
} from 'react-icons/fc';
import styles from './genericMaster.module.css';

const ICON_MAP = {
  vendor: <FcShop style={{ fontSize: '24px' }} />,
  shift: <FcCalendar style={{ fontSize: '24px' }} />,
  breakdown: <FcHighPriority style={{ fontSize: '24px' }} />,
  category: <FcBookmark style={{ fontSize: '24px' }} />,
  group: <FcMindMap style={{ fontSize: '24px' }} />,
  subgroup: <FcGenealogy style={{ fontSize: '24px' }} />,
  phenomena_mchn: <FcElectricity style={{ fontSize: '24px' }} />,
  phenomena_others: <FcElectricity style={{ fontSize: '24px' }} />,
  location: <FcGlobe style={{ fontSize: '24px' }} />,
  tool: <FcEngineering style={{ fontSize: '24px' }} />,
  automail: <FcServices style={{ fontSize: '24px' }} />,
};

const CONFIGS = {
  vendor: {
    title: 'Vendor Master',
    table: 'VENDOR',
    pk: 'Vendor_Id',
    addButtonText: 'Add Vendor',
    columns: [
      { title: 'Plant Name', dataIndex: 'Plant_Name', key: 'Plant_Name' },
      { title: 'Vendor Code', dataIndex: 'Vendor', key: 'Vendor' },
      { title: 'Vendor Name', dataIndex: 'Vendor_Name', key: 'Vendor_Name' },
    ],
    fields: [
      { label: 'Plant', name: 'Plant_Code', type: 'plant_select', required: true, disabledOnEdit: true },
      { label: 'Vendor Code', name: 'Vendor', required: true, placeholder: 'e.g. VEND01', disabledOnEdit: true },
      { label: 'Vendor Name', name: 'Vendor_Name', required: true, placeholder: 'e.g. Vendor India' },
    ]
  },
  shift: {
    title: 'Shift Master',
    table: 'Mst_Shift_Hours',
    pk: 'id',
    addButtonText: 'Add Shift',
    columns: [
      { title: 'Plant Name', dataIndex: 'Plant_Name', key: 'Plant_Name' },
      { title: 'Shift Name', dataIndex: 'Shift', key: 'Shift' },
      { title: 'Shift Hours', dataIndex: 'Hours', key: 'Hours' },
      { title: 'Start Time', dataIndex: 'Start_Time', key: 'Start_Time', render: (val) => val || '-' },
      { title: 'End Time', dataIndex: 'End_Time', key: 'End_Time', render: (val) => val || '-' },
    ],
    fields: [
      { label: 'Plant', name: 'Plant_Code', type: 'plant_select', required: true },
      { label: 'Shift Name', name: 'Shift', required: true, placeholder: 'e.g. SHIFT I' },
      { label: 'Shift Hours', name: 'Hours', required: true, placeholder: 'e.g. 8' },
      { label: 'Start Time', name: 'Start_Time', type: 'time_picker', required: false, placeholder: 'Select Start Time' },
      { label: 'End Time', name: 'End_Time', type: 'time_picker', required: false, placeholder: 'Select End Time' },
    ]
  },
  breakdown: {
    title: 'Break Down Master',
    table: 'Mst_BreakDown',
    pk: 'BD_ID',
    addButtonText: 'Add Breakdown',
    columns: [
      { title: 'Plant Code', dataIndex: 'Plant_Code', key: 'Plant_Code' },
      { title: 'Breakdown Name', dataIndex: 'BD_Name', key: 'BD_Name' },
    ],
    fields: [
      { label: 'Plant', name: 'Plant_Code', type: 'plant_select', required: true },
      { label: 'Breakdown Name', name: 'BD_Name', required: true, placeholder: 'e.g. Mechanical Jam' },
    ]
  },
  category: {
    title: 'Category Master',
    table: 'Mst_Category',
    pk: 'Category_ID',
    addButtonText: 'Add Category',
    columns: [
      { title: 'Plant Code', dataIndex: 'Plant_Code', key: 'Plant_Code' },
      { title: 'Category Name', dataIndex: 'Category_Name', key: 'Category_Name' },
    ],
    fields: [
      { label: 'Plant', name: 'Plant_Code', type: 'plant_select', required: true },
      { label: 'Category ID', name: 'Category_ID', required: true, placeholder: 'e.g. CAT01', disabledOnEdit: true },
      { label: 'Category Name', name: 'Category_Name', required: true, placeholder: 'e.g. Safety Category' },
    ]
  },
  group: {
    title: 'Group Master',
    table: 'mst_group',
    pk: 'ID',
    addButtonText: 'Add Group',
    columns: [
      { title: 'Plant Code', dataIndex: 'Plant_Code', key: 'Plant_Code' },
      { title: 'Group Name', dataIndex: 'Groupname', key: 'Groupname' },
    ],
    fields: [
      { label: 'Plant', name: 'Plant_Code', type: 'plant_select', required: true },
      { label: 'Group Name', name: 'Groupname', required: true, placeholder: 'e.g. Electrical Group' },
    ]
  },
  subgroup: {
    title: 'Sub Group Master',
    table: 'mst_SubGroup',
    pk: 'Id',
    addButtonText: 'Add Sub Group',
    columns: [
      { title: 'Plant Code', dataIndex: 'Plant_Code', key: 'Plant_Code' },
      { title: 'Group Name', dataIndex: 'Group_Name', key: 'Group_Name', render: (val, r) => val || r.group_name || r.Group_code || '-' },
      { title: 'Sub group Name', dataIndex: 'Name', key: 'Name' },
    ],
    fields: [
      { label: 'Plant', name: 'Plant_Code', type: 'plant_select', required: true },
      { label: 'Group', name: 'Group_code', type: 'group_select', required: true },
      { label: 'Sub Group Name', name: 'Name', required: true, placeholder: 'e.g. Motor Subgroup' },
    ]
  },
  phenomena_mchn: {
    title: 'Phenomena (Machine)',
    table: 'Phenomena',
    pk: 'Id',
    addButtonText: 'Add Phenomena (Machine)',
    columns: [
      { title: 'Plant Code', dataIndex: 'Plant_Code', key: 'Plant_Code', render: (val, r) => val || r.Plant_Name || r.plant_code || '-' },
      { title: 'Problem Type', dataIndex: 'Problem_Type', key: 'Problem_Type', render: (val, r) => val || 'Machine' },
      { title: 'Reason', dataIndex: 'Name', key: 'Name' },
    ],
    fields: [
      { label: 'Plant', name: 'Plant_Code', type: 'plant_select', required: true },
      { label: 'Phenomena Name', name: 'Name', required: true, placeholder: 'e.g. M/C Reset, Wire Cut, Sensor Disrupt' },
    ]
  },
  phenomena_others: {
    title: 'Phenomena (Man/Method/Material/Quality)',
    table: 'Mst_Closure',
    pk: 'Closure_ID',
    addButtonText: 'Add Closure Reason',
    columns: [
      { title: 'Plant Code', dataIndex: 'Plant_Code', key: 'Plant_Code', render: (val, r) => val || r.Plant_Name || r.plant_code || '-' },
      { title: 'Problem Type', dataIndex: 'Problem_Type', key: 'Problem_Type', render: (val, r) => val || r.Type || r.type || '-' },
      { title: 'Reason', dataIndex: 'Reason', key: 'Reason', render: (val, r) => val || r.Name || r.name || '-' },
    ],
    fields: [
      { label: 'Plant', name: 'Plant_Code', type: 'plant_select', required: true },
      { label: 'Problem Type', name: 'Type', type: 'type_select', required: true },
      { label: 'Reason', name: 'Reason', required: true, placeholder: 'e.g. Absentieesm, Delay due to raw material' },
    ]
  },
  location: {
    title: 'Functional Location - Create',
    table: 'mst_Functional_Location',
    pk: 'Id',
    addButtonText: 'Add Location',
    columns: [
      { title: 'Plant Code', dataIndex: 'Plant_Code', key: 'Plant_Code' },
      { title: 'Shop Name', dataIndex: 'Shop_Name', key: 'Shop_Name', render: (val, r) => val || r.shop_name || r.Shop_Code || '-' },
      { title: 'Module Name', dataIndex: 'Module', key: 'Module', render: (val, r) => val || r.Module_Name || r.module_name || '-' },
      { title: 'Line Name', dataIndex: 'Line', key: 'Line', render: (val, r) => val || r.Line_Name || r.line_name || '-' },
      { title: 'Functional Location', dataIndex: 'Functional_Location', key: 'Functional_Location' },
    ],
    fields: [
      { label: 'Plant', name: 'Plant_Code', type: 'plant_select', required: true },
      { label: 'Shop', name: 'Shop_Code', type: 'shop_select', required: true },
      { label: 'Module', name: 'Module_Code', type: 'module_select', required: true },
      { label: 'Line', name: 'Line_Code', type: 'line_select', required: true },
      { label: 'Functional Location', name: 'Functional_Location', required: true, placeholder: 'e.g. LOC-CH-01' },
    ]
  },
  tool: {
    title: 'Tool Master',
    table: 'Mst_Tool',
    pk: 'Id',
    addButtonText: 'Add Tool',
    columns: [
      { title: 'ID', dataIndex: 'Id', key: 'Id' },
      { title: 'Tool Auto Code', dataIndex: 'Auto_code', key: 'Auto_code' },
      { title: 'Shop Code', dataIndex: 'Shop_code', key: 'Shop_code' },
      { title: 'Plant Code', dataIndex: 'Plant_Code', key: 'Plant_Code' },
    ],
    fields: [
      { label: 'Plant', name: 'Plant_Code', type: 'plant_select', required: true },
      { label: 'ID', name: 'Id', required: true, placeholder: 'e.g. T001', disabledOnEdit: true },
      { label: 'Tool Auto Code', name: 'Auto_code', required: true, placeholder: 'e.g. TOOL-AUTO-101' },
      { label: 'Shop Code', name: 'Shop_code', required: true, placeholder: 'e.g. 1' },
    ]
  },
  machine_oee: {
    title: 'Machine OEE Mapping Master',
    table: 'Mst_MachineOEEMapping',
    pk: 'Id',
    addButtonText: 'Add Machine OEE Mapping',
    columns: [
      { title: 'ID', dataIndex: 'Id', key: 'Id' },
      { title: 'Machine Code', dataIndex: 'Mchn_code', key: 'Mchn_code' },
      { title: 'Plant Code', dataIndex: 'Plant_Code', key: 'Plant_Code' },
    ],
    fields: [
      { label: 'Plant', name: 'Plant_Code', type: 'plant_select', required: true },
      { label: 'ID', name: 'Id', required: true, placeholder: 'e.g. 1', disabledOnEdit: true },
      { label: 'Machine Code', name: 'Mchn_code', required: true, placeholder: 'e.g. MCHN01' },
    ]
  },
  sms_mapping: {
    title: 'Employee Level SMS Settings - Create',
    table: 'Mst_Employee_SMS',
    pk: 'Id',
    addButtonText: 'Add SMS Mapping',
    columns: [
      { title: 'Type', dataIndex: 'Type_Code', key: 'Type_Code' },
      { title: 'Level 1(in Mins)', dataIndex: 'Level1', key: 'Level1' },
      { title: 'Level 2(in Mins)', dataIndex: 'Level2', key: 'Level2' },
      { title: 'Level 3(in Mins)', dataIndex: 'Level3', key: 'Level3' },
      { title: 'Level 4(in Mins)', dataIndex: 'Level4', key: 'Level4' },
    ],
    fields: [
      { label: 'Plant', name: 'Plant_Code', type: 'plant_select', required: true },
      { label: 'Type Code', name: 'Type_Code', required: true, placeholder: 'Machine' },
      { label: 'Level 1 (Mins)', name: 'Level1', required: true, placeholder: '0' },
      { label: 'Level 2 (Mins)', name: 'Level2', required: true, placeholder: '120' },
      { label: 'Level 3 (Mins)', name: 'Level3', required: true, placeholder: '480' },
      { label: 'Level 4 (Mins)', name: 'Level4', required: true, placeholder: '4320' },
    ]
  },
  automail: {
    title: 'Master - Automail Setting',
    table: 'Mst_Empl_AutoMailSetting',
    pk: 'ID',
    addButtonText: 'Add New',
    columns: [
      { title: 'Plant Name', dataIndex: 'Plant_Name', key: 'Plant_Name', render: (val, r) => val || r.plant_name || r.Plant_Code || '-' },
      { title: 'Dept Name', dataIndex: 'Dept_Name', key: 'Dept_Name', render: (val, r) => val || r.Dept || '-' },
      { title: 'Emp Name', dataIndex: 'Emp_Name', key: 'Emp_Name', render: (val, r) => val || r.Emp_Id || '-' },
      { title: 'Level Name', dataIndex: 'Level_Name', key: 'Level_Name' },
      { title: 'Email id', dataIndex: 'EmailID', key: 'EmailID', render: (val, r) => val || r.Email_Id || r.Email || '-' },
      { title: 'Shop Name', dataIndex: 'Shop_Name', key: 'Shop_Name', render: (val, r) => val || r.Shop_Code || '-' },
    ],
    fields: [
      { label: 'Plant', name: 'Plant_Code', type: 'plant_select', required: true },
      { label: 'Dept Name', name: 'Dept', type: 'dept_select', required: true },
      { label: 'Emp ID', name: 'Emp_Id', type: 'emp_select', required: true },
      { label: 'Level Name', name: 'Level_Name', type: 'select', options: ['Level 1', 'Level 2', 'Level 3', 'Level 4'], required: true },
      { label: 'Email id', name: 'EmailID', required: true, placeholder: 'Auto-fetched Email' },
      { label: 'Shop Code', name: 'Shop_Code', type: 'shop_select', required: true },
      { label: 'Problem Types', name: 'Problem_Types', type: 'problem_types_checkbox_group' },
      { label: 'Plant Module', name: 'Plant_Module', type: 'module_checkbox_group' },
    ]
  },
  sms_settings: {
    title: 'List of SMS Settings',
    table: 'Mst_Empl_SMSSetting',
    pk: 'sms_id',
    addButtonText: 'Add New',
    columns: [
      { title: 'Sms Type', dataIndex: 'Sms_Type', key: 'Sms_Type' },
      { title: 'Level Name', dataIndex: 'Level_Name', key: 'Level_Name' },
      { title: 'Emp Name', dataIndex: 'Emp_Name', key: 'Emp_Name' },
      { title: 'Dept Name', dataIndex: 'Dept_Name', key: 'Dept_Name' },
      { title: 'Plant Name', dataIndex: 'Plant_Name', key: 'Plant_Name' },
      { title: 'Shop Name', dataIndex: 'Shop_Name', key: 'Shop_Name' },
      { title: 'Mobile No', dataIndex: 'Mobile_No', key: 'Mobile_No' },
    ],
    fields: [
      { label: 'Plant', name: 'Plant_Code', type: 'plant_select', required: true },
      { label: 'SMS Type', name: 'Sms_Type', required: true, placeholder: 'Line Stoppage' },
      { label: 'Level Name', name: 'Level_Name', required: true, placeholder: 'Level1' },
      { label: 'Emp ID', name: 'Emp_Id', required: true },
      { label: 'Mobile No', name: 'Mobile_No', required: true },
    ]
  },
  phenomena_others: {
    title: 'Phenomena (Man/Method/Material/Quality)',
    table: 'Mst_Closure',
    pk: 'Closure_ID',
    addButtonText: 'Add Reason',
    columns: [
      { title: 'Plant Name', dataIndex: 'Plant_Name', key: 'Plant_Name', render: (val, r) => val || r.plant_name || r.Plant_Code || '-' },
      { title: 'Dept Name', dataIndex: 'Dept_Name', key: 'Dept_Name', render: (val, r) => val || r.dept_name || r.Dept || '-' },
      { title: 'Problem Type', dataIndex: 'Problem_Type', key: 'Problem_Type', render: (val, r) => val || r.Problem_Type || r.Type || '-' },
      { title: 'Reason', dataIndex: 'Reason', key: 'Reason', render: (val, r) => val || r.Reason || r.Name || r.name || '-' },
    ],
    fields: [
      { label: 'Plant', name: 'Plant_Code', type: 'plant_select', required: true },
      { label: 'Department', name: 'Dept', type: 'dept_select', required: true },
      { label: 'Problem Type', name: 'Problem_Type', type: 'select', options: ['Man', 'Machine', 'Material', 'Method', 'Quality'], required: true },
      { label: 'Reason', name: 'Reason', required: true, placeholder: 'e.g. Operator Absent' },
    ]
  },
  linestoppage_mapping: {
    title: 'Line Stoppage Reason Mapping',
    table: 'Mst_TypeReason_Mapping',
    pk: 'Id',
    addButtonText: 'Add Reason Mapping',
    columns: [
      { title: 'Plant Name', dataIndex: 'Plant_Name', key: 'Plant_Name', render: (val, r) => val || r.plant_name || r.Plant_Code || '-' },
      { title: 'Group Name', dataIndex: 'Group_Name', key: 'Group_Name', render: (val, r) => val || r.group_name || r.Group_Code || '-' },
      { title: 'Problem Type', dataIndex: 'Problem_Type', key: 'Problem_Type', render: (val, r) => val || r.type_desc || '-' },
      { title: 'Reason Name', dataIndex: 'Reason_Name', key: 'Reason_Name', render: (val, r) => val || r.gap_name || r.Reason_Code || '-' },
    ],
    fields: [
      { label: 'Plant', name: 'Plant_Code', type: 'plant_select', required: true },
      { label: 'Group', name: 'Group_Code', type: 'group_select', required: true },
      { label: 'Problem Type', name: 'Problem_Type', type: 'select', options: ['Man', 'Machine', 'Material', 'Method', 'Quality'], required: true },
      { label: 'Reason', name: 'Reason', type: 'reason_checkbox_group' },
    ]
  },
  doclist: {
    title: 'Document List',
    table: 'doc_doclist',
    pk: 'DOCID',
    addButtonText: 'Add Document',
    columns: [
      { title: 'Doc ID', dataIndex: 'DOCID', key: 'DOCID', render: (val, r) => val || r.DOCID || r.Id || '-' },
      { title: 'Doc Description', dataIndex: 'DOCDESC', key: 'DOCDESC', render: (val, r) => val || r.DOCDESC || r.Doc_Title || '-' },
      { title: 'Doc Filename', dataIndex: 'DOCFILENAME', key: 'DOCFILENAME', render: (val, r) => val || r.DOCFILENAME || r.Doc_Path || '-' },
      { title: 'Revision Date', dataIndex: 'REV_DATE', key: 'REV_DATE', render: (val) => val ? String(val).slice(0, 10) : '-' },
    ],
    fields: [
      { label: 'Doc ID', name: 'DOCID', required: true, placeholder: 'e.g. DOC001', disabledOnEdit: true },
      { label: 'Doc Description', name: 'DOCDESC', required: true, placeholder: 'e.g. Operating SOP' },
      { label: 'Doc Filename / Link', name: 'DOCFILENAME', required: true, placeholder: 'e.g. sop_manual.pdf' },
    ]
  },
  rpt_breakdown: {
    title: 'Line Stoppage-Breakdown Report',
    table: 'Trn_LineStoppage',
    pk: 'Id',
    addButtonText: 'View Report Entry',
    columns: [
      { title: 'ID', dataIndex: 'Id', key: 'Id' },
      { title: 'Plant Code', dataIndex: 'Plant_Code', key: 'Plant_Code' },
      { title: 'Entry Date', dataIndex: 'Entry_Date', key: 'Entry_Date' },
      { title: 'Close Date', dataIndex: 'Close_Date', key: 'Close_Date' },
      { title: 'Status', dataIndex: 'Status', key: 'Status' },
    ],
    fields: [
      { label: 'ID', name: 'Id', required: true, disabledOnEdit: true },
    ]
  },
  rpt_pending: {
    title: 'Line Stoppage Breakdown Pending Report',
    table: 'Trn_LineStoppage',
    pk: 'Id',
    addButtonText: 'View Pending Entry',
    columns: [
      { title: 'ID', dataIndex: 'Id', key: 'Id' },
      { title: 'Plant Code', dataIndex: 'Plant_Code', key: 'Plant_Code' },
      { title: 'Entry Date', dataIndex: 'Entry_Date', key: 'Entry_Date' },
      { title: 'Status', dataIndex: 'Status', key: 'Status' },
    ],
    fields: [
      { label: 'ID', name: 'Id', required: true, disabledOnEdit: true },
    ]
  },
  rpt_mapping: {
    title: 'Line Stoppage Reason Mapping Report',
    table: 'Mst_LineStoppageReasonMapping',
    pk: 'Id',
    addButtonText: 'View Mapping',
    columns: [
      { title: 'ID', dataIndex: 'Id', key: 'Id' },
      { title: 'Line Code', dataIndex: 'Line_Code', key: 'Line_Code' },
      { title: 'Reason Code', dataIndex: 'Reason_Code', key: 'Reason_Code' },
    ],
    fields: [
      { label: 'ID', name: 'Id', required: true, disabledOnEdit: true },
    ]
  },
  rpt_service: {
    title: 'Line Stoppage-Service Report',
    table: 'Trn_LineStoppage',
    pk: 'Id',
    addButtonText: 'View Service Entry',
    columns: [
      { title: 'ID', dataIndex: 'Id', key: 'Id' },
      { title: 'Plant Code', dataIndex: 'Plant_Code', key: 'Plant_Code' },
      { title: 'Entry Date', dataIndex: 'Entry_Date', key: 'Entry_Date' },
      { title: 'Status', dataIndex: 'Status', key: 'Status' },
    ],
    fields: [
      { label: 'ID', name: 'Id', required: true, disabledOnEdit: true },
    ]
  },
  rpt_method2: {
    title: 'Method-2 Report',
    table: 'Trn_LineStoppage',
    pk: 'Id',
    addButtonText: 'View Method-2 Entry',
    columns: [
      { title: 'ID', dataIndex: 'Id', key: 'Id' },
      { title: 'Plant Code', dataIndex: 'Plant_Code', key: 'Plant_Code' },
      { title: 'Entry Date', dataIndex: 'Entry_Date', key: 'Entry_Date' },
    ],
    fields: [
      { label: 'ID', name: 'Id', required: true, disabledOnEdit: true },
    ]
  },
  rpt_method3: {
    title: 'Method-3 Report',
    table: 'Trn_LineStoppage',
    pk: 'Id',
    addButtonText: 'View Method-3 Entry',
    columns: [
      { title: 'ID', dataIndex: 'Id', key: 'Id' },
      { title: 'Plant Code', dataIndex: 'Plant_Code', key: 'Plant_Code' },
      { title: 'Entry Date', dataIndex: 'Entry_Date', key: 'Entry_Date' },
    ],
    fields: [
      { label: 'ID', name: 'Id', required: true, disabledOnEdit: true },
    ]
  }
};

export default function GenericMaster({ type }) {
  const cfg = CONFIGS[type];
  if (!cfg) {
    return <div>Invalid Master Type: {type}</div>;
  }

  const [data, setData] = useState([]);
  const [plants, setPlants] = useState([]);
  const [depts, setDepts] = useState([]);
  const [shops, setShops] = useState([]);
  const [modules, setModules] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [groups, setGroups] = useState([]);
  const [reasons, setReasons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form] = Form.useForm();

  const { message } = App.useApp();

  const selectedShopCode = Form.useWatch('Shop_Code', form);
  const selectedPlantCode = Form.useWatch('Plant_Code', form);
  const selectedProblemType = Form.useWatch('Problem_Type', form);
  const selectedDeptCode = Form.useWatch('Dept', form);
  const selectedEmpId = Form.useWatch('Emp_Id', form);

  useEffect(() => {
    if (type === 'automail' && selectedEmpId && employees.length > 0) {
      const empObj = employees.find(e => 
        String(e.emp_id || e.emp_no || '').trim() === String(selectedEmpId).trim() ||
        String(e.emp_no || '').trim() === String(selectedEmpId).trim()
      );
      if (empObj) {
        const emailVal = empObj.mail_id || empObj.email_id || empObj.email || empObj.mailId || '';
        let levelVal = empObj.level_name || empObj.level || '';
        if (!levelVal) {
          const group = (empObj.emp_group || empObj.role || '').toLowerCase();
          if (group.includes('super')) levelVal = 'Level 1';
          else if (group.includes('plant')) levelVal = 'Level 1';
          else levelVal = 'Level 1';
        }
        form.setFieldsValue({
          EmailID: emailVal,
          Level_Name: levelVal
        });
      }
    }
  }, [selectedEmpId, employees, type, form]);

  useEffect(() => {
    Promise.all([
      api.get('/plant').catch(() => ({ data: [] })),
      api.get('/dept').catch(() => ({ data: [] })),
      api.get('/shop').catch(() => ({ data: [] })),
      api.get('/module').catch(() => ({ data: [] })),
      api.get('/employee').catch(() => ({ data: [] })),
      api.get('/generic/mst_group').catch(() => ({ data: [] })),
      api.get('/gap').catch(() => ({ data: [] }))
    ]).then(([pRes, dRes, sRes, mRes, eRes, gRes, rRes]) => {
      if (Array.isArray(pRes.data)) setPlants(pRes.data);
      if (Array.isArray(dRes.data)) setDepts(dRes.data);
      if (Array.isArray(sRes.data)) setShops(sRes.data);
      if (Array.isArray(mRes.data)) setModules(mRes.data);
      if (Array.isArray(eRes.data)) setEmployees(eRes.data);
      if (Array.isArray(gRes.data)) setGroups(gRes.data);
      if (Array.isArray(rRes.data)) setReasons(rRes.data);
    }).catch(err => console.error('Error fetching master dropdowns:', err));
  }, []);

  const navigate = useNavigate();

  const getStoredUser = () => {
    try {
      const sUser = sessionStorage.getItem('user');
      if (sUser) return JSON.parse(sUser);
      const lUser = localStorage.getItem('user');
      if (lUser) return JSON.parse(lUser);
      const sfmsUser = localStorage.getItem('sfms_user');
      if (sfmsUser) return JSON.parse(sfmsUser);
    } catch (e) {}
    return {};
  };

  const storedUser = getStoredUser();
  const userPlantCode = storedUser?.plantCode || storedUser?.plant_code;
  const userPlantName = storedUser?.plantName || storedUser?.plant_name;
  const userRole = storedUser?.empGroup || storedUser?.role || (storedUser?.isAdmin ? 'Super Admin' : 'Plant Admin');
  const isSuperAdmin = userRole === 'Super Admin' || storedUser?.isAdmin === 1 || userPlantCode === 'all' || userPlantCode === '*';

  const [rolePerms, setRolePerms] = useState(null);

  useEffect(() => {
    async function fetchPerms() {
      try {
        const res = await api.get('/role/permissions', { params: { roleName: userRole } });
        if (res.data && res.data.permissions) {
          setRolePerms(res.data.permissions);
        }
      } catch (err) {}
    }
    if (userRole) fetchPerms();
  }, [userRole]);

  const canCreate = isSuperAdmin || (rolePerms?.[type]?.create === true);
  const canEdit = isSuperAdmin || (rolePerms?.[type]?.edit === true);

  const userPlants = plants.filter(p => !userPlantCode || userPlantCode === 'all' || userPlantCode === '*' || userPlantCode === 'ADMIN' || String(p.plant_code) === String(userPlantCode));

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/generic/${cfg.table}`);
      let rowsData = response.data;
      // Enrich data with Dept Name, Shop Name, Emp Name and Plant Name if missing
      if (Array.isArray(rowsData) && (type === 'phenomena_mchn' || type === 'phenomena_others' || type === 'automail')) {
        rowsData = rowsData.map(r => {
          const dId = r.Dept || r.dept_id || r.Dept_Code || r.Dept_ID;
          const dObj = depts.find(d => String(d.dept_id || d.id) === String(dId));

          const pObj = plants.find(p => String(p.plant_code) === String(r.Plant_Code || r.plant_code));

          const sId = r.Shop_Code || r.shop_code || r.Shop;
          const sObj = shops.find(s => String(s.shop_code || s.id) === String(sId));

          const eId = r.Emp_Id || r.emp_id || r.Emp_ID;
          const eObj = employees.find(e => String(e.emp_id || e.emp_no) === String(eId));

          return {
            ...r,
            Dept_Name: dObj ? dObj.dept_name : (r.Dept_Name || r.dept_name || dId || '-'),
            Plant_Name: pObj ? pObj.plant_name : (r.Plant_Name || r.plant_name || r.Plant_Code || '-'),
            Shop_Name: sObj ? sObj.shop_name : (r.Shop_Name || r.shop_name || sId || '-'),
            Emp_Name: eObj ? eObj.emp_name : (r.Emp_Name || r.emp_name || eId || '-')
          };
        });
      }

      // Strictly filter by plant code for Plant Admin
      if (Array.isArray(rowsData) && !isSuperAdmin && userPlantCode) {
        rowsData = rowsData.filter(r => {
          const rPlant = String(r.Plant_Code || r.plant_code || r.PlantCode || r.Plant_code || r.plant || '').trim();
          return !rPlant || rPlant === String(userPlantCode).trim();
        });
      }

      setData(rowsData);
    } catch (err) {
      console.error(err);
      message.error(`Failed to load ${cfg.title} details.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [type, depts.length, shops.length, employees.length, plants.length]);

  const showAddModal = () => {
    if (type === 'sms_settings') {
      navigate('/Masters/SMSSettings/Create');
      return;
    }
    if (type === 'automail') {
      navigate('/Masters/AutoMailSettings/Create');
      return;
    }
    setEditingItem(null);
    form.resetFields();
    if (userPlantCode && userPlantCode !== 'all' && userPlantCode !== '*' && userPlantCode !== 'ADMIN') {
      form.setFieldsValue({ 
        Plant_Code: userPlantCode,
        plant_code: userPlantCode,
        Plant_code: userPlantCode
      });
    }
    setIsModalOpen(true);
  };

  const showEditModal = (record) => {
    setEditingItem(record);
    const initialValues = { ...record };
    cfg.fields.forEach(f => {
      if (f.type === 'time_picker' && record[f.name]) {
        initialValues[f.name] = dayjs(record[f.name], ['hh:mm A', 'HH:mm:ss', 'HH:mm']);
      }
      if ((f.type === 'problem_types_checkbox_group' || f.type === 'module_checkbox_group' || f.type === 'reason_checkbox_group') && record[f.name]) {
        initialValues[f.name] = Array.isArray(record[f.name]) ? record[f.name] : String(record[f.name]).split(',');
      }
    });
    form.setFieldsValue(initialValues);
    setIsModalOpen(true);
  };

  const handleSave = async (values) => {
    try {
      const payload = { ...values };
      cfg.fields.forEach(f => {
        if (f.type === 'time_picker' && payload[f.name]) {
          payload[f.name] = dayjs(payload[f.name]).format('hh:mm A');
        }
        if (Array.isArray(payload[f.name])) {
          payload[f.name] = payload[f.name].join(',');
        }
      });

      if (editingItem) {
        await api.put(`/generic/${cfg.table}/${editingItem[cfg.pk]}`, payload);
        message.success(`${cfg.title} record updated.`);
      } else {
        await api.post(`/generic/${cfg.table}`, payload);
        message.success(`${cfg.title} record created.`);
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      console.error(err);
      message.error(err.response?.data?.message || 'Error saving details.');
    }
  };

  const handleToggleStatus = async (record, checked) => {
    const isVendor = cfg.table.toLowerCase() === 'vendor';
    const delCol = isVendor ? 'Is_Active' : (record.del_status !== undefined ? 'del_status' : 'Del_Status');
    const pkVal = record[cfg.pk] || record[cfg.pk.toLowerCase()] || record[cfg.pk.toUpperCase()] || record.id || record.Id || record.Closure_ID || record.BD_ID || record.Category_ID || record.ID || record.Vendor_Id;

    if (!pkVal) {
      message.error(`Missing primary key (${cfg.pk})`);
      return;
    }

    const statusVal = isVendor 
      ? (checked ? 'Y' : 'N') 
      : (checked ? 'N' : 'Y');

    // Optimistically update local table state for instant UI switch reflection
    setData(prev => prev.map(r => {
      const curPk = r[cfg.pk] || r[cfg.pk.toLowerCase()] || r[cfg.pk.toUpperCase()] || r.id || r.Id || r.Closure_ID || r.BD_ID || r.Category_ID || r.ID || r.Vendor_Id;
      return String(curPk) === String(pkVal) ? { ...r, [delCol]: statusVal, del_status: statusVal, Del_Status: statusVal } : r;
    }));

    try {
      await api.put(`/generic/${cfg.table}/${pkVal}`, { [delCol]: statusVal });
      message.success(`${cfg.title} status updated.`);
    } catch (err) {
      console.error(err);
      message.error(err.response?.data?.message || 'Failed to update status.');
      fetchData();
    }
  };

  const columns = [
    ...cfg.columns,
    {
      title: 'Status',
      key: 'status',
      render: (_, record) => {
        const isVendor = cfg.table.toLowerCase() === 'vendor';
        const delVal = record.Del_Status ?? record.del_status ?? record.Is_Active ?? record.Is_active;
        const isActive = isVendor 
          ? (String(delVal).toUpperCase() === 'Y' || delVal === true)
          : (String(delVal).toUpperCase() === 'N' || delVal === false || delVal === null || delVal === undefined);

        return (
          <Switch
            checked={isActive}
            disabled={!canEdit}
            onChange={(checked) => handleToggleStatus(record, checked)}
            checkedChildren="Active"
            unCheckedChildren="Inactive"
            style={{
              backgroundColor: isActive ? '#16a34a' : '#ef4444'
            }}
          />
        );
      }
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button 
            type="text" 
            icon={<EditOutlined style={{ fontSize: '18px', color: '#2563eb' }} />} 
            onClick={() => showEditModal(record)} 
            title="Edit"
            style={{
              backgroundColor: '#eff6ff',
              borderRadius: '8px',
              border: '1px solid #dbeafe',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          />
        </Space>
      ),
    },
  ];

  const currentPlantCode = selectedPlantCode || (userPlantCode && userPlantCode !== 'all' && userPlantCode !== '*' && userPlantCode !== 'ADMIN' ? userPlantCode : '');

  const filteredDepts = depts.filter(d => {
    if (!currentPlantCode) return true;
    const dPlant = String(d.plant_code || d.Plant_Code || d.Plant_code || '').trim();
    return !dPlant || dPlant === String(currentPlantCode).trim();
  });

  const uniqueDepts = [];
  const seenDeptKeys = new Set();
  filteredDepts.forEach(d => {
    const key = `${d.dept_id || d.id || d.dept_code || d.dept_name}`;
    if (!seenDeptKeys.has(key)) {
      seenDeptKeys.add(key);
      uniqueDepts.push(d);
    }
  });

  const filteredShops = shops.filter(s => {
    if (!currentPlantCode) return true;
    const sPlant = String(s.plant_code || s.Plant_Code || s.Plant_code || '').trim();
    return !sPlant || sPlant === String(currentPlantCode).trim();
  });

  const filteredModules = modules.filter(m => {
    const mPlant = String(m.plant_code || m.Plant_Code || m.Plant_code || '').trim();
    if (currentPlantCode && mPlant && mPlant !== String(currentPlantCode).trim()) return false;
    if (selectedShopCode && String(m.shop_code || m.Shop_code) !== String(selectedShopCode)) return false;
    return true;
  });

  const filteredEmployees = employees.filter(e => {
    if (currentPlantCode && (e.plant_code || e.plantCode || e.Plant_Code) && String(e.plant_code || e.plantCode || e.Plant_Code).trim() !== String(currentPlantCode).trim()) {
      return false;
    }
    if (selectedDeptCode && (e.dept_id || e.dept || e.Dept) && String(e.dept_id || e.dept || e.Dept).trim() !== String(selectedDeptCode).trim()) {
      return false;
    }
    return true;
  });

  const filteredReasons = reasons.filter(r => {
    if (!currentPlantCode || !selectedProblemType) return false;
    const rPlant = String(r.plant_code || r.Plant_Code || '').trim();
    const sPlant = String(currentPlantCode || '').trim();
    if (!rPlant || rPlant !== sPlant) return false;
    const typesStr = Array.isArray(r.problem_types) ? r.problem_types.join(',') : String(r.problem_types || r.problem_type || r.type_desc || r.Type_Desc || '');
    if (!typesStr) return true;
    return typesStr.toLowerCase().includes(String(selectedProblemType).toLowerCase());
  });

  const handleDownloadVendorTemplate = () => {
    const templateData = [
      { Plant: '1150', 'Vendor Code': 'VEND001', 'Vendor Name': 'Sample Vendor Pvt Ltd' }
    ];
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Vendor_Template');
    XLSX.writeFile(wb, 'Vendor_Bulk_Upload_Template.xlsx');
  };

  const handleVendorBulkUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setLoading(true);
      const dataBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(dataBuffer);
      const sheetName = workbook.SheetNames[0];
      const items = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

      if (!items || items.length === 0) {
        message.error('The uploaded file contains no data.');
        return;
      }

      const res = await api.post('/generic/vendor/bulk', { items });
      if (res.data.errorCount > 0) {
        Modal.warning({
          title: 'Bulk Upload Results',
          content: (
            <div>
              <p>{res.data.message}</p>
              <div style={{ maxHeight: '200px', overflowY: 'auto', background: '#f8fafc', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                {res.data.errors.map((err, idx) => (
                  <div key={idx} style={{ color: '#dc2626', fontSize: '12px', marginBottom: '4px' }}>• {err}</div>
                ))}
              </div>
            </div>
          )
        });
      } else {
        message.success(res.data.message || 'Vendor bulk upload successful!');
      }
      fetchData();
    } catch (err) {
      console.error(err);
      message.error(err.response?.data?.message || 'Failed to process bulk upload file.');
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.headerSection} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className={styles.pageTitle}>
          {ICON_MAP[type] && (
            <span 
              style={{
                backgroundColor: '#eff6ff',
                border: '1px solid #dbeafe',
                borderRadius: '10px',
                padding: '8px 10px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: '12px'
              }}
            >
              {ICON_MAP[type]}
            </span>
          )}
          {cfg.title}
        </h2>

        {type === 'vendor' && canCreate && (
          <Space>
            <Button 
              icon={<DownloadOutlined />} 
              onClick={handleDownloadVendorTemplate}
              style={{ borderRadius: '8px', fontWeight: 600 }}
            >
              Download Template
            </Button>
            <label style={{ cursor: 'pointer' }}>
              <input 
                type="file" 
                accept=".xlsx, .xls, .csv" 
                style={{ display: 'none' }} 
                onChange={handleVendorBulkUpload} 
              />
              <span className="ant-btn ant-btn-default" style={{ borderRadius: '8px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 15px' }}>
                <UploadOutlined /> Bulk Upload Vendor
              </span>
            </label>
          </Space>
        )}
      </div>

      <DataGrid
        title={cfg.title}
        rowKey={cfg.pk}
        columns={canEdit ? columns : columns.filter(c => c.key !== 'action')}
        dataSource={data}
        loading={loading}
        onAdd={canCreate ? showAddModal : null}
        addButtonText={cfg.addButtonText}
      />

      <Modal
        title={editingItem ? `Edit ${cfg.title}` : `Create New ${cfg.title}`}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        destroyOnHidden
        width={type === 'automail' ? 1080 : type === 'linestoppage_mapping' ? 820 : 580}
        style={{ top: 20 }}
      >
        <Form layout="vertical" form={form} onFinish={handleSave}>
          {type === 'automail' ? (
            <Row gutter={[20, 16]}>
              {/* Column 1: Basic Info & Recipient */}
              <Col span={7}>
                <div style={{ background: '#ffffff', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
                  <div style={{ fontWeight: 700, fontSize: '14px', color: '#1e293b', marginBottom: '14px', paddingBottom: '8px', borderBottom: '1px solid #f1f5f9' }}>
                    Basic Info & Recipient
                  </div>
                  {cfg.fields.filter(f => f.name !== 'Problem_Types' && f.name !== 'Plant_Module').map(f => (
                    <Form.Item
                      key={f.name}
                      label={<span style={{ fontWeight: 600, fontSize: '12.5px', color: '#334155' }}>{f.label}</span>}
                      name={f.name}
                      rules={[{ required: f.required, message: `${f.label} is required` }]}
                      style={{ marginBottom: '12px' }}
                    >
                      {f.type === 'plant_select' ? (
                        <Select placeholder="--Select Plant--" disabled={(f.disabledOnEdit && !!editingItem) || (userPlantCode && userPlantCode !== 'all' && userPlantCode !== '*' && userPlantCode !== 'ADMIN')}>
                          {userPlants.map(p => (
                            <Select.Option key={p.plant_code} value={p.plant_code}>
                              {p.plant_name} ({p.plant_code})
                            </Select.Option>
                          ))}
                        </Select>
                      ) : f.type === 'dept_select' ? (
                        <Select placeholder="--Select Department--">
                          {uniqueDepts.map(d => (
                            <Select.Option key={d.dept_id || d.id} value={d.dept_id || d.id}>
                              {d.dept_name || d.name}
                            </Select.Option>
                          ))}
                        </Select>
                      ) : f.type === 'shop_select' ? (
                        <Select placeholder="--Select Shop--">
                          {filteredShops.map(s => (
                            <Select.Option key={s.shop_code} value={s.shop_code}>
                              {s.shop_name}
                            </Select.Option>
                          ))}
                        </Select>
                      ) : f.type === 'emp_select' ? (
                        <Select placeholder="--Select Employee--" showSearch optionFilterProp="label">
                          {filteredEmployees.map((e, idx) => (
                            <Select.Option 
                              key={`emp-${e.emp_id || e.emp_no || idx}-${idx}`} 
                              value={String(e.emp_id || e.emp_no)}
                              label={`${e.emp_name} (${e.emp_no || e.emp_id})`}
                            >
                              {e.emp_name} ({e.emp_no || e.emp_id})
                            </Select.Option>
                          ))}
                        </Select>
                      ) : f.type === 'select' ? (
                        <Select placeholder={`--Select ${f.label}--`}>
                          {f.options.map(opt => (
                            <Select.Option key={opt} value={opt}>{opt}</Select.Option>
                          ))}
                        </Select>
                      ) : (
                        <Input placeholder={f.placeholder} />
                      )}
                    </Form.Item>
                  ))}
                </div>
              </Col>

              {/* Column 2: Problem Types (Wider Panel) */}
              <Col span={9}>
                <div style={{ background: '#ffffff', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.03)', height: '100%' }}>
                  <div style={{ fontWeight: 700, fontSize: '14px', color: '#1e293b', marginBottom: '14px', paddingBottom: '8px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Problem Types</span>
                    <span style={{ fontSize: '11px', color: '#2563eb', background: '#eff6ff', padding: '2px 8px', borderRadius: '12px', border: '1px solid #dbeafe', fontWeight: 600 }}>Active Categories</span>
                  </div>
                  <Form.Item name="Problem_Types" style={{ marginBottom: 0 }}>
                    <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0', maxHeight: '320px', overflowY: 'auto', overflowX: 'hidden', boxSizing: 'border-box', width: '100%', maxWidth: '100%' }}>
                      <Checkbox.Group
                        style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}
                        options={['Man', 'Machine', 'Material', 'Method', 'Quality', 'Safety']}
                      />
                    </div>
                  </Form.Item>
                </div>
              </Col>

              {/* Column 3: Target Plant Modules (Vertical Up/Down Scroll) */}
              <Col span={8}>
                <div style={{ background: '#ffffff', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.03)', height: '100%' }}>
                  <div style={{ fontWeight: 700, fontSize: '14px', color: '#1e293b', marginBottom: '14px', paddingBottom: '8px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Plant Modules</span>
                    <span style={{ fontSize: '11px', color: '#2563eb', background: '#eff6ff', padding: '2px 8px', borderRadius: '12px', border: '1px solid #dbeafe', fontWeight: 600 }}>Target</span>
                  </div>
                  <Form.Item name="Plant_Module" style={{ marginBottom: 0 }}>
                    <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0', maxHeight: '320px', overflowY: 'auto', overflowX: 'hidden', boxSizing: 'border-box', width: '100%', maxWidth: '100%' }}>
                      {!selectedShopCode ? (
                        <div style={{ color: '#64748b', fontStyle: 'italic', fontSize: '12.5px', padding: '8px' }}>Please select a Shop code to view related modules</div>
                      ) : filteredModules.length === 0 ? (
                        <div style={{ color: '#64748b', fontStyle: 'italic', fontSize: '12.5px', padding: '8px' }}>No modules found for selected shop</div>
                      ) : (
                        <Checkbox.Group
                          style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}
                        >
                          {filteredModules.map(m => (
                            <div 
                              key={m.module_code} 
                              style={{ 
                                display: 'flex', 
                                alignItems: 'center', 
                                background: '#ffffff', 
                                padding: '8px 12px', 
                                borderRadius: '8px', 
                                border: '1px solid #e2e8f0', 
                                width: '100%',
                                maxWidth: '100%',
                                boxSizing: 'border-box',
                                overflow: 'hidden',
                                transition: 'all 0.2s ease'
                              }}
                            >
                              <Checkbox value={m.module_code} style={{ width: '100%', maxWidth: '100%', display: 'flex', alignItems: 'center', overflow: 'hidden' }}>
                                <span style={{ fontWeight: 600, color: '#2563eb', marginRight: '6px', shrink: 0 }}>{m.module_code}</span>
                                <span style={{ color: '#334155', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>- {m.module_name}</span>
                              </Checkbox>
                            </div>
                          ))}
                        </Checkbox.Group>
                      )}
                    </div>
                  </Form.Item>
                </div>
              </Col>
            </Row>
          ) : type === 'linestoppage_mapping' ? (
            <Row gutter={24}>
              <Col span={10}>
                {cfg.fields.filter(f => f.name !== 'Reason').map(f => (
                  <Form.Item
                    key={f.name}
                    label={f.label}
                    name={f.name}
                    rules={[{ required: f.required, message: `${f.label} is required` }]}
                  >
                    {f.type === 'plant_select' ? (
                      <Select placeholder="--Select Plant--" disabled={(f.disabledOnEdit && !!editingItem) || (userPlantCode && userPlantCode !== 'all' && userPlantCode !== '*' && userPlantCode !== 'ADMIN')}>
                        {userPlants.map(p => (
                          <Select.Option key={p.plant_code} value={p.plant_code}>
                            {p.plant_name} ({p.plant_code})
                          </Select.Option>
                        ))}
                      </Select>
                    ) : f.type === 'group_select' ? (
                      <Select placeholder="--Select Group--">
                        {groups.map(g => (
                          <Select.Option key={g.ID || g.id} value={g.ID || g.id}>
                            {g.Groupname || g.group_name}
                          </Select.Option>
                        ))}
                      </Select>
                    ) : (
                      <Select placeholder={`--Select ${f.label}--`}>
                        {f.options.map(opt => (
                          <Select.Option key={opt} value={opt}>{opt}</Select.Option>
                        ))}
                      </Select>
                    )}
                  </Form.Item>
                ))}
              </Col>
              <Col span={14}>
                {cfg.fields.filter(f => f.name === 'Reason').map(f => (
                  <Form.Item
                    key={f.name}
                    label={f.label}
                    name={f.name}
                    rules={[{ required: f.required, message: `${f.label} is required` }]}
                  >
                    <div style={{ maxHeight: '280px', overflowX: 'auto', overflowY: 'auto', padding: '12px', border: '1px solid #cbd5e1', borderRadius: '12px', background: '#f8fafc' }}>
                      {!selectedPlantCode ? (
                        <div style={{ color: '#8c8c8c', fontStyle: 'italic' }}>Please select a Plant first</div>
                      ) : !selectedProblemType ? (
                        <div style={{ color: '#8c8c8c', fontStyle: 'italic' }}>Please select a Problem Type to view corresponding reasons</div>
                      ) : filteredReasons.length === 0 ? (
                        <div style={{ color: '#8c8c8c', fontStyle: 'italic' }}>No reasons found for selected Plant and Problem Type</div>
                      ) : (
                        <Checkbox.Group
                          style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: '320px' }}
                          options={filteredReasons.map(r => ({ label: r.gap_name || r.Gap_Name, value: String(r.id || r.Id) }))}
                        />
                      )}
                    </div>
                  </Form.Item>
                ))}
              </Col>
            </Row>
          ) : (
            cfg.fields.map(f => (
              <Form.Item
                key={f.name}
                label={f.label}
                name={f.name}
                rules={[{ required: f.required, message: `${f.label} is required` }]}
              >
                {f.type === 'plant_select' ? (
                  <Select placeholder="--Select Plant--" disabled={(f.disabledOnEdit && !!editingItem) || (userPlantCode && userPlantCode !== 'all' && userPlantCode !== '*' && userPlantCode !== 'ADMIN')}>
                    {userPlants.map(p => (
                      <Select.Option key={p.plant_code} value={p.plant_code}>
                        {p.plant_name} ({p.plant_code})
                      </Select.Option>
                    ))}
                  </Select>
                ) : f.type === 'dept_select' ? (
                  <Select placeholder="--Select Department--">
                    {uniqueDepts.map(d => (
                      <Select.Option key={d.dept_id || d.id} value={d.dept_id || d.id}>
                        {d.dept_name || d.name}
                      </Select.Option>
                    ))}
                  </Select>
                ) : f.type === 'shop_select' ? (
                  <Select placeholder="--Select Shop--">
                    {filteredShops.map(s => (
                      <Select.Option key={s.shop_code} value={s.shop_code}>
                        {s.shop_name}
                      </Select.Option>
                    ))}
                  </Select>
                ) : f.type === 'group_select' ? (
                  <Select placeholder="--Select Group--">
                    {groups.map(g => (
                      <Select.Option key={g.ID || g.id} value={g.ID || g.id}>
                        {g.Groupname || g.group_name}
                      </Select.Option>
                    ))}
                  </Select>
                ) : f.type === 'emp_select' ? (
                  <Select placeholder="--Select Employee--">
                    {employees.map(e => (
                      <Select.Option key={e.emp_no || e.emp_id} value={e.emp_no || e.emp_id}>
                        {e.emp_name} ({e.emp_no})
                      </Select.Option>
                    ))}
                  </Select>
                ) : f.type === 'select' ? (
                  <Select placeholder={`--Select ${f.label}--`}>
                    {f.options.map(opt => (
                      <Select.Option key={opt} value={opt}>{opt}</Select.Option>
                    ))}
                  </Select>
                ) : f.type === 'problem_types_checkbox_group' ? (
                  <Checkbox.Group options={['Man', 'Machine', 'Material', 'Method', 'Quality', 'Safety']} />
                ) : f.type === 'module_checkbox_group' ? (
                  !selectedShopCode ? (
                    <div style={{ color: '#8c8c8c', fontStyle: 'italic' }}>Please select a Shop code to view related modules</div>
                  ) : (
                    <Checkbox.Group
                      options={filteredModules.map(m => ({ label: m.module_name, value: m.module_code }))}
                    />
                  )
                ) : f.type === 'reason_checkbox_group' ? (
                  !selectedPlantCode ? (
                    <div style={{ color: '#8c8c8c', fontStyle: 'italic' }}>Please select a Plant first</div>
                  ) : !selectedProblemType ? (
                    <div style={{ color: '#8c8c8c', fontStyle: 'italic' }}>Please select a Problem Type to view corresponding reasons</div>
                  ) : filteredReasons.length === 0 ? (
                    <div style={{ color: '#8c8c8c', fontStyle: 'italic' }}>No reasons found for selected Plant and Problem Type</div>
                  ) : (
                    <Checkbox.Group
                      options={filteredReasons.map(r => ({ label: r.gap_name || r.Gap_Name, value: String(r.id || r.Id) }))}
                    />
                  )
                ) : f.type === 'time_picker' ? (
                  <TimePicker 
                    use12Hours 
                    format="hh:mm A" 
                    style={{ width: '100%' }}
                    placeholder={f.placeholder} 
                    disabled={f.disabledOnEdit && !!editingItem}
                  />
                ) : (
                  <Input 
                    placeholder={f.placeholder} 
                    disabled={f.disabledOnEdit && !!editingItem}
                  />
                )}
              </Form.Item>
            ))
          )}

          <div className="modal-footer-btns" style={{ display: 'flex', justifyContent: 'flex-end', gap: '16px', alignItems: 'center', marginTop: '24px' }}>
            <Button 
              type="text" 
              title="Cancel" 
              icon={<img src={cancelIcon} alt="Cancel" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />} 
              onClick={() => setIsModalOpen(false)}
              style={{ border: 'none', background: 'transparent', boxShadow: 'none', padding: 0, cursor: 'pointer' }}
            />
            <Button 
              type="text" 
              title="Save" 
              htmlType="submit"
              icon={<img src={saveIcon} alt="Save" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />} 
              style={{ border: 'none', background: 'transparent', boxShadow: 'none', padding: 0, cursor: 'pointer' }}
            />
          </div>
        </Form>
      </Modal>
    </div>
  );
}
