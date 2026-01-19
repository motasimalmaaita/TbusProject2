using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TBus.Core.Entities
{
    public class Complaint
    {
        public int Id { get; set; }
        public int StudentId { get; set; }
        public string Title { get; set; } = "";
        public string Description { get; set; } = "";
        public string? AttachmentUrl { get; set; }

        public string Status { get; set; } = "Pending"; // Pending, Reviewed, Resolved
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    }
}
