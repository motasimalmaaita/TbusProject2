using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TBus.Core.Entities
{
    public class Admin: User
    {
        public ICollection<Poll>? Polls { get; set; }

    }
}
