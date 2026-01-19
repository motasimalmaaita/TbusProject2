using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.Entities;

namespace TBus.Core.DTO.DtoBuse
{
    public class LatestLocationDto
    {
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
        public double? Speed { get; set; }
        public DateTime? LastGpsUpdate { get; set; }

    }
}
