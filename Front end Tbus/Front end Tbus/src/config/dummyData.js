export const weeklySchedule = {
  saturday: ["07:00", "08:00", "09:00", "10:00"],
  sunday: ["07:00", "08:00", "09:00", "10:00"],
  monday: ["07:00", "08:00", "09:00", "10:00"],
  tuesday: ["07:00", "08:00", "09:00", "10:00"],
  wednesday: ["07:00", "08:00", "09:00", "10:00"],
  thursday: ["07:00", "08:00", "09:00", "10:00"],
};

export const dummySchedules = [
  {
    id: "1",
    route: "Zarqa → JUST",
    time: "07:00 AM",
    busNumber: "Bus 12",
    availableSeats: 10,
    totalSeats: 40,
    driver: "Ahmad Ali",
  },
];

export const dummyPolls = [
  {
    id: "1",
    question: "Do you prefer an extra bus at 9:00 AM during exams?",
    options: ["Yes", "No"],
    votes: { Yes: 45, No: 12 },
    isActive: true,
    endDate: "2025-06-30",
  },
  {
    id: "2",
    question: "Should we add a Saturday bus service?",
    options: ["Yes", "No", "Maybe"],
    votes: { Yes: 30, No: 15, Maybe: 8 },
    isActive: true,
    endDate: "2025-07-05",
  },
];

export const dummyNotifications = [
  {
    id: "1",
    title: "Delay Notice",
    body: "Bus 12 (Zarqa → JUST) is delayed 10 minutes due to traffic.",
    time: "07:15 AM",
    type: "delay",
  },
  {
    id: "2",
    title: "Bus Almost Full",
    body: "Bus 7 (Irbid → JUST) has only 3 seats remaining!",
    time: "07:45 AM",
    type: "alert",
  },
  {
    id: "3",
    title: "Schedule Update",
    body: "New bus added at 9:00 AM for Zarqa route.",
    time: "Yesterday",
    type: "update",
  },
];

export const dummyLostItems = [
  {
    id: "1",
    item: "Black Backpack",
    description: "Lost on Bus 12, Zarqa route",
    date: "2025-06-15",
    status: "Found",
    busNumber: "Bus 12",
    phoneNumber: "0791234567",
  },
  {
    id: "2",
    item: "Blue Water Bottle",
    description: "Lost on Bus 7, Irbid route",
    date: "2025-06-20",
    status: "Searching",
    busNumber: "Bus 7",
    phoneNumber: "0797654321",
  },
  {
    id: "3",
    item: "Red Wallet",
    description: "Lost wallet with ID card inside",
    date: "2025-06-22",
    status: "Searching",
    busNumber: "لا أعلم",
    phoneNumber: "0781234567",
  },
];

export const dummyBuses = [
  {
    id: "1",
    busNumber: "Bus 12",
    route: "Zarqa → JUST",
    currentLocation: { lat: 32.0853, lng: 36.0956 },
    status: "On Route",
    nextStop: "Irbid Station",
    estimatedArrival: "5 min",
  },
  {
    id: "2",
    busNumber: "Bus 7",
    route: "Zarqa → JUST",
    currentLocation: { lat: 32.5556, lng: 35.85 },
    status: "On Route",
    nextStop: "Irbid Station",
    estimatedArrival: "10 min",
  },
];
