import axiosInstance from './axiosInstance';

export const previewCheckout = async (payload) => {
  const { data } = await axiosInstance.post('/checkout/preview', payload);
  return data;
};

export const initiateCheckout = async (payload) => {
  const { data } = await axiosInstance.post('/checkout/initiate', payload);
  return data;
};

export const submitPaymentProof = async (paymentId, formData) => {
  const { data } = await axiosInstance.post(`/checkout/submit-proof/${paymentId}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return data;
};

export const createAdminWalkin = async (payload) => {
  const { data } = await axiosInstance.post('/checkout/admin-walkin', payload);
  return data;
};

export const confirmAdminWalkin = async (paymentId) => {
  const { data } = await axiosInstance.post(`/checkout/admin-walkin/${paymentId}/confirm`);
  return data;
};

export const getMyPayments = async () => {
  const { data } = await axiosInstance.get('/checkout/my-payments');
  return data;
};

export const getMyWalletTransactions = async () => {
  const { data } = await axiosInstance.get('/checkout/my-wallet-transactions');
  return data;
};

export const getAdminPayments = async (status) => {
  const { data } = await axiosInstance.get('/checkout/admin/payments', {
    params: status && status !== 'all' ? { status } : {},
  });
  return data;
};

export const approvePayment = async (id) => {
  const { data } = await axiosInstance.post(`/checkout/admin/payments/${id}/approve`);
  return data;
};

export const rejectPayment = async (id, reason) => {
  const { data } = await axiosInstance.post(`/checkout/admin/payments/${id}/reject`, { reason });
  return data;
};
