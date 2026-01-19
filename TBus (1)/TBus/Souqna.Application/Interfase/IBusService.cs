using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.DTO.DtoBuse;
using TBus.Core.Entities;

namespace TBus.Application.Interfase
{
    public  interface IBusService
    {
        Task AddBusAsync(AddBusDto bus);
        Task<bool> UpdateBusAsync(AddBusDto bus,int id);
        Task<bool> DeleteBusAsync(int id);

        Task<Bus?> GetBusByIdAsync(int id);
        Task<IEnumerable<AddBusDto>> GetAllBusesAsync();

        // ====== Trips / Schedule ======
        Task<IEnumerable<Trip>> GetBusTripsAsync(int busId);
        Task<bool> AssignTripToBusAsync(int busId, int tripId);

        // ====== Bus Status ======
       // Task<bool> SetBusActiveStatusAsync(int busId, bool isActive);

        // ====== Utilities ======
        Task<bool> BusExistsAsync(int busId);
        Task<int> GetBusSeatCapacityAsync(int busId);



    }
}
