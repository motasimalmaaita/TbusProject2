using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.Entities;

namespace TBus.Core.DTO.ReservationDto
{
    public class ReserveSeatDto
    {
        public int SeatNumber { get; set; }
        public string Status { get; set; } = "Pending";

        public int TripId { get; set; }

        public int StudentId { get; set; }
    }
}
