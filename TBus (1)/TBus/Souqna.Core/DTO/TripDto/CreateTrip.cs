using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.Entities;

namespace TBus.Core.DTO.TripDto
{
    public  class CreateTrip
    {
        public int Id { get; set; }
        public DateTime ScheduleTime { get; set; }
        public string Status { get; set; } = "";

        public int BusId { get; set; }
        public bool IsReservationOpen { get; set; }

        public int DriverId { get; set; }

    }
}
