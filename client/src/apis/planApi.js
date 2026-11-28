import axiosInstance from './axiosInstance';

export const getMyPlans = async () => {
  const { data } = await axiosInstance.get('/plans/my');
  return data;
};

export const getTrainerPlans = async () => {
  const { data } = await axiosInstance.get('/plans/trainer');
  return data;
};

export const createPlan = async (payload) => {
  const { data } = await axiosInstance.post('/plans', payload);
  return data;
};

export const deletePlan = async (id) => {
  const { data } = await axiosInstance.delete(`/plans/${id}`);
  return data;
};
