using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TBus.Core.DTO.DtoBuse
{
    public class AddBusDto
    {
        public int Id { get; set; }
        public string BusNumber { get; set; } = "";
        public string Route { get; set; } = "";
        public string? CurrentLocation { get; set; }
        public int Capacity { get; set; }
        public int AvailableSeats { get; set; }

    }
}
