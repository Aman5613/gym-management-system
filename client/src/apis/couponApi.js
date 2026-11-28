import axiosInstance from './axiosInstance';

export const getCoupons = async () => {
  const { data } = await axiosInstance.get('/coupons');
  return data;
};

export const createCoupon = async (payload) => {
  const { data } = await axiosInstance.post('/coupons', payload);
  return data;
};

export const updateCoupon = async (id, payload) => {
  const { data } = await axiosInstance.put(`/coupons/${id}`, payload);
  return data;
};

export const toggleCoupon = async (id) => {
  const { data } = await axiosInstance.patch(`/coupons/${id}/toggle`);
  return data;
};

export const deleteCoupon = async (id) => {
  const { data } = await axiosInstance.delete(`/coupons/${id}`);
  return data;
};

export const validateCoupon = async (payload) => {
  const { data } = await axiosInstance.post('/coupons/validate', payload);
  return data;
};
