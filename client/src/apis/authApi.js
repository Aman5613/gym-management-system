import axiosInstance from './axiosInstance';

export const register = async (payload) => {
  const { data } = await axiosInstance.post('/auth/register', payload);
  return data;
};

export const login = async (payload) => {
  const { data } = await axiosInstance.post('/auth/login', payload);
  return data;
};

export const googleLogin = async (credential) => {
  const { data } = await axiosInstance.post('/auth/google', { credential });
  return data;
};

export const completeProfile = async (payload) => {
  const { data } = await axiosInstance.post('/auth/complete-profile', payload);
  return data;
};

export const getMe = async () => {
  const { data } = await axiosInstance.get('/auth/me');
  return data;
};

export const updateProfile = async (payload) => {
  const { data } = await axiosInstance.put('/auth/profile', payload);
  return data;
};

export const updatePassword = async (payload) => {
  const { data } = await axiosInstance.put('/auth/password', payload);
  return data;
};

export const getMyReferrals = async () => {
  const { data } = await axiosInstance.get('/auth/referrals');
  return data;
};
