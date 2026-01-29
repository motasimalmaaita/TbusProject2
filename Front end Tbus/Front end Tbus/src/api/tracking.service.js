// src/api/tracking.service.js
import api from "./client";


function extractError(err) {
  const status = err?.response?.status;
  const data = err?.response?.data;

  if (status === 401) return "انتهت صلاحية التوكن. اعملي تسجيل دخول من جديد.";
  if (status === 403) return "ما عندك صلاحية لتنفيذ هذه العملية.";

  return (
    data?.message ||
    data?.title ||
    (typeof data === "string" ? data : "") ||
    err?.message ||
    "حدث خطأ غير متوقع"
  );
}

const toNum = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const pickLat = (x) => toNum(x?.latitude ?? x?.Latitude ?? x?.lat ?? x?.Lat);
const pickLng = (x) => toNum(x?.longitude ?? x?.Longitude ?? x?.lng ?? x?.Lng);
const pickTime = (x) => x?.timestamp ?? x?.Timestamp ?? x?.lastGpsUpdate ?? x?.LastGpsUpdate ?? null;


export const getBusLocation = async (busId) => {
  try {
    const id = Number(busId);
    if (!id) throw new Error("busId is missing");

    const res = await api.get("/api/Tracking/Get:LatestLocation(busId)", {
      params: { busId: id },
    });

    const data = res?.data ?? res;

    return {
      busId: id,
      latitude: pickLat(data),
      longitude: pickLng(data),
      timestamp: pickTime(data),
      speed: data?.speed ?? data?.Speed ?? null,
      lastGpsUpdate: data?.lastGpsUpdate ?? data?.LastGpsUpdate ?? pickTime(data),
      raw: data, 
    };
  } catch (err) {
    throw new Error(extractError(err));
  }
};


export const sendLocationUpdate = async (
  tripId,
  latitude,
  longitude,
  timestamp,
  driverId = null
) => {
  try {
    const payload = {
      tripId,
      driverId,
      latitude,
      longitude,
      timestamp,
    };

   
    console.log("📍 Location Update (no API endpoint configured):", payload);
    return { success: true, message: "Location update logged (fallback)" };
  } catch (err) {
    throw new Error(extractError(err));
  }
};
