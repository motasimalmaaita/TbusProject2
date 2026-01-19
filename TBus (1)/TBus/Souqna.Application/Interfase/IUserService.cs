using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.DTO.DtoBuse;
using TBus.Core.Entities;

namespace TBus.Application.Interfase
{
    public interface IUserService
    {
        // Basic CRUD
        Task<User?> GetUserByIdAsync(int id);
        Task<IEnumerable<GetUsersDto>> GetAllUsersAsync();
        Task<bool> EditProfileAsync(int userId, EditProfileDto dto);
        Task<bool> DeleteUserAsync(int id);

        // Roles
        Task<bool> UpdateUserRoleAsync(int userId, string newRole);

        // Auth Support
        Task<User?> GetUserByEmailAsync(string email);

        // Driver Approval
        Task<IEnumerable<GetUsersDto>> GetPendingDriversAsync();
        Task<bool> ApproveDriverAsync(int userId);
        Task<bool> RejectDriverAsync(int userId);

        // Filtering
        Task<IEnumerable<GetUsersDto>> GetUsersByRoleAsync(string role);
    }
}
