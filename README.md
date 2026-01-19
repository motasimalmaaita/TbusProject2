# T-Bus (JUST) — Setup & Run Guide (Frontend + Backend + Database)

This README explains how to run the project from scratch on a new machine.

---

## 1) Requirements (Install These First)

### A) Backend
- Windows 10/11
- Visual Studio 2022 (Community is fine)
- .NET SDK 8.0

### B) Database
- SQL Server Express (SQLEXPRESS) **or** SQL Server Developer/Standard
- SQL Server Management Studio (SSMS)

### C) Frontend (Mobile App)
- Node.js (LTS recommended)
- Expo Go app on your phone (Android/iOS)  
  OR Android Studio Emulator

---

## 2) Project Structure

- Backend Solution: `TBus/TBus1.sln`
- API Project: `TBus/TBusApi`
- Database Backup: `TBus (1).bak`
- Frontend Folder: `Front end Tbus/Front end Tbus`

---

## 3) Database Setup (Restore .bak)

1. Install SQL Server + SSMS.
2. Open SSMS and connect to your SQL Server instance:
   - If using Express: `localhost\SQLEXPRESS`

3. Restore database from backup:
   - Right click **Databases** → **Restore Database**
   - Source: **Device** → choose `TBus (1).bak`
   - Restore as database name: **TBus**
   - Click **OK**

✅ After restore, you should have a database named: `TBus`

---

## 4) Backend Setup (ASP.NET Core API)

### A) Open the Solution
1. Open Visual Studio
2. Open: `TBus/TBus1.sln`
3. Set startup project to: `TBusApi`

### B) Check Connection String
In: `TBusApi/appsettings.json`

Default:
```json
"ConnectionStrings": {
  "TBusConnection": "Server=localhost\\SQLEXPRESS;Database=TBus;Trusted_Connection=True;TrustServerCertificate=True;"
}
