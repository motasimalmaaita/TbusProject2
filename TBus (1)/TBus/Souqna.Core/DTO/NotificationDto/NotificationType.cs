using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TBus.Core.DTO.NotificationDto
{
    public enum NotificationType
    {
        ReservationCreated,
        ReservationCancelled,
        ComplaintSubmitted,
        LostItemReported,
        LostItemStatusUpdated,
        NewPoll,
        NewAnnouncement,
        NewTrip
    }
}
