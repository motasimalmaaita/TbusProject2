using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TBus.Core.Entities
{
    public class Poll
    {
        public int Id { get; set; }
        public string Question { get; set; } = "";
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public bool IsClosed { get; set; }

        public int AdminId { get; set; }
        public Admin Admin { get; set; } = null!;

        public ICollection<Option>? Options { get; set; }
    }
}
