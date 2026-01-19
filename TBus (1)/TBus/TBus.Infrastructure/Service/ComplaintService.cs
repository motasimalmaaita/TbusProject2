using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Application.Interfase;
using TBus.Core.DTO.Complaint;
using TBus.Core.Entities;

namespace TBus.Infrastructure.Service
{
    public class ComplaintService : IComplaintService
    {
        private readonly string _connection;

        public ComplaintService(IConfiguration configuration)
        {
            _connection = configuration.GetConnectionString("TBusConnection");
        }



        public async Task<IEnumerable<Complaint>> GetAllComplaintsAsync()
        {
            var complaints = new List<Complaint>();
            using (var connect = new SqlConnection(_connection))
            {

                await connect.OpenAsync();
                var command = new SqlCommand("SELECT * FROM Complaints ", connect);
                var reder = await command.ExecuteReaderAsync();

                while (await reder.ReadAsync())
                {
                    complaints.Add(new Complaint
                    {
                        Id = (int)reder["complaintId"],
                        StudentId = (int)reder["studentId"],
                        Title = (string)reder["title"],
                        Description = (string)reder["description"],
                        AttachmentUrl = (string)reder["attachmentUrl"],
                        Status = (string)reder["status"],
                        CreatedAt = (DateTime)reder["createdAt"],
                    });
                }
             
                return complaints;
            }
        }

        public async Task<IEnumerable<Complaint>> GetStudentComplaintsAsync(int studentId)
        {
            var complaints = new List<Complaint>();
            using (var connect = new SqlConnection(_connection))
            {

                await connect.OpenAsync();
                var command = new SqlCommand("SELECT * FROM Complaints where studentId=@studentId ", connect);
                command.Parameters.AddWithValue("@studentId", studentId);
                var reder = await command.ExecuteReaderAsync();

                while (await reder.ReadAsync())
                {
                    complaints.Add(new Complaint
                    {
                        Id = (int)reder["complaintId"],
                        StudentId = (int)reder["studentId"],
                        Title = (string)reder["title"],
                        Description = (string)reder["description"],
                        AttachmentUrl = (string)reder["attachmentUrl"],
                        Status = (string)reder["status"],
                        CreatedAt = (DateTime)reder["createdAt"],
                    });
                }

                return complaints;
            }
        }

        public async Task<bool> SubmitComplaintAsync(SubmitComplaint complaint)
        {
            using (var connect = new SqlConnection(_connection))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("insert into Complaints (studentId,title,description,attachmentUrl,createdAt)" +
                    "values(@studentId,@title,@description,@attachmentUrl,@createdAt)", connect);
                command.Parameters.AddWithValue("@studentId",complaint.StudentId);
                command.Parameters.AddWithValue("@title", complaint.Title);
                command.Parameters.AddWithValue("@description", complaint.Description);
                command.Parameters.AddWithValue("@attachmentUrl", complaint.AttachmentUrl);
                command.Parameters.AddWithValue("@createdAt", complaint.CreatedAt);
                 
                return await command.ExecuteNonQueryAsync()>0;

            }
        }

        public async Task<bool> UpdateComplaintStatusAsync(int complaintId, string status)
        {
            using (var connect = new SqlConnection(_connection))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("update Complaints set status=@status  where complaintId=@complaintId", connect);

                command.Parameters.AddWithValue("complaintId", complaintId);
                command.Parameters.AddWithValue("status", status);
                var result = await command.ExecuteNonQueryAsync();
                return  result> 0;


            }
        }
    }
}
