import React, { useContext, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, Input, Button, Typography, Alert } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { AuthContext } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import styles from './login.module.css';

import sfmsBanner from '../../assets/sfms-banner.png'; 
import raneLogo from '../../assets/rane-logo.png';

const { Title, Text } = Typography;

const loginSchema = z.object({
  username: z.string().min(2, 'Username/ID must be at least 2 characters'),
  password: z.string().min(4, 'Password must be at least 4 characters'),
});

export default function Login() {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  });

  const onSubmit = async (data) => {
    setError('');
    setSubmitting(true);
    try {
      const response = await api.post('/auth/login', data);
      const { user, token } = response.data;
      login(user, token);
      navigate('/Dashboard');
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Login failed. Please verify credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.loginContainer}>
      <div className={styles.loginCard}>
        
        {/* Left Image Panel */}
        <div className={styles.imagePanel}>
          <img 
            src={sfmsBanner} 
            alt="SFMS Dashboard and Shop Floor Operations Overview" 
            className={styles.bannerImage}
          />
        </div>

        {/* Right Form Panel */}
        <div className={styles.formPanel}>
          <div className={styles.titleContainer}>
            <img src={raneLogo} alt="Rane Logo" className={styles.brandLogo} />
            <Title level={2} className={styles.titleText}>
              Shop Floor Management System
            </Title>
            <Text className={styles.subtitleText}>
              Please log in to your SFMS account to continue.
            </Text>
          </div>

          {error && (
            <Alert
              message={error}
              type="error"
              showIcon
              style={{ marginBottom: 20 }}
            />
          )}

          <Form layout="vertical" onFinish={handleSubmit(onSubmit)}>
            
            {/* Username Field */}
            <Form.Item
              label="User Name / Operator ID"
              validateStatus={errors.username ? 'error' : ''}
              help={errors.username?.message}
            >
              <Controller
                name="username"
                control={control}
                render={({ field }) => (
                  <Input
                    {...field}
                    size="large"
                    prefix={<UserOutlined style={{ color: '#94a3b8' }} />}
                    placeholder="Enter User Name or ID"
                    className={styles.customInput}
                  />
                )}
              />
            </Form.Item>

            {/* Password Field */}
            <Form.Item
              label="Password"
              validateStatus={errors.password ? 'error' : ''}
              help={errors.password?.message}
            >
              <Controller
                name="password"
                control={control}
                render={({ field }) => (
                  <Input.Password
                    {...field}
                    size="large"
                    prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
                    placeholder="Enter Password"
                    className={styles.customInput}
                  />
                )}
              />
            </Form.Item>

            {/* Submit Button */}
            <Form.Item style={{ marginTop: 24, marginBottom: 16 }}>
              <Button
                type="primary"
                htmlType="submit"
                block
                loading={submitting}
                size="large"
                className={styles.submitBtn}
              >
                Log In
              </Button>
            </Form.Item>
          </Form>
        </div>

      </div>
    </div>
  );
}