using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TBus.Core.DTO.PollDto
{
    public class GetOption
    {
        public int Id { get; set; }
        public string Text { get; set; } = "";
        public int VoteCount { get; set; }
    }
}
