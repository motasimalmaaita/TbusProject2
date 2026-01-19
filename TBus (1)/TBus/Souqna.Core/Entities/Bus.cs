using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TBus.Core.Entities
{
    public class Bus
    {
        public int Id { get; set; }
        public string BusNumber { get; set; } = "";
        public string Route { get; set; } = "";
        public string? CurrentLocation { get; set; }
        public int Capacity { get; set; }
        public int AvailableSeats { get; set; }
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
        public double? Speed { get; set; }
        public DateTime? LastGpsUpdate { get; set; }

        public ICollection<Trip>? Trips { get; set; }
    }
}
