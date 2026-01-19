using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TBus.Core.Entities
{
    public class StudentVote
    {
        public int Id { get; set; }

        public int StudentId { get; set; }
        public Student Student { get; set; } = null!;

        public int PollId { get; set; }
        public Poll Poll { get; set; } = null!;

        public int OptionId { get; set; }
        public Option Option { get; set; } = null!;

        public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    }
}
