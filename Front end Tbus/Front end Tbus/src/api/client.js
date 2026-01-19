// src/api/client.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";

const api = axios.create({
  // ✅ مهم: بدون /Api حتى ما يصير /Api/api
  baseURL: "http://localhost:5155",
  headers: { "Content-Type": "application/json" },
});

let authToken = null;

async function readTokenFromStorage() {
  const t1 = await AsyncStorage.getItem("@token");
  if (t1) return t1;

  const t2 = await AsyncStorage.getItem("token");
  if (t2) {
    await AsyncStorage.setItem("@token", t2);
    return t2;
  }

  return null;
}

export const setAuthToken = async (token) => {
  authToken = token;

  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
    await AsyncStorage.setItem("@token", token);
    await AsyncStorage.setItem("token", token);
  } else {
    delete api.defaults.headers.common.Authorization;
    await AsyncStorage.removeItem("@token");
    await AsyncStorage.removeItem("token");
  }
};

export const loadAuthToken = async () => {
  const token = await readTokenFromStorage();
  if (token) {
    authToken = token;
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  }
  return token;
};


function safeAtob(str) {
  try {
    // web
    if (typeof atob === "function") return atob(str);
  } catch {}
  try {
    // RN fallback
    return Buffer.from(str, "base64").toString("binary");
  } catch {
    return null;
  }
}

function base64UrlDecode(str) {
  try {
    const pad = "=".repeat((4 - (str.length % 4)) % 4);
    const base64 = (str + pad).replace(/-/g, "+").replace(/_/g, "/");
    const json = safeAtob(base64);
    return json;
  } catch {
    return null;
  }
}

export function isTokenExpired(token) {
  try {
    if (!token) return true;
    const parts = String(token).split(".");
    if (parts.length !== 3) return false;
    const payloadStr = base64UrlDecode(parts[1]);
    if (!payloadStr) return false;

    const payload = JSON.parse(payloadStr);
    const exp = Number(payload?.exp);
    if (!Number.isFinite(exp)) return false;

    const now = Math.floor(Date.now() / 1000);
    return exp <= now + 30;
  } catch {
    return false;
  }
}


api.interceptors.request.use(async (config) => {
  const url = config?.url || "";

  // ✅ token attach
  const hasAuth =
    config.headers?.Authorization || api.defaults.headers.common.Authorization;

  if (!hasAuth) {
    const token = authToken || (await readTokenFromStorage());
    if (token) {
      authToken = token;
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
      api.defaults.headers.common.Authorization = `Bearer ${token}`;
    }
  }


  if (/^https?:\/\//i.test(url)) return config;

  const cleaned = url.startsWith("/") ? url : `/${url}`;

  if (cleaned.startsWith("/api/") || cleaned.startsWith("/Api/")) {
    config.url = cleaned;
    return config;
  }

  config.url = `/api${cleaned}`;
  return config;
});


api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const status = err?.response?.status;

    if (status === 401) {
      //await setAuthToken(null);
     // await AsyncStorage.removeItem("role");
      //await AsyncStorage.removeItem("user");
    }

    return Promise.reject(err);
  }
);

export default api;
