using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.DTO.DtoBuse;
using TBus.Core.Entities;

namespace TBus.Application.Interfase
{
   public interface ITrackingService
    {
        Task<bool> ReceiveGpsUpdateAsync(int busId, double latitude, double longitude, double speed, DateTime timestamp);
        Task<LatestLocationDto?> GetLatestLocationAsync(int busId);
        Task<IEnumerable<Bus>> GetLocationHistoryAsync(int tripId);
        Task<bool> IsBusOnlineAsync(int busId);
        Task BroadcastLocationToSubscribersAsync(int busId, Bus location);
    }
}
