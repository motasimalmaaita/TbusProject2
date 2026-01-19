using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Application.Interfase;
using TBus.Core.DTO.NotificationDto;
using TBus.Core.Entities;

namespace TBus.Infrastructure.Service
{
    public class NotificationService : INotificationService
    {
        private readonly string _connect;
        public NotificationService(IConfiguration configuration) 
        {
            _connect = configuration.GetConnectionString("TBusConnection");
        }
        public async Task<IEnumerable<GetNotifications>> GetAllNotificationsAsync()
        {
            var allnotifcation = new List<GetNotifications>();

            using (var connect =new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("select * from Notifications ", connect);

                using (var reader = await command.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        allnotifcation.Add(new GetNotifications
                        {
                            Id = (int)reader["notificationId"],
                            Title=(string)reader["title"],
                            Message=(string)reader["message"],
                            SentAt = (DateTime)reader["sentAt"],
                            IsRead = (bool)reader["isRead"],
                            ReceiverUserId = (int)reader["receiverUserId"],
                            SenderUserId = (int)reader["senderUserId"]
                        });


                    }
                    return allnotifcation;
                }
            }
        }

        public async Task<IEnumerable<GetNotifications>> GetUserNotificationsAsync(int userId)
        {
            var allnotifcation = new List<GetNotifications>();

            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("select * from Notifications  where receiverUserId=@receiverUserId ", connect);
                command.Parameters.AddWithValue("receiverUserId", userId);
                using (var reader = await command.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        allnotifcation.Add(new GetNotifications
                        {
                            Id = (int)reader["notificationId"],
                            Title = (string)reader["title"],
                            Message = (string)reader["message"],
                            SentAt = (DateTime)reader["sentAt"],
                            IsRead = (bool)reader["isRead"],
                            ReceiverUserId = (int)reader["receiverUserId"],
                            SenderUserId = (int)reader["senderUserId"]
                        });


                    }
                    return allnotifcation;
                }
            }
        }

        public async Task<bool> MarkAsReadAsync(int notificationId)
        {
            using(var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("update Notifications set isRead ='True'  where notificationId=@notificationId",connect);

                command.Parameters.AddWithValue("notificationId",notificationId);

                return await command.ExecuteNonQueryAsync()>0;


            }
        }

        public async Task<bool> SendNotificationAsync(SendNotification notification, int userId)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command=new SqlCommand("insert into Notifications(title,message,sentAt,isRead,senderUserId,receiverUserId,receiverRole,type)" +
                    "values(@title,@message,@sentAt,@isRead,@senderUserId,@receiverUserId,@receiverRole,@type)", connect);

                command.Parameters.AddWithValue("@title", notification.Title);
                command.Parameters.AddWithValue("@message", notification.Message);
                command.Parameters.AddWithValue("@sentAt", notification.SentAt);
                command.Parameters.AddWithValue("@isRead", false);
                command.Parameters.AddWithValue("@senderUserId", notification.SenderUserId);
                command.Parameters.AddWithValue("@receiverUserId", userId);
                command.Parameters.AddWithValue("@receiverRole", notification.ReceiverRole);
                command.Parameters.AddWithValue("@type", notification.Type);
                
              return   await command.ExecuteNonQueryAsync()>0;   

            }
        }

        public async Task<bool> SendNotificationToManyAsync(IEnumerable<int> userIds, SendNotificationAllStudent notification)
        {
            using(var  connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();
                var result=0;
                var command = new SqlCommand("insert into Notifications(title,message,sentAt,isRead,senderUserId,receiverUserId,receiverRole,type)" +
                    "values(@title,@message,@sentAt,@isRead,@senderUserId,@receiverUserId,@receiverRole,@type)", connect);
                foreach (var id in userIds)
                {
                command.Parameters.Clear();
                command.Parameters.AddWithValue("@title", notification.Title);
                command.Parameters.AddWithValue("@message", notification.Message);
                command.Parameters.AddWithValue("@sentAt", notification.SentAt);
                command.Parameters.AddWithValue("@isRead", false);
                    command.Parameters.AddWithValue("@senderUserId", notification.SenderUserId);
                    command.Parameters.AddWithValue("@receiverUserId", id);
                    command.Parameters.AddWithValue("@receiverRole", notification.ReceiverRole);
                    command.Parameters.AddWithValue("@type", notification.Type);
                    result += await command.ExecuteNonQueryAsync();
                }
              
                return result>0;

            }
        }

        public async Task<bool> SendToRoleAsync(string role, SendNotificationDto notification)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                // 1️⃣ جلب المستخدمين حسب الدور
                var getUsersCmd = new SqlCommand(
                    "SELECT userId FROM Users WHERE role = @role",
                    connect
                );
                getUsersCmd.Parameters.AddWithValue("@role", role);

                var userIds = new List<int>();

                using (var reader = await getUsersCmd.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        userIds.Add(reader.GetInt32(0));
                    }
                }

                if (!userIds.Any())
                    return false;

                // 2️⃣ إدخال إشعار لكل مستخدم
                foreach (var userId in userIds)
                {

                    var insertCmd = new SqlCommand(@"
                INSERT INTO Notifications
                (title, message, sentAt, isRead, senderUserId, receiverUserId, receiverRole, type)
                VALUES
                (@title, @message, @sentAt, 0, @senderUserId, @receiverUserId, @receiverRole, @type)",
                        connect
                    );
                    if (notification.Type.ToString() == "ReservationCreated") 
                    {
                     insertCmd.Parameters.AddWithValue("@title", "New Reservation");
                    insertCmd.Parameters.AddWithValue("@message", "A student has made a new seat reservation for a trip.");
                    } else if (notification.Type.ToString() == "ReservationCancelled") 
                    {
                     insertCmd.Parameters.AddWithValue("@title", "Reservation Cancelled");
                    insertCmd.Parameters.AddWithValue("@message", "A student has cancelled their reservation for a trip.");
                    } else
                    if (notification.Type.ToString() == "ComplaintSubmitted")
                    {
                        insertCmd.Parameters.AddWithValue("@title", "New Complaint");
                        insertCmd.Parameters.AddWithValue("@message", "A student has submitted a new complaint. Please review it promptly.");
                    } else
                    if (notification.Type.ToString() == "LostItemReported")
                    {
                        insertCmd.Parameters.AddWithValue("@title", "Lost Item Reported");
                        insertCmd.Parameters.AddWithValue("@message", "A student has reported a lost item.");
                    }else
                    if (notification.Type.ToString() == "LostItemStatusUpdated")
                    {
                        insertCmd.Parameters.AddWithValue("@title", "Lost Item Status Updated");
                        insertCmd.Parameters.AddWithValue("@message", "The status of a lost item has been updated. Please check the details.");
                    } if (notification.Type.ToString() == "NewPoll")
                    {
                        insertCmd.Parameters.AddWithValue("@title", "New Poll");
                        insertCmd.Parameters.AddWithValue("@message", "A new poll has been published. Share your feedback to help improve the service.");
                    }else
                    if (notification.Type.ToString() == "NewAnnouncement")
                    {
                        insertCmd.Parameters.AddWithValue("@title", "New Announcement");
                        insertCmd.Parameters.AddWithValue("@message", "A new announcement has been posted. Check it to stay updated.");
                    } else
                    if (notification.Type.ToString() == "NewTrip")
                    {
                        insertCmd.Parameters.AddWithValue("@title", "New Trip Available");
                        insertCmd.Parameters.AddWithValue("@message", "A new trip has been added. You can now make reservations.");
                    }
                    else
                    {
                        insertCmd.Parameters.AddWithValue("@title", notification.Title);
                        insertCmd.Parameters.AddWithValue("@message", notification.Message);

                    }
                   
                    insertCmd.Parameters.AddWithValue("@sentAt", DateTime.UtcNow);

                    insertCmd.Parameters.AddWithValue("@senderUserId", notification.SenderUserId);
                    insertCmd.Parameters.AddWithValue("@receiverUserId", userId);
                    insertCmd.Parameters.AddWithValue("@receiverRole", role);
                    insertCmd.Parameters.AddWithValue("@type", notification.Type.ToString());

                    await insertCmd.ExecuteNonQueryAsync();
                }

                return true;
            }

        }
    }
}
