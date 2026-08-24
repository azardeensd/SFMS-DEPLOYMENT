import React from 'react';
import { Result, Button } from 'antd';
import { useNavigate } from 'react-router-dom';
import { ClockCircleOutlined } from '@ant-design/icons';

export default function Placeholder({ pageName = 'This Page' }) {
  const navigate = useNavigate();
  return (
    <Result
      icon={<ClockCircleOutlined style={{ color: '#1890ff' }} />}
      title={`${pageName} — Coming Soon`}
      subTitle="This module is currently under development and will be available in the next release."
      extra={
        <Button type="primary" onClick={() => navigate('/Dashboard')}>
          Back to Dashboard
        </Button>
      }
    />
  );
}
