using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.Entities;

namespace TBus.Core.DTO.PollDto
{
    public class StudentVoteDto
    {
        public int Id { get; set; }

        public int StudentId { get; set; }

        public int PollId { get; set; }

        public int OptionId { get; set; }

        public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    }
}
