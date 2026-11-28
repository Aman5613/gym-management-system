import axiosInstance from './axiosInstance';

export const getUsers = async (params = {}) => {
  const { data } = await axiosInstance.get('/users', { params });
  return data;
};

export const getTrainers = async () => {
  const { data } = await axiosInstance.get('/users/trainers');
  return data;
};

export const getMyMembers = async () => {
  const { data } = await axiosInstance.get('/users/my-members');
  return data;
};

export const createUser = async (payload) => {
  const { data } = await axiosInstance.post('/users', payload);
  return data;
};

export const toggleUserStatus = async (id) => {
  const { data } = await axiosInstance.patch(`/users/${id}/status`);
  return data;
};

export const assignTrainer = async (id, trainerId) => {
  const { data } = await axiosInstance.patch(`/users/${id}/assign-trainer`, { trainerId });
  return data;
};
