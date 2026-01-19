using Azure.Core;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Application.Interfase;
using TBus.Core.DTO.DtoBuse;
using TBus.Core.Entities;

namespace TBus.Infrastructure.Service
{
    public class UserService : IUserService
    {
        private readonly string _connect;
        public UserService(IConfiguration configuration)
        {
            _connect = configuration.GetConnectionString("TBusConnection");
        }
        public async Task<bool> ApproveDriverAsync(int userId)
        {
            using (var connect = new SqlConnection(_connect))
            {

                await connect.OpenAsync();

                var command = new SqlCommand("update  Users set role=@role where userId=@userId", connect);

                command.Parameters.AddWithValue("@role", "Driver");
                command.Parameters.AddWithValue("@userId", userId);
                var result = await command.ExecuteNonQueryAsync();
                return result > 0;

            }
        }

        public async Task<bool> DeleteUserAsync(int id)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();
                var command =new SqlCommand("delete from Users where userId=@userId",connect);
                command.Parameters.AddWithValue("@userId", id);

                var result=await command.ExecuteNonQueryAsync();
                return result > 0;
            }
            
        }

        public async Task<bool> EditProfileAsync(int userId, EditProfileDto dto)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();
                dto.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.PasswordHash);
                var command =new SqlCommand("update Users set name=@name,email=@email,password=@password" +
                    " where userId=@userId",connect);
                command.Parameters.AddWithValue("@name", dto.Name);
                command.Parameters.AddWithValue("@email", dto.Email);
                command.Parameters.AddWithValue("@password", dto.PasswordHash);
                command.Parameters.AddWithValue("@userId", userId);

                var result=await command.ExecuteNonQueryAsync();
                return result > 0;
            }
        }

        public async Task<IEnumerable<GetUsersDto>> GetAllUsersAsync()
        {
            var AllUser = new List<GetUsersDto>();

            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("select * from Users", connect);
                var reder = await command.ExecuteReaderAsync();
                while (await reder.ReadAsync())
                {
                    AllUser.Add(new GetUsersDto
                    {
                        Id = (int)reder["userId"],
                        Name = (string)reder["name"],
                        Email = (string)reder["email"],
                        Role= (string)reder["role"]

                    });
                }

                return AllUser;
            }
        }

        public async Task<IEnumerable<GetUsersDto>> GetPendingDriversAsync()
        {
            var AllUser = new List<GetUsersDto>();

            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("select * from Users where role=@role", connect);
                command.Parameters.AddWithValue("@role", "PendingDriver");
                var reder = await command.ExecuteReaderAsync();
                while (await reder.ReadAsync())
                {
                    AllUser.Add(new GetUsersDto
                    {
                        Id = (int)reder["userId"],
                        Name = (string)reder["name"],
                        Email = (string)reder["email"],
                        Role = (string)reder["role"]

                    });
                }

                return AllUser;
            }
        }

        public async Task<User?> GetUserByEmailAsync(string email)
        {
            using (var connect = new SqlConnection(_connect))
            {
                var user=new User();
                await connect.OpenAsync();

                var command= new SqlCommand("select *from Users where email=@email", connect);

                command.Parameters.AddWithValue("@email", email);

                var reder=await command.ExecuteReaderAsync();
                if (await reder.ReadAsync())
                {
                    user.Id =(int) reder["userId"];
                    user.Name = (string)reder["name"];
                    user.Email = (string)reder["email"];
                    user.PasswordHash = (string)reder["password"];
                    user.Role =(string) reder["role"];


                }
                return user;


            }
        }

        public async Task<User?> GetUserByIdAsync(int id)
        {
            using (var connect = new SqlConnection(_connect))
            {
                var user = new User();
                await connect.OpenAsync();

                var command = new SqlCommand("select *from Users where userId=@userId", connect);

                command.Parameters.AddWithValue("@userId", id);

                var reder = await command.ExecuteReaderAsync();
                if (await reder.ReadAsync())
                {
                    user.Id = (int)reder["userId"];
                    user.Name = (string)reder["name"];
                    user.Email = (string)reder["email"];
                    user.PasswordHash = (string)reder["password"];
                    user.Role = (string)reder["role"];


                }
                return user;


            }
        }

        public async Task<IEnumerable<GetUsersDto>> GetUsersByRoleAsync(string role)
        {
            var AllUser = new List<GetUsersDto>();

            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("select * from Users where role=@role", connect);
                command.Parameters.AddWithValue("@role", role);
                var reder = await command.ExecuteReaderAsync();
                
                while (await reder.ReadAsync())
                {
                    AllUser.Add(new GetUsersDto
                    {
                        Id = (int)reder["userId"],
                        Name = (string)reder["name"],
                        Email = (string)reder["email"],
                        Role = (string)reder["role"]

                    });
                }

                return AllUser;
            }
        }

        public async Task<bool> RejectDriverAsync(int userId)
        {
            using (var connect = new SqlConnection(_connect))
            {

                await connect.OpenAsync();

                var command = new SqlCommand("update Users set role=@role where userId=@userId", connect);

                command.Parameters.AddWithValue("@role", "PendingDriver");
                command.Parameters.AddWithValue("@userId", userId);
                var result = await command.ExecuteNonQueryAsync();
                return result > 0;

            }
        }

        public async Task<bool> UpdateUserRoleAsync(int userId, string newRole)
        {
            using(var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();
                var command = new SqlCommand("update Users set role=@role where userId=@userId",connect);

                command.Parameters.AddWithValue("@role",newRole);
                command.Parameters.AddWithValue("@userId", userId);
                var result=await command.ExecuteNonQueryAsync();
                return result > 0;
            }
        }
    }
}
