using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TBus.Core.Entities
{
    public class Driver: User
    {
        public ICollection<Trip>? AssignedTrips { get; set; }
    }
}
