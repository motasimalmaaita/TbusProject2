import api from "./client";

const pad2 = (n) => String(n).padStart(2, "0");

function mapApiTrip(t) {
  const dt = new Date(t.scheduleTime);
  const date = `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
  const time = `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;

  return {
    id: t.id,
    tripId: t.id,
    driverId: t.driverId,
    busId: t.busId,
    busNumber: "Bus " + t.busId,        // مؤقت
    route: "Route " + t.busId,          // مؤقت
    date,
    time,
    status:
      t.status === "Cancelled"
        ? "Cancelled"
        : t.status === "Completed"
        ? "Completed"
        : t.status === "InProgress"
        ? "In Progress"
        : "Not Started",
  };
}

/**
 * GET real driver trips from backend
 */

export const getDriverTrips = async (driverId) => {
  const res = await api.get(`/api/Trip/Get:DriverTrips(driverId)?driverId=${driverId}`);
  return res.data;
};

  


