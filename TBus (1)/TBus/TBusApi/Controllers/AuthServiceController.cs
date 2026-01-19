using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using TBus.Application.Interfase;
using TBus.Core.DTO.DtoBuse;
using TBus.Core.Entities;

namespace TBusApi.Controllers
{
    [Route("Api/[Controller]")]
    [ApiController]
    public class AuthServiceController : Controller
    {
        private readonly IAuthService _authService;
        private readonly IUserService _UserService;
        public AuthServiceController(IAuthService authService, IUserService userService)
        {
            _authService = authService;
            _UserService = userService;
            
        }
        [HttpPost("Register Driver")]
        public async Task<IActionResult> RegisterDriver([FromBody]UserDto userDto)
        {
            if (userDto == null)
            {
                return BadRequest("Users not complite information");
            }
            try
            { 
                int result=await _authService.RegisterDriverAsync(userDto);
                if (result != 0)
                {
                    return Ok(new {message= "RegisterDriver Seccecfuly" });
                }
                else
                {
                    return Ok(new { message = "RegisterDriver Failuer" });
                }

            }
            catch (Exception ex) 
            {
            return StatusCode(500, ex.Message);     
            }

        }
        [HttpPost("Register Student")]
        public async Task<IActionResult> RegisterStudent([FromBody]UserDto userDto)
        {
            if (userDto == null)
            {
                return BadRequest("Users not complite information");
            }
            try
            { 
                int result=await _authService.RegisterStudentAsync(userDto);
                if (result != 0)
                {
                    return Ok(new {message= "RegisterStudent Seccecfuly" });
                }
                else
                {
                    return Ok(new { message = "RegisterStudent Failuer" });
                }

            }
            catch (Exception ex) 
            {
            return StatusCode(500, ex.Message);     
            }

        }

        [HttpPost("Login")]
      public async Task<IActionResult>Login(string Email,string Password)
        {
            if (string.IsNullOrEmpty(Email) && string.IsNullOrEmpty(Password))
            {
                return BadRequest("Enter Your Email and Password");
            }
            try
            {
                LoginResponseDto lastuser=new LoginResponseDto();   
                var user = await _UserService.GetUserByEmailAsync(Email);
                if (user == null)
                {
                    return NotFound("User Not Found");
                }

                bool cheeckP = false;

                if (!string.IsNullOrEmpty(user.PasswordHash) && user.PasswordHash.StartsWith("$2"))
                {
                    cheeckP = BCrypt.Net.BCrypt.Verify(Password, user.PasswordHash);
                }
                else
                {
                    cheeckP = (user.PasswordHash == Password);
                }

                if (cheeckP)
                {
                    lastuser.Id = user.Id;
                    lastuser.Name = user.Name;
                    lastuser.Email = user.Email;
                    lastuser.Role = user.Role;
                    lastuser.Token = GenerateJwtTokenAsync(user);


                }
                else
                {

                    return BadRequest("Password InCorrect");

                }

                return Ok(lastuser);


            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
        private string GenerateJwtTokenAsync(User user)
        {
            // var keysecret = "XyZ1234567890AbCdEfGhIjKlMnOpQrS";


            var key = Encoding.UTF8.GetBytes("XyZ1234567890AbCdEfGhIjKlMnOpQrS"); // المفتاح من appsettings.json
            var claims = new[]{
                new Claim(ClaimTypes.Role, user.Role)
                };
            var SigningCredentials = new SigningCredentials(
                    new SymmetricSecurityKey(key),
                    SecurityAlgorithms.HmacSha256);
            var tokenHandler = new JwtSecurityTokenHandler();



            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(claims),
                Expires = DateTime.UtcNow.AddHours(1),
                SigningCredentials = SigningCredentials
            };

            var token = tokenHandler.CreateToken(tokenDescriptor);
            return tokenHandler.WriteToken(token);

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
                bool result =await _authService.ApproveDriverAsync(id);
                if (result)
                {
                    return Ok(new {message= "Approve Driver Done" });
                }
                else
                {
                    return Ok(new { message = "Approve Driver Failuer" });
                }
            }
            catch (Exception ex)
            {

                return StatusCode(500,ex.Message);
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
                bool result = await _authService.RejectDriverAsync(id);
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
