import axiosInstance from './axiosInstance';

export const getPackages = async (activeOnly = false) => {
  const { data } = await axiosInstance.get('/packages', {
    params: activeOnly ? { activeOnly: true } : {},
  });
  return data;
};

export const createPackage = async (payload) => {
  const { data } = await axiosInstance.post('/packages', payload);
  return data;
};

export const updatePackage = async (id, payload) => {
  const { data } = await axiosInstance.put(`/packages/${id}`, payload);
  return data;
};

export const togglePackage = async (id) => {
  const { data } = await axiosInstance.patch(`/packages/${id}/toggle`);
  return data;
};

export const deletePackage = async (id) => {
  const { data } = await axiosInstance.delete(`/packages/${id}`);
  return data;
};
