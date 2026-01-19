using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.DTO.DtoBuse;
using TBus.Core.Entities;

namespace TBus.Application.Interfase
{
    public interface IAuthService
    {
        Task<int> RegisterStudentAsync(UserDto request);

        // Driver Register (Goes to Pending)
        Task<int> RegisterDriverAsync(UserDto request);

        // Login
        Task<string?> LoginAsync(string email, string password);

        // Admin Approves Pending Driver → Driver
        Task<bool> ApproveDriverAsync(int userId);

        // Admin Rejects Driver
        Task<bool> RejectDriverAsync(int userId);
    }
}
