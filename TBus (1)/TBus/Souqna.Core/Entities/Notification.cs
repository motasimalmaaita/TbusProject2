using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.DTO.NotificationDto;

namespace TBus.Core.Entities
{
    public class Notification
    {
        public int Id { get; set; }

        public string Title { get; set; } = "";
        public string Message { get; set; } = "";

        public DateTime SentAt { get; set; } = DateTime.UtcNow;

        //public string Audience { get; set; } = "Students";

    

        public bool IsRead { get; set; } = false;
        public int SenderUserId { get; set; }
        public int ReceiverUserId { get; set; }

        public string ReceiverRole { get; set; } = "";
        public NotificationType type { get; set; } 

    }
}
