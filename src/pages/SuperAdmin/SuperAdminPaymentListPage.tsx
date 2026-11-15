import React, { useEffect, useState } from 'react';
import {
  Card,
  Table,
  Button,
  Input,
  Select,
  Tag,
  Space,
  Typography,
  Tooltip,
  Drawer,
  message,
  Popconfirm,
  Row,
  Col,
  Statistic,
  DatePicker,
  Descriptions,
  Divider,
} from 'antd';
import {
  CreditCardOutlined,
  SearchOutlined,
  ReloadOutlined,
  EyeOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  DollarCircleOutlined,
  RiseOutlined,
} from '@ant-design/icons';
import { superAdminApi } from '../../api/superAdmin';
import { isSuccess } from '../../types/api';
import type {
  SuperAdminPaymentItemDto,
  SuperAdminPaymentStatsDto,
} from '../../types/api';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { RangePicker } = DatePicker;

export const SuperAdminPaymentListPage: React.FC = () => {
  const [payments, setPayments] = useState<SuperAdminPaymentItemDto[]>([]);
  const [stats, setStats] = useState<SuperAdminPaymentStatsDto | null>(null);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  // Search & Filter state
  const [keyword, setKeyword] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [providerFilter, setProviderFilter] = useState<string>('ALL');
  const [dateRange, setDateRange] = useState<[string | undefined, string | undefined]>([undefined, undefined]);
  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);

  // Detail Drawer state
  const [selectedPayment, setSelectedPayment] = useState<SuperAdminPaymentItemDto | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  const fetchStats = async () => {
    try {
      const res = await superAdminApi.getPaymentStats();
      if (isSuccess(res) && res.data) {
        setStats(res.data);
      }
    } catch {
      // ignore
    }
  };

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const res = await superAdminApi.getPayments({
        keyword: keyword.trim() || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        provider: providerFilter !== 'ALL' ? providerFilter : undefined,
        fromDate: dateRange[0],
        toDate: dateRange[1],
        page,
        size: pageSize,
      });

      if (isSuccess(res) && res.data) {
        const list = res.data.items || (res.data as any).content || [];
        setPayments(list);
        setTotal(res.data.totalElements ?? list.length);
      }
    } catch {
      message.error('Lỗi khi tải danh sách giao dịch');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [page, pageSize, statusFilter, providerFilter, dateRange]);

  const handleSearch = () => {
    setPage(0);
    fetchPayments();
  };

  const handleResetFilters = () => {
    setKeyword('');
    setStatusFilter('ALL');
    setProviderFilter('ALL');
    setDateRange([undefined, undefined]);
    setPage(0);
  };

  const handleConfirmManual = async (record: SuperAdminPaymentItemDto) => {
    setActionLoadingId(record.id);
    try {
      const res = await superAdminApi.confirmPayment(record.id);
      if (isSuccess(res)) {
        message.success(`Đã xác nhận thanh toán thành công cho mã GD ${record.transactionRef}!`);
        fetchPayments();
        fetchStats();
        if (selectedPayment && selectedPayment.id === record.id && res.data) {
          setSelectedPayment(res.data);
        }
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Lỗi khi xác nhận giao dịch');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancelManual = async (record: SuperAdminPaymentItemDto) => {
    setActionLoadingId(record.id);
    try {
      const res = await superAdminApi.cancelPayment(record.id);
      if (isSuccess(res)) {
        message.success(`Đã hủy giao dịch ${record.transactionRef}`);
        fetchPayments();
        fetchStats();
        if (selectedPayment && selectedPayment.id === record.id && res.data) {
          setSelectedPayment(res.data);
        }
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Lỗi khi hủy giao dịch');
    } finally {
      setActionLoadingId(null);
    }
  };

  const formatCurrency = (val?: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);
  };

  const renderProviderTag = (provider?: string) => {
    switch (provider) {
      case 'PAYOS':
        return <Tag color="blue" style={{ fontWeight: 600, margin: 0 }}>PAYOS</Tag>;
      case 'VIETQR':
        return <Tag color="cyan" style={{ fontWeight: 600, margin: 0 }}>VIETQR</Tag>;
      case 'VNPAY':
        return <Tag color="geekblue" style={{ fontWeight: 600, margin: 0 }}>VNPAY</Tag>;
      case 'SIMULATED':
        return <Tag color="purple" style={{ fontWeight: 600, margin: 0 }}>SIMULATED</Tag>;
      default:
        return <Tag style={{ fontWeight: 600, margin: 0 }}>{provider || 'OTHER'}</Tag>;
    }
  };

  const renderStatusTag = (status?: string) => {
    switch (status) {
      case 'SUCCESS':
        return (
          <Tag color="success" icon={<CheckCircleOutlined />} style={{ fontWeight: 600, margin: 0 }}>
            Thành công
          </Tag>
        );
      case 'PENDING':
        return (
          <Tag color="warning" icon={<ClockCircleOutlined />} style={{ fontWeight: 600, margin: 0 }}>
            Đang chờ
          </Tag>
        );
      case 'CANCELLED':
        return (
          <Tag color="error" icon={<CloseCircleOutlined />} style={{ fontWeight: 600, margin: 0 }}>
            Đã hủy
          </Tag>
        );
      case 'FAILED':
        return (
          <Tag color="error" icon={<CloseCircleOutlined />} style={{ fontWeight: 600, margin: 0 }}>
            Thất bại
          </Tag>
        );
      default:
        return <Tag style={{ margin: 0 }}>{status}</Tag>;
    }
  };

  const columns = [
    {
      title: 'Mã Giao Dịch',
      dataIndex: 'transactionRef',
      key: 'transactionRef',
      render: (ref: string, record: SuperAdminPaymentItemDto) => (
        <div>
          <Text copyable strong style={{ fontSize: 13, color: '#0f172a' }}>
            {ref}
          </Text>
          <div style={{ marginTop: 2 }}>
            {record.orderType === 'RENEW' && (
              <Tag color="processing" style={{ fontSize: 10, margin: 0 }}>
                Gia hạn gói
              </Tag>
            )}
            {record.orderType === 'UPGRADE' && (
              <Tag color="purple" style={{ fontSize: 10, margin: 0 }}>
                Nâng cấp gói
              </Tag>
            )}
            {record.orderType === 'OTHER' && (
              <Tag style={{ fontSize: 10, margin: 0 }}>Thanh toán</Tag>
            )}
          </div>
        </div>
      ),
    },
    {
      title: 'Doanh Nghiệp',
      key: 'company',
      render: (_: any, record: SuperAdminPaymentItemDto) => (
        <div>
          <div style={{ fontWeight: 600, color: '#1e293b', fontSize: 13 }}>
            {record.companyName || (record.companyId ? `Công ty #${record.companyId}` : '—')}
          </div>
          <div style={{ fontSize: 11, color: '#64748b' }}>
            {record.ownerEmail || '—'}
          </div>
        </div>
      ),
    },
    {
      title: 'Gói Dịch Vụ',
      dataIndex: 'planName',
      key: 'planName',
      render: (planName: string) => (
        <Tag color="geekblue" style={{ fontWeight: 600, margin: 0 }}>
          {planName || '—'}
        </Tag>
      ),
    },
    {
      title: 'Số Tiền',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number, record: SuperAdminPaymentItemDto) => (
        <span
          style={{
            fontWeight: 700,
            fontSize: 14,
            color: record.status === 'SUCCESS' ? '#16a34a' : '#475569',
          }}
        >
          {formatCurrency(amount)}
        </span>
      ),
    },
    {
      title: 'Cổng TT',
      dataIndex: 'provider',
      key: 'provider',
      render: (provider: string) => renderProviderTag(provider),
    },
    {
      title: 'Trạng Thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => renderStatusTag(status),
    },
    {
      title: 'Thời Gian',
      key: 'time',
      render: (_: any, record: SuperAdminPaymentItemDto) => (
        <div style={{ fontSize: 12, color: '#475569' }}>
          <div>Tạo: {record.createdAt ? new Date(record.createdAt).toLocaleString('vi-VN') : '—'}</div>
          {record.paidAt && (
            <div style={{ fontSize: 11, color: '#16a34a' }}>
              TT: {new Date(record.paidAt).toLocaleString('vi-VN')}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Thao Tác',
      key: 'actions',
      align: 'right' as const,
      render: (_: any, record: SuperAdminPaymentItemDto) => (
        <Space size={6}>
          <Tooltip title="Xem chi tiết giao dịch">
            <Button
              type="text"
              icon={<EyeOutlined />}
              onClick={() => {
                setSelectedPayment(record);
                setIsDrawerOpen(true);
              }}
            />
          </Tooltip>

          {record.status === 'PENDING' && (
            <>
              <Popconfirm
                title="Xác nhận giao dịch này đã thanh toán?"
                description="Hệ thống sẽ kích hoạt hoặc gia hạn gói cước tương ứng cho doanh nghiệp ngay lập tức."
                onConfirm={() => handleConfirmManual(record)}
                okText="Xác nhận ngay"
                cancelText="Hủy"
              >
                <Tooltip title="Duyệt thủ công (Đã nhận tiền)">
                  <Button
                    type="text"
                    loading={actionLoadingId === record.id}
                    icon={<CheckCircleOutlined style={{ color: '#16a34a' }} />}
                  />
                </Tooltip>
              </Popconfirm>

              <Popconfirm
                title="Hủy đơn giao dịch này?"
                onConfirm={() => handleCancelManual(record)}
                okText="Hủy đơn"
                cancelText="Đóng"
                okButtonProps={{ danger: true }}
              >
                <Tooltip title="Đánh dấu hủy đơn">
                  <Button
                    type="text"
                    danger
                    loading={actionLoadingId === record.id}
                    icon={<CloseCircleOutlined />}
                  />
                </Tooltip>
              </Popconfirm>
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', paddingBottom: 40 }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 20,
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <Space align="center">
            <CreditCardOutlined style={{ fontSize: 24, color: '#0284c7' }} />
            <Title level={3} style={{ margin: 0, color: '#0f172a' }}>
              Quản Lý Giao Dịch & Thanh Toán (Payments)
            </Title>
            <Tag color="blue" style={{ fontSize: 13, padding: '2px 10px', borderRadius: 12 }}>
              {total} Giao dịch
            </Tag>
          </Space>
          <Paragraph type="secondary" style={{ margin: '4px 0 0 0', fontSize: 13 }}>
            Theo dõi toàn bộ lịch sử thanh toán gói dịch vụ, đối soát cổng PayOS / VietQR và duyệt đơn chuyển khoản thủ công
          </Paragraph>
        </div>

        <Button
          icon={<ReloadOutlined />}
          onClick={() => {
            fetchStats();
            fetchPayments();
          }}
          loading={loading}
        >
          Làm mới
        </Button>
      </div>

      {/* KPI Stats */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} style={{ borderRadius: 14, boxShadow: '0 2px 10px rgba(0,0,0,0.03)' }}>
            <Statistic
              title={<span style={{ fontSize: 12, color: '#64748b' }}>Tổng Doanh Thu Toàn Sàn</span>}
              value={stats?.totalRevenue ? formatCurrency(stats.totalRevenue) : '0 đ'}
              valueStyle={{ color: '#16a34a', fontWeight: 800, fontSize: 20 }}
              prefix={<DollarCircleOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} style={{ borderRadius: 14, boxShadow: '0 2px 10px rgba(0,0,0,0.03)' }}>
            <Statistic
              title={<span style={{ fontSize: 12, color: '#64748b' }}>Doanh Thu Tháng Này</span>}
              value={stats?.revenueThisMonth ? formatCurrency(stats.revenueThisMonth) : '0 đ'}
              valueStyle={{ color: '#0284c7', fontWeight: 800, fontSize: 20 }}
              prefix={<RiseOutlined />}
            />
          </Card>
        </Col>

        <Col xs={12} sm={8} lg={4}>
          <Card bordered={false} style={{ borderRadius: 14, boxShadow: '0 2px 10px rgba(0,0,0,0.03)' }}>
            <Statistic
              title={<span style={{ fontSize: 12, color: '#64748b' }}>Thành Công</span>}
              value={stats?.successCount ?? 0}
              valueStyle={{ color: '#16a34a', fontWeight: 800 }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>

        <Col xs={12} sm={8} lg={4}>
          <Card bordered={false} style={{ borderRadius: 14, boxShadow: '0 2px 10px rgba(0,0,0,0.03)' }}>
            <Statistic
              title={<span style={{ fontSize: 12, color: '#64748b' }}>Đang Chờ (Pending)</span>}
              value={stats?.pendingCount ?? 0}
              valueStyle={{ color: (stats?.pendingCount ?? 0) > 0 ? '#d97706' : '#64748b', fontWeight: 800 }}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={8} lg={4}>
          <Card bordered={false} style={{ borderRadius: 14, boxShadow: '0 2px 10px rgba(0,0,0,0.03)' }}>
            <Statistic
              title={<span style={{ fontSize: 12, color: '#64748b' }}>Đã Hủy / Thất Bại</span>}
              value={stats?.failedOrCancelledCount ?? 0}
              valueStyle={{ color: '#dc2626', fontWeight: 800 }}
              prefix={<CloseCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      {/* Filter Card */}
      <Card
        bordered={false}
        style={{
          borderRadius: 14,
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
          marginBottom: 20,
        }}
      >
        <Row gutter={[12, 12]} align="middle">
          <Col xs={24} sm={12} md={7}>
            <Input
              placeholder="Tìm mã GD, tên công ty, tên gói..."
              prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onPressEnter={handleSearch}
              allowClear
            />
          </Col>

          <Col xs={12} sm={6} md={5}>
            <Select
              style={{ width: '100%' }}
              value={statusFilter}
              onChange={(val) => {
                setPage(0);
                setStatusFilter(val);
              }}
            >
              <Option value="ALL">Tất cả trạng thái</Option>
              <Option value="SUCCESS">Thành công</Option>
              <Option value="PENDING">Đang chờ (Pending)</Option>
              <Option value="CANCELLED">Đã hủy</Option>
              <Option value="FAILED">Thất bại</Option>
            </Select>
          </Col>

          <Col xs={12} sm={6} md={5}>
            <Select
              style={{ width: '100%' }}
              value={providerFilter}
              onChange={(val) => {
                setPage(0);
                setProviderFilter(val);
              }}
            >
              <Option value="ALL">Tất cả cổng thanh toán</Option>
              <Option value="PAYOS">PayOS</Option>
              <Option value="VIETQR">VietQR</Option>
              <Option value="SIMULATED">Giả lập (Simulated)</Option>
              <Option value="VNPAY">VNPay</Option>
            </Select>
          </Col>

          <Col xs={24} sm={12} md={7}>
            <RangePicker
              style={{ width: '100%' }}
              placeholder={['Từ ngày', 'Đến ngày']}
              format="DD/MM/YYYY"
              onChange={(dates) => {
                setPage(0);
                if (dates && dates[0] && dates[1]) {
                  setDateRange([dates[0].format('YYYY-MM-DD'), dates[1].format('YYYY-MM-DD')]);
                } else {
                  setDateRange([undefined, undefined]);
                }
              }}
            />
          </Col>
        </Row>

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 8,
            marginTop: 14,
            paddingTop: 12,
            borderTop: '1px solid #f1f5f9',
          }}
        >
          <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
            Tìm kiếm
          </Button>
          <Button onClick={handleResetFilters}>Đặt lại</Button>
        </div>
      </Card>

      {/* Payment Table */}
      <Card
        bordered={false}
        style={{ borderRadius: 14, boxShadow: '0 2px 10px rgba(0,0,0,0.03)' }}
      >
        <Table
          dataSource={payments}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={{
            current: page + 1,
            pageSize,
            total,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50'],
            onChange: (p, s) => {
              setPage(p - 1);
              setPageSize(s);
            },
            showTotal: (tot) => `Tổng cộng ${tot} giao dịch`,
          }}
          locale={{ emptyText: 'Không tìm thấy giao dịch nào phù hợp' }}
        />
      </Card>

      {/* Detail Drawer */}
      <Drawer
        title={
          <Space>
            <CreditCardOutlined style={{ color: '#0284c7', fontSize: 20 }} />
            <span style={{ fontWeight: 700, fontSize: 16 }}>
              Chi Tiết Giao Dịch #{selectedPayment?.id}
            </span>
          </Space>
        }
        placement="right"
        width={560}
        onClose={() => setIsDrawerOpen(false)}
        open={isDrawerOpen}
      >
        {selectedPayment && (
          <div>
            <div
              style={{
                padding: '16px 20px',
                background: '#f8fafc',
                borderRadius: 12,
                border: '1px solid #e2e8f0',
                marginBottom: 20,
                textAlign: 'center',
              }}
            >
              <Text type="secondary" style={{ fontSize: 12 }}>
                Số tiền giao dịch
              </Text>
              <Title
                level={2}
                style={{
                  margin: '4px 0 8px 0',
                  color: selectedPayment.status === 'SUCCESS' ? '#16a34a' : '#0f172a',
                }}
              >
                {formatCurrency(selectedPayment.amount)}
              </Title>
              <Space>
                {renderStatusTag(selectedPayment.status)}
                {renderProviderTag(selectedPayment.provider)}
              </Space>
            </div>

            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="Mã giao dịch (Ref)">
                <Text copyable strong>
                  {selectedPayment.transactionRef}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Loại giao dịch">
                {selectedPayment.orderType === 'RENEW'
                  ? 'Gia hạn gói dịch vụ'
                  : selectedPayment.orderType === 'UPGRADE'
                  ? 'Nâng cấp gói dịch vụ'
                  : 'Thanh toán gói dịch vụ'}
              </Descriptions.Item>
              <Descriptions.Item label="Doanh nghiệp">
                <strong>{selectedPayment.companyName || '—'}</strong> (ID: #{selectedPayment.companyId})
              </Descriptions.Item>
              <Descriptions.Item label="Chủ sở hữu (Owner)">
                {selectedPayment.ownerName || '—'} ({selectedPayment.ownerEmail || '—'})
              </Descriptions.Item>
              <Descriptions.Item label="Gói dịch vụ">
                <Tag color="geekblue">{selectedPayment.planName || '—'}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Thời gian tạo đơn">
                {selectedPayment.createdAt
                  ? new Date(selectedPayment.createdAt).toLocaleString('vi-VN')
                  : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Thời gian thanh toán">
                {selectedPayment.paidAt
                  ? new Date(selectedPayment.paidAt).toLocaleString('vi-VN')
                  : 'Chưa thanh toán'}
              </Descriptions.Item>
            </Descriptions>

            {selectedPayment.status === 'PENDING' && (
              <>
                <Divider />
                <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
                  <Popconfirm
                    title="Hủy đơn giao dịch này?"
                    onConfirm={() => handleCancelManual(selectedPayment)}
                    okText="Hủy đơn"
                    cancelText="Đóng"
                    okButtonProps={{ danger: true }}
                  >
                    <Button danger loading={actionLoadingId === selectedPayment.id}>
                      Hủy Giao Dịch
                    </Button>
                  </Popconfirm>

                  <Popconfirm
                    title="Xác nhận đã nhận được tiền?"
                    description="Hệ thống sẽ kích hoạt/gia hạn gói cước cho công ty này."
                    onConfirm={() => handleConfirmManual(selectedPayment)}
                    okText="Xác nhận thành công"
                    cancelText="Hủy"
                  >
                    <Button
                      type="primary"
                      icon={<CheckCircleOutlined />}
                      loading={actionLoadingId === selectedPayment.id}
                    >
                      Duyệt Thanh Toán Thủ Công
                    </Button>
                  </Popconfirm>
                </Space>
              </>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
};

