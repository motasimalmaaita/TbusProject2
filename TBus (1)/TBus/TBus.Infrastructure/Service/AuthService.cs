using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Application.Interfase;
using TBus.Core.DTO.DtoBuse;
using TBus.Core.Entities;

namespace TBus.Infrastructure.Service
{
    public class AuthService : IAuthService
    {
        private readonly string _connect;
        public AuthService(IConfiguration configuration)
        {
            _connect = configuration.GetConnectionString("TBusConnection");
        }
        public async Task<bool> ApproveDriverAsync(int userId)
        {
            using (var connect = new SqlConnection(_connect))
            {

                await connect.OpenAsync();

                var command =new SqlCommand("update  Users set role=@role where userId=@userId",connect);

                command.Parameters.AddWithValue("@role", "Driver");
                command.Parameters.AddWithValue("@userId", userId);
                var result=await command.ExecuteNonQueryAsync();
                return result > 0;

            }
        }

        public Task<string?> LoginAsync(string email, string password)
        {
            throw new NotImplementedException();
            
        }

        public async Task<int> RegisterDriverAsync(UserDto request)
        {
            
            using(var connect=new SqlConnection(_connect))
            {
                await connect.OpenAsync();
                request.PasswordHash=BCrypt.Net.BCrypt.HashPassword(request.PasswordHash);
                var command =new SqlCommand("insert into Users (name,email,password,role)values" +
                    " (@name,@email,@password,@role);SELECT CAST(SCOPE_IDENTITY() AS INT); ", connect);

                command.Parameters.AddWithValue("@name", request.Name);
                command.Parameters.AddWithValue("@email",request.Email);
                command.Parameters.AddWithValue("@password", request.PasswordHash);
                command.Parameters.AddWithValue("@role", "PendingDriver");

                var userId = (int)await command.ExecuteScalarAsync();

                var addstudent = new SqlCommand("insert into Drivers (userId)values" +
                    " (@userId) ", connect);

                addstudent.Parameters.AddWithValue("@userId", userId);

                var r2 = await addstudent.ExecuteNonQueryAsync();
                return userId;

            }
            
        }

        public async Task<int> RegisterStudentAsync(UserDto request)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();
                request.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.PasswordHash);
                var command = new SqlCommand("insert into Users (name,email,password,role)values" +
                    " (@name,@email,@password,@role);  SELECT CAST(SCOPE_IDENTITY() AS INT); ", connect);

                command.Parameters.AddWithValue("@name", request.Name);
                command.Parameters.AddWithValue("@email", request.Email);
                command.Parameters.AddWithValue("@password", request.PasswordHash);
                command.Parameters.AddWithValue("@role", "Student");

               
                var userId = (int)await command.ExecuteScalarAsync();

                var addstudent = new SqlCommand("insert into Students (userId)values" +
                    " (@userId) ", connect);

                addstudent.Parameters.AddWithValue("@userId",userId);

               var r2= await addstudent.ExecuteNonQueryAsync();

                return userId;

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
    }
}
