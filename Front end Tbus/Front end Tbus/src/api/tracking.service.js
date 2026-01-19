// src/api/tracking.service.js
import api from "./client";

/**
 * Helpers
 */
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

/**
 * ✅ GET latest location by busId
 * Swagger عندك:
 * GET /api/Tracking/Get:LatestLocation(busId)?busId=4
 */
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
      raw: data, // مفيد للتشخيص، ما رح يضر أي شاشة
    };
  } catch (err) {
    throw new Error(extractError(err));
  }
};

/**
 * ✅ إرسال تحديث موقع (اختياري)
 * ملاحظة: أنتِ ما عرضتي endpoint للإرسال بالـ swagger.
 * لذلك رح نخليه "آمن":
 * - إذا عندك endpoint لاحقاً عدّليه
 * - حالياً ما بكسر أي شاشة وبيرجع success مثل كودك القديم
 */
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

    // 👇 إذا عندكم Endpoint حقيقي للإرسال (مثال):
    // await api.post("/api/Tracking/UpdateLocation", payload);
    // return { success: true, message: "Location sent" };

    // ✅ fallback آمن (مثل القديم) حتى ما نخرب أي شيء
    console.log("📍 Location Update (no API endpoint configured):", payload);
    return { success: true, message: "Location update logged (fallback)" };
  } catch (err) {
    throw new Error(extractError(err));
  }
};
