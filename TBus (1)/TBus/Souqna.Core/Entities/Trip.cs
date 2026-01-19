using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TBus.Core.Entities
{
    public class Trip
    {
        public int Id { get; set; }
        public DateTime ScheduleTime { get; set; }
        public string Status { get; set; } = "";

        public int BusId { get; set; }
        public Bus Bus { get; set; } = null!;

        public bool IsReservationOpen { get; set; }
        public int DriverId { get; set; }
        public Driver Driver { get; set; } = null!;

        public ICollection<Reservation>? Reservations { get; set; }
    }
}
