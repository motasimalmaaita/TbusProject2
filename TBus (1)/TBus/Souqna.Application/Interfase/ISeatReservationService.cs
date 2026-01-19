using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.DTO.ReservationDto;
using TBus.Core.Entities;

namespace TBus.Application.Interfase
{
    public interface ISeatReservationService
    {
        Task<bool> ReserveSeatAsync(ReserveSeatDto reservation);   // حجز مقعد
        Task<bool> ChangeSeatAsync(int reservationId, int newSeatNumber); // تعديل مقعد
        Task<bool> CancelReservationAsync(int reservationId);                // حذف الحجز
        Task<IEnumerable<int>> GetAvailableSeatsAsync(int scheduleId);// جلب المقاعد المتاحة
        Task<bool> IsSeatAvailableAsync(int scheduleId, int seatNumber);// فحص توفر مقعد
        Task<int> GetBusSeatCapacityAsync(int scheduleId); // عدد المقاعد الكلي للباص
        Task<IEnumerable<Reservation>> GetStudentReservationsAsync(int studentId); // حجوزات الطالب
        Task<IEnumerable<Reservation>> GetAllReservationsByTripAsync(int tripId); // حجوزات الخاصه بلرحيله اخر تحديث

        Task<bool> CanReserveAsync(int studentId, int scheduleId);//no implement

    }
}
