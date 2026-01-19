import api from "./client";

export const getAllTrips = async () => {
  const res = await api.get("/api/Trip/GetAll%20Trips");
  return res.data;
};
