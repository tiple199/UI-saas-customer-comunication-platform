import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, Button, Result, Space, Typography, message, Tag } from 'antd';
import {
  MailOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  LoginOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons';
import { companyApi } from '../../api/company';
import { isSuccess } from '../../types/api';
import type { Company } from '../../types/api';
import { useAuth } from '../../context/AuthContext';

const { Title, Paragraph, Text } = Typography;

type ActionState = 'idle' | 'accepted' | 'rejected' | 'error';

export const AcceptInvitationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, fetchCompanies, switchCompany } = useAuth();

  const token = searchParams.get('token')?.trim() || '';

  const [state, setState] = useState<ActionState>('idle');
  const [loadingAction, setLoadingAction] = useState<'accept' | 'reject' | null>(null);
  const [acceptedCompany, setAcceptedCompany] = useState<Company | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const handleAccept = async () => {
    if (!token) return;
    try {
      setLoadingAction('accept');
      const res = await companyApi.acceptInvitationByToken(token);
      if (isSuccess(res) && res.data) {
        setAcceptedCompany(res.data);
        setState('accepted');
        message.success(`Bạn đã gia nhập công ty ${res.data.name}!`);
        if (isAuthenticated) {
          await fetchCompanies(res.data.id);
        }
      } else {
        setErrorMessage(res.message || 'Không thể chấp nhận lời mời.');
        setState('error');
      }
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.message ||
          'Liên kết lời mời không hợp lệ, đã hết hạn hoặc đã được xử lý trước đó.'
      );
      setState('error');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleReject = async () => {
    if (!token) return;
    try {
      setLoadingAction('reject');
      const res = await companyApi.rejectInvitationByToken(token);
      if (isSuccess(res)) {
        setState('rejected');
        message.info('Bạn đã từ chối lời mời tham gia công ty.');
      } else {
        setErrorMessage(res.message || 'Không thể từ chối lời mời.');
        setState('error');
      }
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.message ||
          'Liên kết lời mời không hợp lệ, đã hết hạn hoặc đã được xử lý trước đó.'
      );
      setState('error');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleGoToWorkspace = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (acceptedCompany?.id) {
      await switchCompany(acceptedCompany.id);
    }
    navigate('/chat');
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%)',
        padding: 24,
      }}
    >
      <Card
        style={{
          maxWidth: 500,
          width: '100%',
          borderRadius: 16,
          boxShadow: '0 12px 32px rgba(15, 23, 42, 0.08)',
          border: '1px solid #e2e8f0',
        }}
        styles={{ body: { padding: 32 } }}
      >
        {!token ? (
          <Result
            status="error"
            title="Liên kết không hợp lệ"
            subTitle="Không tìm thấy mã xác nhận lời mời trong đường dẫn. Vui lòng kiểm tra lại email của bạn."
            extra={
              <Button type="primary" onClick={() => navigate(isAuthenticated ? '/chat' : '/login')}>
                {isAuthenticated ? 'Quay lại ứng dụng' : 'Đi tới đăng nhập'}
              </Button>
            }
          />
        ) : state === 'idle' ? (
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 16,
                background: '#eef2ff',
                color: '#4f46e5',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 30,
                marginBottom: 20,
              }}
            >
              <MailOutlined />
            </div>

            <Title level={3} style={{ marginBottom: 8 }}>
              Xác nhận lời mời tham gia công ty
            </Title>

            <Paragraph type="secondary" style={{ fontSize: 15, marginBottom: 28 }}>
              Bạn nhận được lời mời tham gia làm thành viên của một doanh nghiệp trên hệ thống. Vui lòng chọn xác nhận bên dưới để hoàn tất.
            </Paragraph>

            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              <Button
                type="primary"
                size="large"
                block
                icon={<CheckCircleOutlined />}
                loading={loadingAction === 'accept'}
                disabled={loadingAction !== null}
                onClick={handleAccept}
                style={{ height: 44, fontWeight: 600 }}
              >
                Chấp nhận lời mời
              </Button>

              <Button
                danger
                size="large"
                block
                icon={<CloseCircleOutlined />}
                loading={loadingAction === 'reject'}
                disabled={loadingAction !== null}
                onClick={handleReject}
                style={{ height: 44 }}
              >
                Từ chối lời mời
              </Button>
            </Space>
          </div>
        ) : state === 'accepted' ? (
          <Result
            status="success"
            title="Gia nhập công ty thành công!"
            subTitle={
              <Space direction="vertical" size={6}>
                <Text>
                  Bạn đã chính thức trở thành thành viên của{' '}
                  <strong>{acceptedCompany?.name || 'công ty'}</strong>.
                </Text>
                {acceptedCompany?.userRole && (
                  <div>
                    Vai trò: <Tag color="blue">{acceptedCompany.userRole}</Tag>
                  </div>
                )}
              </Space>
            }
            extra={
              <Button
                type="primary"
                size="large"
                icon={isAuthenticated ? <ArrowRightOutlined /> : <LoginOutlined />}
                onClick={handleGoToWorkspace}
              >
                {isAuthenticated ? 'Vào không gian làm việc' : 'Đăng nhập ngay'}
              </Button>
            }
          />
        ) : state === 'rejected' ? (
          <Result
            status="info"
            title="Đã từ chối lời mời"
            subTitle="Lời mời tham gia công ty đã được hủy bỏ. Bạn không còn thuộc danh sách chờ của công ty này."
            extra={
              <Button type="primary" onClick={() => navigate(isAuthenticated ? '/chat' : '/login')}>
                {isAuthenticated ? 'Quay lại ứng dụng' : 'Đi tới đăng nhập'}
              </Button>
            }
          />
        ) : (
          <Result
            status="error"
            title="Không thể xử lý lời mời"
            subTitle={errorMessage}
            extra={
              <Button type="primary" onClick={() => navigate(isAuthenticated ? '/chat' : '/login')}>
                {isAuthenticated ? 'Quay lại ứng dụng' : 'Đi tới đăng nhập'}
              </Button>
            }
          />
        )}
      </Card>
    </div>
  );
};
