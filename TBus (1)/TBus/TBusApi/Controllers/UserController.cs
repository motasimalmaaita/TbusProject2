using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TBus.Application.Interfase;
using TBus.Core.DTO.DtoBuse;
using TBus.Infrastructure.Service;

namespace TBusApi.Controllers
{
        [Route("Api/[Controller]")]
        [ApiController]
    public class UserController : Controller
    {
        private readonly IUserService _userService;
        public UserController(IUserService userService) 
        {
            _userService = userService;
        }
        [HttpDelete("Delete User")]
        public async Task<IActionResult> DeleteUser(int id )
        {
            if (id == 0)
            {
                return BadRequest("Invalid user ID. User ID must be greater than zero");
            }
            try
            {
                bool result=await _userService.DeleteUserAsync(id);
                if (result)
                {
                    return Ok(new { message = "Delete User Succesfuly" });
                }
                else
                {
                    return Ok(new { message = "Delete User Failuer" });

                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message); 
            }
            
        }

        [Authorize(Roles = "Admin")]
        [HttpGet("GetAll Users")]
        public async Task<IActionResult> GetAllUsers()
        {

            try
            {
                var result = await _userService.GetAllUsersAsync();

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
        [HttpGet("Get:PendingDrivers")]
        public async Task<IActionResult> GetPendingDrivers()
        {

            try
            {
                var result = await _userService.GetPendingDriversAsync();

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
        [HttpGet("Get:UserByIdAsync")]
        public async Task<IActionResult> GetUserByIdAsync(int id)
        {

            try
            {
                var result = await _userService.GetUserByIdAsync(id);

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
        [HttpGet("Get:UsersByRole")]
        public async Task<IActionResult> GetUsersByRoleAsync(string role)
        {

            try
            {
                var result = await _userService.GetUsersByRoleAsync(role);

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
        [HttpPut("Update:UserRole")]
        public async Task<IActionResult> UpdateUserRole(int id,string Newrole)
        {
            if(id == 0 && string.IsNullOrEmpty(Newrole))
            {
                return BadRequest("Invalid request. Please provide a valid user ID and a non-empty role.");
            }

            try
            {
                var result = await _userService.UpdateUserRoleAsync(id,Newrole);

                if (result)
                {
                return Ok(new {message= "User role updated successfully" });

                }
                else
                {
                    return BadRequest("User role updated Failuer.");

                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }  
        [HttpPut("Edit:Profile")]
        public async Task<IActionResult> EditProfile(int id,[FromBody] EditProfileDto user)
        {
            if(id == 0 && user ==null)
            {
                return BadRequest("Invalid request. Please provide a valid user and a non-empty user.");
            }

            try
            {
                var result = await _userService.EditProfileAsync(id,user);

                if (result)
                {
                return Ok(new {message= "User  Edit successfully" });

                }
                else
                {
                    return BadRequest("User  Edit  Failuer.");

                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
        [HttpPut("ApproveDriver")]
        public async Task<IActionResult> ApproveDriver(int id)
        {
            if (id == 0)
            {
                return BadRequest("Enter Id Dvriver");
            }
            try
            {
                bool result = await _userService.ApproveDriverAsync(id);
                if (result)
                {
                    return Ok(new { message = "Approve Driver Done" });
                }
                else
                {
                    return Ok(new { message = "Approve Driver Failuer" });
                }
            }
            catch (Exception ex)
            {

                return StatusCode(500, ex.Message);
            }
        }
        [HttpPut("RejectDriver")]
        public async Task<IActionResult> RejectDriver(int id)
        {
            if (id == 0)
            {
                return BadRequest("Enter Id Dvriver");
            }
            try
            {
                bool result = await _userService.RejectDriverAsync(id);
                if (result)
                {
                    return Ok(new { message = "Reject Driver Done" });
                }
                else
                {
                    return Ok(new { message = "Reject Driver Failuer" });
                }
            }
            catch (Exception ex)
            {

                return StatusCode(500, ex.Message);
            }
        }
    }
}
