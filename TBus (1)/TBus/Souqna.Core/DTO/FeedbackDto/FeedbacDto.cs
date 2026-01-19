using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TBus.Core.DTO.FeedbackDto
{
    public class FeedbacDto
    {
        public int Id { get; set; }
        public int Rating { get; set; }
        public string Comment { get; set; } = "";

        public int StudentId { get; set; }
    }
}
