import axiosInstance from './axiosInstance';

export const getDoorQr = async () => {
  const { data } = await axiosInstance.get('/attendance/door-qr');
  return data;
};

export const scanAttendance = async ({ qrToken, lat, lng }) => {
  const { data } = await axiosInstance.post('/attendance/scan', { qrToken, lat, lng });
  return data;
};

export const markManualAttendance = async (userId) => {
  const { data } = await axiosInstance.post('/attendance/manual', { userId });
  return data;
};

export const getMyAttendance = async () => {
  const { data } = await axiosInstance.get('/attendance/my');
  return data;
};

export const getAllAttendance = async () => {
  const { data } = await axiosInstance.get('/attendance');
  return data;
};
