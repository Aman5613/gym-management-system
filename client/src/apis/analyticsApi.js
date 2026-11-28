import axiosInstance from './axiosInstance';

export const getAdminAnalytics = async () => {
  const { data } = await axiosInstance.get('/analytics/admin');
  return data;
};

export const getMemberAnalytics = async () => {
  const { data } = await axiosInstance.get('/analytics/member');
  return data;
};
