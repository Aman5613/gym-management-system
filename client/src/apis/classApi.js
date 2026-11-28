import axiosInstance from './axiosInstance';

export const getClasses = async () => {
  const { data } = await axiosInstance.get('/classes');
  return data;
};

export const createClass = async (payload) => {
  const { data } = await axiosInstance.post('/classes', payload);
  return data;
};

export const deleteClass = async (id) => {
  const { data } = await axiosInstance.delete(`/classes/${id}`);
  return data;
};

export const bookClass = async (id) => {
  const { data } = await axiosInstance.post(`/classes/${id}/book`);
  return data;
};

export const cancelBooking = async (id) => {
  const { data } = await axiosInstance.post(`/classes/${id}/cancel`);
  return data;
};
