using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.Entities;

namespace TBus.Core.DTO.PollDto
{
    public class PollDto
    {
        public int Id { get; set; }
        public string Question { get; set; } = "";
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public bool IsClosed { get; set; }

        public int AdminId { get; set; }

        //public ICollection<Option>? Options { get; set; }
    }
}
