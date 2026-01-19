const translations = {
  ar: {
    // Login
    login: "تسجيل الدخول",
    email: "البريد الإلكتروني الجامعي",
    password: "كلمة المرور",
    loginButton: "تسجيل الدخول",
    loginHelper:
      "* تسجيل الدخول حالياً شكلي فقط، لاحقاً بنربطه مع ASP.NET Web API.",
    title: "T-Bus",
    subtitle: "Smart Bus Management",

    // Common
    welcome: "اهلا وسهلا",
    logout: "تسجيل الخروج",
    english: "English",
    arabic: "العربية",

    // Navigation Titles
    nav_login: "تسجيل الدخول",
    nav_studentHome: "T-Bus (طالب)",
    nav_busSchedule: "جدول الباصات",
    nav_seatReservation: "حجز مقعد",
    nav_busTracking: "تتبع الباص",
    nav_lostItem: "المفقودات",
    nav_suggestions: "الاقتراحات والشكاوى",
    nav_polls: "الاستطلاعات",
    nav_adminDashboard: "لوحة التحكم",
    nav_manageSchedules: "إدارة المواعيد",
    nav_manageReservations: "إدارة الحجوزات",
    nav_manageBuses: "إدارة الباصات",
    nav_createPoll: "إنشاء استطلاع",
    nav_createAnnouncement: "إنشاء إعلان",
    nav_announcements: "الإعلانات",
    nav_manageLostItems: "إدارة المفقودات",
    nav_contactUs: "تواصل معنا",
    nav_driverDashboard: "لوحة تحكم السائق",

    // Student Home
    availableServices: "الخدمات المتاحة",
    busSchedule: "📅 جدول الباصات",
    busScheduleSub: "عرض جميع الجداول والمواعيد",
    seatReservation: "🪑 حجز مقعد",
    seatReservationSub: "احجز مقعدك مسبقاً",
    busTracking: "📍 تتبع الباص",
    busTrackingSub: "تتبع موقع الباص مباشرة",
    lostItems: "🔍 المفقودات",
    lostItemsSub: "الإبلاغ عن أشياء مفقودة",
    feedback: "⭐ التقييمات",
    feedbackSub: "قيم الباص والسائق",
    suggestions: "💬 الاقتراحات والشكاوى",
    suggestionsSub: "شاركنا رأيك",
    polls: "📊 الاستطلاعات",
    pollsSub: "شارك في الاستطلاعات اليومية",
    announcements: "📢 الإعلانات",
    announcementsSub: "آخر الإعلانات والتحديثات",

    // Polls
    pollsTitle: "الاستطلاعات",
    pollsSubtitle: "شارك في الاستطلاعات اليومية",
    dailyPoll: "التصويت اليومي",
    dailyPollQuestion: "هل تود جولات متأخرة؟",
    totalVotes: "إجمالي الأصوات",
    endsAt: "ينتهي في",
    expired: "منتهي",
    voteNote: "💡 ملاحظة: يمكنك التصويت مرة واحدة فقط لكل استطلاع",
    alreadyVoted: "لقد قمت بالتصويت مسبقاً",
    voteThankYou: "شكراً لك",
    voteRecorded: "تم تسجيل صوتك",
    ok: "حسناً",

    // Admin Dashboard
    adminDashboard: "لوحة التحكم",
    manageSystem: "إدارة النظام",
    manageSchedules: "📅 إدارة المواعيد",
    manageSchedulesSub: "تحديد مواعيد الباصات من السبت للخميس",
    manageReservations: "🪑 إدارة الحجوزات",
    manageReservationsSub: "عرض وتنظيم جميع الحجوزات",
    manageBuses: "🚌 إدارة الباصات",
    manageBusesSub: "تحديد السائق وعدد المقاعد لكل باص",
    manageTrips: "إدارة الرحلات",
manageTripsSub: "تنسيق مواعيد الرحلات",
    createPoll: "📊 إنشاء استطلاع",
    createPollSub: "إنشاء استطلاعات جديدة للطلاب",
    announcementsAdmin: "📢 الإعلانات",
    announcementsAdminSub: "إنشاء وإدارة الإعلانات للطلاب",
    lostItemsAdmin: "🔍 المفقودات",
    lostItemsAdminSub: "عرض وإدارة جميع البلاغات عن المفقودات",
    quickStatistics: "إحصائيات سريعة",
    totalReservations: "إجمالي الحجوزات",
    activeBuses: "باصات نشطة",
    todayPolls: "استطلاعات اليوم",
    pendingComplaints: "شكاوى معلقة",
    dailyPollTitle: "التصويت اليومي - هل تود جولات متأخرة؟",
    yes: "نعم",
    no: "لا",
    contact: "📞 تواصل معنا",
    contactUs: "تواصل معنا",

    // Create Poll
    createPollTitle: "إنشاء استطلاع",
    createPollSubtitle: "أنشئ استطلاعاً جديداً للطلاب",
    question: "السؤال *",
    questionPlaceholder: "مثال: هل تفضل إضافة باص إضافي في الصباح؟",
    options: "الخيارات *",
    addOption: "+ إضافة خيار",
    optionPlaceholder: "الخيار",
    endDate: "تاريخ الانتهاء *",
    endDatePlaceholder: "YYYY-MM-DD",
    endDateHelper: "سيتم إغلاق الاستطلاع تلقائياً في هذا التاريخ",
    createButton: "إنشاء الاستطلاع",
    preview: "معاينة الاستطلاع",
    questionPreview: "السؤال سيظهر هنا...",
    endsAtPreview: "ينتهي في",
    maxOptions: "الحد الأقصى 5 خيارات",
    minOptions: "يجب أن يكون هناك خياران على الأقل",
    enterQuestion: "الرجاء إدخال السؤال",
    enterMinOptions: "الرجاء إدخال خيارين على الأقل",
    enterEndDate: "الرجاء تحديد تاريخ انتهاء الاستطلاع",
    success: "نجح",
    pollCreated: "تم إنشاء الاستطلاع بنجاح",
  },
  en: {
    // Login
    login: "Login",
    email: "University Email",
    password: "Password",
    loginButton: "Login",
    loginHelper:
      "* Login is currently for display only, will be connected to ASP.NET Web API later.",
    title: "T-Bus",
    subtitle: "Smart Bus Management",

    welcome: "Welcome",
    logout: "Logout",
    english: "English",
    arabic: "العربية",

    // Navigation Titles
    nav_login: "T-Bus Login",
    nav_studentHome: "T-Bus (Student)",
    nav_busSchedule: "Bus Schedule",
    nav_seatReservation: "Seat Reservation",
    nav_busTracking: "Bus Tracking",
    nav_lostItem: "Lost Items",
    nav_suggestions: "Suggestions & Complaints",
    nav_polls: "Polls",
    nav_adminDashboard: "Admin Dashboard",
    nav_manageSchedules: "Manage Schedules",
    nav_manageReservations: "Manage Reservations",
    nav_manageBuses: "Manage Buses",
    nav_createPoll: "Create Poll",
    nav_createAnnouncement: "Create Announcement",
    nav_announcements: "Announcements",
    nav_manageLostItems: "Manage Lost Items",
    nav_contactUs: "Contact Us",
    nav_driverDashboard: "Driver Dashboard",

    // Student Home
    availableServices: "Available Services",
    busSchedule: "📅 Bus Schedule",
    busScheduleSub: "View all schedules and times",
    seatReservation: "🪑 Seat Reservation",
    seatReservationSub: "Reserve your seat in advance",
    busTracking: "📍 Bus Tracking",
    busTrackingSub: "Track bus location in real-time",
    lostItems: "🔍 Lost Items",
    lostItemsSub: "Report lost items",
    feedback: "⭐ Ratings",
    feedbackSub: "Rate bus and driver",
    suggestions: "💬 Suggestions & Complaints",
    suggestionsSub: "Share your opinion",
    polls: "📊 Polls",
    pollsSub: "Participate in daily polls",
    announcements: "📢 Announcements",
    announcementsSub: "Latest announcements and updates",

    // Polls
    pollsTitle: "Polls",
    pollsSubtitle: "Participate in daily polls",
    dailyPoll: "Daily Poll",
    dailyPollQuestion: "Do you want late trips?",
    totalVotes: "Total Votes",
    endsAt: "Ends at",
    expired: "Expired",
    voteNote: "💡 Note: You can vote only once per poll",
    alreadyVoted: "You have already voted",
    voteThankYou: "Thank you",
    voteRecorded: "Your vote has been recorded",
    ok: "OK",

    // Admin Dashboard
    adminDashboard: "Dashboard",
    manageSystem: "System Management",
    manageSchedules: "📅 Manage Schedules",
    manageSchedulesSub: "Set bus schedules from Saturday to Thursday",
    manageReservations: "🪑 Manage Reservations",
    manageReservationsSub: "View and organize all reservations",
    manageBuses: "🚌 Manage Buses",
    manageBusesSub: "Assign driver and seat count for each bus",
    manageTrips: "Manage Trips",
manageTripsSub: "Schedule and organize trips",

    createPoll: "📊 Create Poll",
    createPollSub: "Create new polls for students",
    announcementsAdmin: "📢 Announcements",
    announcementsAdminSub: "Create and manage announcements for students",
    lostItemsAdmin: "🔍 Lost Items",
    lostItemsAdminSub: "View and manage all lost item reports",
    quickStatistics: "Quick Statistics",
    totalReservations: "Total Reservations",
    activeBuses: "Active Buses",
    todayPolls: "Today's Polls",
    pendingComplaints: "Pending Complaints",
    dailyPollTitle: "Daily Poll - Do you want late trips?",
    yes: "Yes",
    no: "No",
    contact: "📞 Contact",
    contactUs: "Contact Us",

    // Create Poll
    createPollTitle: "Create Poll",
    createPollSubtitle: "Create a new poll for students",
    question: "Question *",
    questionPlaceholder: "Example: Do you prefer an extra bus in the morning?",
    options: "Options *",
    addOption: "+ Add Option",
    optionPlaceholder: "Option",
    endDate: "End Date *",
    endDatePlaceholder: "YYYY-MM-DD",
    endDateHelper: "The poll will be automatically closed on this date",
    createButton: "Create Poll",
    preview: "Poll Preview",
    questionPreview: "Question will appear here...",
    endsAtPreview: "Ends at",
    maxOptions: "Maximum 5 options",
    minOptions: "At least 2 options required",
    enterQuestion: "Please enter the question",
    enterMinOptions: "Please enter at least 2 options",
    enterEndDate: "Please set the poll end date",
    success: "Success",
    pollCreated: "Poll created successfully",
  },
};

let currentLanguage = "ar";

export { translations };

export const setLanguage = (lang) => {
  if (translations[lang]) {
    currentLanguage = lang;
  }
};

export const getLanguage = () => {
  return currentLanguage;
};

export const t = (key, lang = null) => {
  const languageToUse = lang || currentLanguage;
  return translations[languageToUse]?.[key] || key;
};

export const getCurrentLanguage = () => currentLanguage;
