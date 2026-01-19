using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.DTO.NotificationDto;
using TBus.Core.Entities;

namespace TBus.Application.Interfase
{
    public  interface INotificationService
    {
        // إرسال إشعار لمستخدم واحد
        Task <bool>SendNotificationAsync(SendNotification notification ,int userId);

        // إرسال إشعار لعدة مستخدمين دفعة واحدة
        Task<bool> SendNotificationToManyAsync(IEnumerable<int> userIds, SendNotificationAllStudent notification);

        Task<bool> SendToRoleAsync(string role, SendNotificationDto notification);


        // وضع الإشعار كـ "مقروء"
        Task<bool> MarkAsReadAsync(int notificationId);

        // جلب الإشعارات الخاصة بمستخدم معيّن
        Task<IEnumerable<GetNotifications>> GetUserNotificationsAsync(int userId);

        // جلب كل الإشعارات (Admin Panel)
        Task<IEnumerable<GetNotifications>> GetAllNotificationsAsync();
    }
}
