using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.Entities;

namespace TBus.Core.DTO.LostItemDto
{
    public class LostItemDto
    {
        public int Id { get; set; }
        public string Description { get; set; } = "";
        public DateTime DateReported { get; set; } = DateTime.UtcNow;
        public string Status { get; set; } = "Pending";
        public string? adminReply { get; set; } = "";
        public string ?attachmentUrl { get; set; } = "";
        public DateTime? updatedAt { get; set; } 
        public int StudentId { get; set; }
    }
}
