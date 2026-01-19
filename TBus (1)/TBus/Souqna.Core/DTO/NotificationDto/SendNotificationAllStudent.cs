using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.Entities;

namespace TBus.Core.DTO.NotificationDto
{
    public  class SendNotificationAllStudent
    {
        public int Id { get; set; }

        public string Title { get; set; } = "";
        public string Message { get; set; } = "";

        public DateTime SentAt { get; set; } = DateTime.UtcNow;

        //public string Audience { get; set; } = "Students";


        public bool IsRead { get; set; } = false;
        public NotificationType Type { get; set; }

        public int SenderUserId { get; set; }
        public int ReceiverUserId { get; set; }

        public string ReceiverRole { get; set; } = "";

    }
}
