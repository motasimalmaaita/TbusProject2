// src/api/trip.service.js
import api from "./client";

/** استخراج رسالة الخطأ بشكل موحد */
function extractError(err) {
  const data = err?.response?.data;
  return (
    data?.message ||
    data?.title ||
    (typeof data === "string" ? data : "") ||
    err?.message ||
    "Something went wrong"
  );
}

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** ✅ Trip id حسب Swagger هو id */
export const pickTripId = (obj) =>
  toInt(
    obj?.id ??
      obj?.Id ??
      obj?.tripId ??
      obj?.TripId ??
      obj?.tripID ??
      obj?.TripID ??
      obj?.Trip_Id ??
      obj?.trip_id ??
      obj?.tripNo ??
      obj?.TripNo ??
      obj?.tripNumber ??
      obj?.TripNumber ??
      0
  );

const asArray = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.Data)) return res.Data;
  if (Array.isArray(res?.result)) return res.result;
  if (Array.isArray(res?.Result)) return res.Result;

  // أحياناً يرجع { data: [...] } داخل data
  if (Array.isArray(res?.data?.data)) return res.data.data;

  return [];
};

/** ====== GET: All Trips ====== */
export const getAllTrips = async () => {
  try {
    const res = await api.get("/api/Trip/GetAll Trips"); // ✅ فيه مسافة
    return asArray(res?.data ?? res);
  } catch (err) {
    throw new Error(extractError(err));
  }
};

/** ====== GET: Trip By Id ====== */
export const getTripById = async (id) => {
  try {
    const res = await api.get("/api/Trip/Get:TripBy(Id)", {
      params: { id: toInt(id) },
    });
    return res?.data ?? null;
  } catch (err) {
    throw new Error(extractError(err));
  }
};

/** ====== GET: Driver Trips ====== */
export const getDriverTrips = async (driverID) => {
  try {
    const res = await api.get("/api/Trip/Get:DriverTrips(driverID)", {
      params: { driverID: toInt(driverID) },
    });
    return asArray(res?.data ?? res);
  } catch (err) {
    throw new Error(extractError(err));
  }
};

/** ✅ ضمان صيغة الوقت للباك: yyyy-mm-ddTHH:MM:ss */
const normalizeDateTime = (s) => {
  const v = String(s ?? "").trim();
  if (!v) return "";
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return `${v}:00`;
  return v;
};

/** ✅ body الصح حسب Swagger */
const buildTripPayload = (trip) => {
  const scheduleTime = normalizeDateTime(
    trip?.scheduleTime ??
      trip?.ScheduleTime ??
      trip?.tripTime ??
      trip?.TripTime ??
      ""
  );

  const payload = {
    id: pickTripId(trip) || 0,
    scheduleTime,
    status: String(trip?.status ?? trip?.Status ?? "Scheduled").trim(),
    busId: toInt(trip?.busId ?? trip?.BusId ?? trip?.busID ?? trip?.BusID),
    driverId: toInt(trip?.driverId ?? trip?.DriverId ?? trip?.driverID ?? trip?.DriverID),
  };

  if (!payload.scheduleTime) delete payload.scheduleTime;
  return payload;
};

/** ====== POST: Create Trip ====== */
export const createTrip = async (trip) => {
  try {
    const payload = buildTripPayload(trip);
    payload.id = 0;
    const res = await api.post("/api/Trip/CreateTrip", payload);
    return res?.data ?? true;
  } catch (err) {
    throw new Error(extractError(err));
  }
};

/** ====== PUT: Edit Trip ====== */
export const editTrip = async (trip) => {
  try {
    const payload = buildTripPayload(trip);
    const id = pickTripId(trip);
    if (!id) throw new Error("id is missing");
    payload.id = id;

    const res = await api.put("/api/Trip/Edit:TripAsync", payload);
    return res?.data ?? true;
  } catch (err) {
    throw new Error(extractError(err));
  }
};

/** ====== PUT: Cancel Trip ====== */
export const cancelTrip = async (tripId) => {
  try {
    const id = toInt(tripId);
    if (!id) throw new Error("tripId is missing");

    const res = await api.put("/api/Trip/CancelTrip( tripId)", null, {
      params: { tripId: id },
    });

    return res?.data ?? true;
  } catch (err) {
    throw new Error(extractError(err));
  }
};
