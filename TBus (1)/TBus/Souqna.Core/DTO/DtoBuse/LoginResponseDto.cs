using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace TBus.Core.DTO.DtoBuse
{
    public class LoginResponseDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = "";
        public string Email { get; set; } = "";
        public string Token { get; set; } = "";
        //public string PasswordHash { get; set; } = "";
        public string Role { get; set; } = ""; // Student, Admin, Driver
    }
}
