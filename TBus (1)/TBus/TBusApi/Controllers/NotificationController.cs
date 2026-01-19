using Microsoft.AspNetCore.Mvc;
using TBus.Application.Interfase;
using TBus.Core.DTO.NotificationDto;
using TBus.Core.Entities;
using TBus.Infrastructure.Service;

namespace TBusApi.Controllers
{
    [ApiController]
    [Route("api/[Controller]")]
    public class NotificationController : Controller
    {   
        private readonly INotificationService _notificationService;
        private readonly IUserService _UserService;

        public NotificationController(INotificationService notificationService, IUserService userService)
        {
            _notificationService = notificationService;
            _UserService = userService;
        }
        [HttpPost("SendNotification")]
        public async Task<IActionResult> SendNotificationAsync([FromBody] SendNotification notification , int userId)
        {
            if (notification == null)
            {
                return BadRequest("Feedback data is required.");

            }
            try
            {
              var result= await _notificationService.SendNotificationAsync(notification, userId);
                if (result)
                {
                return Ok("SendNotification Succesfuly");

                }
                else
                {
                    return BadRequest("SendNotification Failuer");
                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        }   
        [HttpPost("SendToRole/{role}")]
        public async Task<IActionResult> SendToRoleAsync(string role, [FromBody]SendNotificationDto notification)
        {
            
            try
            {
              var result= await _notificationService.SendToRoleAsync(role,notification);
                if (result)
                {
                return Ok("SendNotification Succesfuly");

                }
                else
                {
                    return BadRequest("SendNotification Failuer");
                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        } 
        
        [HttpPost("SendNotificationToMany")]
        public async Task<IActionResult> SendNotificationToMany([FromBody] SendNotificationAllStudent notification, string Audience)
        {
            if (notification == null)
            {
                return BadRequest("Feedback data is required.");

            }
            try
            {
                var alluser = await _UserService.GetUsersByRoleAsync(Audience);
             
              var result= await _notificationService.SendNotificationToManyAsync(alluser.Select(s=>s.Id),notification);
                if (result)
                {
                return Ok("SendNotification Succesfuly");

                }
                else
                {
                    return BadRequest("SendNotification Failuer");
                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        }
        [HttpGet("Get:AllNotificationsA")]
        public async Task<IActionResult> GetAllNotificationsAsync()
        {
            try
            {
                var result = await _notificationService.GetAllNotificationsAsync();

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }
        }

        [HttpGet("Get:UserNotifications(Id)")]
        public async Task<IActionResult> GetUserNotificationsAsync(int id)
        {
            if (id == 0)
            {
                return BadRequest("Invalid user ID. User ID must be greater than zero");
            }
            try
            {
                var result = await _notificationService.GetUserNotificationsAsync(id);

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }
        } 
        [HttpPut("Update:MarkAsReadAsync(Id)")]
        public async Task<IActionResult> MarkAsReadAsync(int id)
        {
            if (id == 0)
            {
                return BadRequest("Invalid user ID. User ID must be greater than zero");
            }
            try
            {
                var result = await _notificationService.MarkAsReadAsync(id);
                if (result)
                {
                    return Ok("Notification is Reder Succesfuly");

                }
                else
                {
                    return BadRequest("Notification isn't Reder");
                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }
        }
    }

}
