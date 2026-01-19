using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TBus.Core.Entities
{
    public class Reservation
    {
        public int Id { get; set; }
        public int SeatNumber { get; set; }
        public string Status { get; set; } = "Pending";

        public int TripId { get; set; }
        public Trip Trip { get; set; } = null!;

        public int StudentId { get; set; }
        public Student Student { get; set; } = null!;
    }
}
