import api from "./api";

export const login = async (email: string, password: string) => {
  const res = await api.post("/Api/AuthService/Login", null, {
  params: { Email: email, Password: password },
});

  return res.data;
};
