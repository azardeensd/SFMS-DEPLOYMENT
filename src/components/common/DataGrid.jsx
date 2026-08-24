import React, { useState } from 'react';
import { Table, Input, Button, Space, Row, Col } from 'antd';
import { SearchOutlined, DownloadOutlined } from '@ant-design/icons';
import { FcPlus, FcFile } from 'react-icons/fc';
import * as XLSX from 'xlsx';
import styles from './DataGrid.module.css';

export const DataGrid = ({ 
  title = '',
  columns, 
  dataSource, 
  onAdd, 
  addButtonText = 'Add New', 
  loading = false,
  rowKey = 'id' 
}) => {
  const [searchText, setSearchText] = useState('');

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 1. Case-insensitive Search across all fields
  const filteredData = dataSource.filter((item) => {
    return Object.keys(item).some((key) => {
      const val = item[key];
      return val !== null && val !== undefined && String(val).toLowerCase().includes(searchText.toLowerCase());
    });
  });

  // 2. Excel Export using SheetJS
  const handleExportExcel = () => {
    const dataToExport = filteredData.map((item, idx) => {
      const row = { 'Sl.No': idx + 1 };
      columns.forEach(col => {
        const colKey = String(col.dataIndex || col.key || '').toLowerCase();
        const isExcluded = colKey.includes('action') || colKey.includes('status') || col.title === 'Action' || col.title === 'Status';
        if (col.dataIndex && !isExcluded) {
          row[col.title || col.dataIndex] = item[col.dataIndex];
        }
      });
      return row;
    });

    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    const timestampStr = `${dd}.${mm}.${yyyy} ${hh}:${min}:${ss}`;

    const cleanTitle = (title || 'SFMS_Data').replace(/[^a-zA-Z0-9_\-]/g, '_');
    const fileName = `${cleanTitle}_${timestampStr}.xlsx`;

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'SFMS_Data');
    XLSX.writeFile(workbook, fileName);
  };

  // 3. Sorting configuration + Inject Sl.No column
  const slNoColumn = {
    title: 'Sl.No',
    key: 'sl_no',
    width: 75,
    align: 'center',
    render: (_, __, index) => (page - 1) * pageSize + index + 1,
  };

  const hasSlNoAlready = columns.some(col => String(col.title).toLowerCase().includes('sl') || String(col.title).toLowerCase().includes('si.no') || col.key === 'sl_no');

  const rawColumns = hasSlNoAlready ? columns : [slNoColumn, ...columns];

  const processedColumns = rawColumns.map(col => {
    const colKey = String(col.dataIndex || col.key || '').toLowerCase();
    const isActionOrStatusOrSlNo = colKey.includes('action') || colKey.includes('status') || colKey.includes('sl_no') || col.title === 'Action' || col.title === 'Status' || col.title === 'Sl.No';
    
    if (isActionOrStatusOrSlNo) {
      return col;
    }

    return {
      ...col,
      sorter: (a, b) => {
        const valA = a[col.dataIndex] ?? '';
        const valB = b[col.dataIndex] ?? '';
        if (typeof valA === 'number' && typeof valB === 'number') {
          return valA - valB;
        }
        return String(valA).localeCompare(String(valB));
      }
    };
  });

  const getRowKey = (record) => {
    if (typeof rowKey === 'function') {
      return rowKey(record);
    }
    if (record && record[rowKey] !== undefined && record[rowKey] !== null) {
      return record[rowKey];
    }
    return record?.id ?? record?.Id ?? record?.ID ?? record?.BD_ID ?? record?.Category_ID ?? record?.Closure_ID ?? record?.mchn_code ?? record?.Vendor_Id ?? record?.sms_id ?? record?.Auto_code ?? JSON.stringify(record);
  };

  return (
    <div className={styles.container}>
      <Row justify="end" align="middle" className={styles.toolbarRow}>
        <Col>
          <Space size="middle">
            <Input
              placeholder="Search..."
              prefix={<SearchOutlined className={styles.searchIcon} />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className={styles.searchInput}
              allowClear
            />
            {onAdd && (
              <Button 
                type="primary" 
                size="large"
                icon={<FcPlus style={{ fontSize: '22px' }} />} 
                onClick={onAdd}
                className={styles.bigBlueAddBtn}
              >
                {addButtonText || "Add New"}
              </Button>
            )}
            <Button 
              type="default" 
              size="large"
              icon={<DownloadOutlined style={{ fontSize: '20px', color: '#16a34a' }} />} 
              onClick={handleExportExcel}
              title="Export to Excel"
              className={styles.exportExcelBtn}
            >
              Export
            </Button>
          </Space>
        </Col>
      </Row>

      <Table
        rowKey={getRowKey}
        columns={processedColumns}
        dataSource={filteredData}
        loading={loading}
        pagination={{
          current: page,
          pageSize: pageSize,
          pageSizeOptions: ['10', '20', '50', '100'],
          showSizeChanger: true,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
          showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} items`,
        }}
        scroll={{ x: 'max-content' }}
      />
    </div>
  );
};
