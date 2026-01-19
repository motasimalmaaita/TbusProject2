using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TBus.Core.Entities
{
    public class Option
    {
        public int Id { get; set; }
        public string Text { get; set; } = "";
        public int VoteCount { get; set; }

        public int PollId { get; set; }
        public Poll Poll { get; set; } = null!;
    }
}
