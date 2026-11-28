import axiosInstance from './axiosInstance';

export const getPublicHome = async () => {
  const { data } = await axiosInstance.get('/public/home');
  return data;
};
