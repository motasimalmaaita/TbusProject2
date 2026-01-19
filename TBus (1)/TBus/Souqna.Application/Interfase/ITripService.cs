using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.DTO.TripDto;
using TBus.Core.Entities;

namespace TBus.Application.Interfase
{
    public interface ITripService
    {
        Task<IEnumerable<CreateTrip>> GetAllTripsAsync();
        Task<CreateTrip?> GetTripByIdAsync(int id);
        Task<bool> CreateTripAsync(CreateTrip trip);
        Task<bool> UpdateTripAsync(int id, CreateTrip trip);
        Task<bool> DeleteTripAsync(int id);//نادر
        Task<bool> AssignDriverAsync(int tripId, int driverId);
        Task<IEnumerable<CreateTrip>> GetDriverTripsAsync(int driverId);//للسايق مهمه 
        Task<bool> OpenReservationAsync(int scheduleId);
        Task<bool> CloseReservationAsync(int scheduleId);

    }
}
