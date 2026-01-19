using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TBus.Core.Entities
{
    public class Student: User
    {
        public ICollection<Reservation>? Reservations { get; set; }
        public ICollection<Feedback>? Feedbacks { get; set; }
        public ICollection<LostItem>? LostItems { get; set; }
        public ICollection<StudentVote>? Votes { get; set; }

    }
}
