using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Reflection.PortableExecutable;
using System.Text;
using System.Threading.Tasks;
using TBus.Application.Interfase;
using TBus.Core.DTO.LostItemDto;
using TBus.Core.Entities;
using static Microsoft.EntityFrameworkCore.DbLoggerCategory;

namespace TBus.Infrastructure.Service
{
    public class LostItemService : ILostItemService
    {
        private readonly string _connect;
        public LostItemService(IConfiguration configuration)
        {
            _connect = configuration.GetConnectionString("TBusConnection");

        }
        public async Task<bool> DeleteLostItemAsync(int itemId)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command =new SqlCommand("delete from LostItems where itemId=@itemId",connect);
                command.Parameters.AddWithValue("@itemId", itemId);

                var result=await command.ExecuteNonQueryAsync();


                return result > 0;


            }
            
            throw new NotImplementedException();
        }

        public async Task<IEnumerable<LostItemDto>> GetAllLostItemsAsync()
        {
            using (var connect = new SqlConnection(_connect))
            {
                List<LostItemDto> AlllostItems = new List<LostItemDto>();
                await connect.OpenAsync();

                var command = new SqlCommand("Select * from LostItems ", connect);
                var reder = await command.ExecuteReaderAsync();
                while (await reder.ReadAsync())
                {
                    AlllostItems.Add(new LostItemDto
                    {
                        Id = (int)reder["itemId"],
                        StudentId = (int)reder["studentId"],
                        Description = (string)reder["description"],
                         adminReply= reder.IsDBNull("adminReply") ? null : reder.GetString("adminReply"),
                       updatedAt = (DateTime)reder["updatedAt"],
                        attachmentUrl = reder.IsDBNull("attachmentUrl") ? null : reder.GetString("attachmentUrl"),
                        Status = (string)reder["status"]



                    });
                }
                return AlllostItems;
            }
        }

        public async Task<LostItemDto?> GetLostItemByIdAsync(int itemId)
        {
            using (var connect = new SqlConnection(_connect))
            {
                LostItemDto lostItems = new LostItemDto();
                await connect.OpenAsync();

                var command = new SqlCommand("Select * from LostItems where itemId=@itemId ", connect);
                command.Parameters.AddWithValue("@itemId", itemId);
                var reder = await command.ExecuteReaderAsync();
                if (await reder.ReadAsync())
                {


                    lostItems.Id = (int)reder["itemId"];
                    lostItems.StudentId = (int)reder["studentId"];
                    lostItems.Description = (string)reder["description"];
                    lostItems.DateReported = (DateTime)reder["dateReported"];  
                    lostItems.updatedAt = (DateTime)reder["updatedAt"];
                    lostItems.adminReply = reder.IsDBNull("adminReply") ? null : reder.GetString("adminReply");
                    lostItems.attachmentUrl = reder.IsDBNull("attachmentUrl") ? null : reder.GetString("attachmentUrl");
                    lostItems.Status = (string)reder["status"];



                   
                }
                return lostItems;
            }
        }

        public async Task<IEnumerable<LostItemDto>> GetLostItemsByStudentAsync(int studentId)
        {
            using (var connect = new SqlConnection(_connect))
            {
                List<LostItemDto> AllStudentlostItems = new List<LostItemDto>();
                await connect.OpenAsync();

                var command = new SqlCommand("Select * from LostItems where studentId=@studentId ", connect);
                command.Parameters.AddWithValue("@studentId",studentId);
                var reder = await command.ExecuteReaderAsync();
                while (await reder.ReadAsync())
                {
                    AllStudentlostItems.Add(new LostItemDto
                    {
                        Id = (int)reder["itemId"],
                        StudentId = (int)reder["studentId"],
                        Description = (string)reder["description"],
                        adminReply = reder.IsDBNull("adminReply") ? null : reder.GetString("adminReply"),
                        attachmentUrl = reder.IsDBNull("attachmentUrl") ? null : reder.GetString("attachmentUrl"),
                        DateReported = (DateTime)reder["dateReported"],
                        updatedAt = reder["repliedAt"] == DBNull.Value? null: reder.GetDateTime(reder.GetOrdinal("repliedAt")),
                        Status = (string)reder["status"]
                  


                    });
                }
                return AllStudentlostItems;
            }
        }

        public async Task<bool> ReportLostItemAsync(ReportLostItems lostItem)
        {

            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("insert into LostItems (studentId,description,dateReported,status)" +
                    "values (@studentId,@description,@dateReported,@status) ", connect);

                command.Parameters.AddWithValue("@studentId", lostItem.StudentId);
                command.Parameters.AddWithValue("@description", lostItem.Description);
                command.Parameters.AddWithValue("@dateReported", lostItem.DateReported);
                command.Parameters.AddWithValue("@status", "Work in progress");

                var result =await command.ExecuteNonQueryAsync();

                return result > 0;
            }
        }

        public async Task<IEnumerable<LostItemDto>> SearchLostItemsAsync(LostItemDto filter)
        {
            var allLostItemDto=new List<LostItemDto>();

            using (var connect = new SqlConnection(_connect))
            {

                await connect.OpenAsync();

                var qury = new StringBuilder("SELECT itemId, studentId, description, dateReported, status FROM LostItems WHERE 1=1");
                var command = new SqlCommand();
                command.Connection = connect;

                if (filter.StudentId > 0)
                {
                    qury.Append("and studentId=@studentId");
                    command.Parameters.AddWithValue("@studentId",filter.StudentId);

                }

                if (!string.IsNullOrEmpty(filter.Description))
                {
                    qury.Append(" AND description LIKE @description");
                    command.Parameters.AddWithValue("@description", $"%{filter.Description}%");

                }

                if (filter.DateReported!=null)
                {
                    qury.Append(" AND dateReported <= @dateReported");
                    command.Parameters.AddWithValue("@dateReported", filter.DateReported);
                }
                command.CommandText= qury.ToString();

                var reder = await command.ExecuteReaderAsync();
                while (await reder.ReadAsync())
                {
                    allLostItemDto.Add(new LostItemDto
                    {
                        Id = (int)reder["itemId"],
                        StudentId = (int)reder["studentId"],
                        Description = (string)reder["description"],
                        DateReported = (DateTime)reder["dateReported"],
                        Status = (string)reder["status"]



                    });
                }
                return allLostItemDto;

            }
        }

        public async Task<bool> UpdateLostItemAsync(int itemId, string status, string? adminReply = null, string? attachmentUrl = null)
        {

            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("update LostItems set status=@status ,adminReply=@adminReply,attachmentUrl=@attachmentUrl" +
                    ",updatedAt=@updatedAt where itemId=@itemId ", connect);

                command.Parameters.AddWithValue("@itemId", itemId);
                command.Parameters.AddWithValue("@status", status);
                command.Parameters.AddWithValue("@adminReply", adminReply);
                command.Parameters.AddWithValue("@attachmentUrl", attachmentUrl);
                command.Parameters.AddWithValue("@updatedAt", DateTime.UtcNow);

                var result = await command.ExecuteNonQueryAsync();
                return result > 0;



            }
            throw new NotImplementedException();
        }

        public async Task<bool> UpdateLostItemStatusAsync(int itemId, string status)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("update LostItems set status=@status where itemId=@itemId ", connect);

                command.Parameters.AddWithValue("@itemId", itemId);
                command.Parameters.AddWithValue("@status", status);

                var result = await command.ExecuteNonQueryAsync();
                return result > 0;



            }
        }
    }
}
