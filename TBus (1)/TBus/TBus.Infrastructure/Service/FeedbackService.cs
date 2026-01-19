using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Application.Interfase;
using TBus.Core.DTO.FeedbackDto;
using TBus.Core.Entities;

namespace TBus.Infrastructure.Service
{
    public class FeedbackService: IFeedbackService
    {
        private readonly string _connect;
        public FeedbackService(IConfiguration configuration)
        {
            _connect = configuration.GetConnectionString("TBusConnection");
        }

        public async Task<bool> DeleteFeedbackAsync(int id)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();
                var command = new SqlCommand("delete from Feedbacks where feedbackId=@feedbackId", connect);
                command.Parameters.AddWithValue("@feedbackId", id);

                var result = await command.ExecuteNonQueryAsync();
                return result > 0;
            }
        }

        public Task<IEnumerable<Feedback>> FilterFeedbackAsync(Feedback filter)
        {
            throw new NotImplementedException();
        }

        public async Task<IEnumerable<Feedback>> GetAllFeedbacksAsync()
        {
            var feedbacks = new List<Feedback>();
            using (var connect = new SqlConnection(_connect))
            {

                await connect.OpenAsync();
                var command = new SqlCommand("select *from Feedbacks ", connect);
                var reder = await command.ExecuteReaderAsync();

                while (await reder.ReadAsync())
                {
                    feedbacks.Add(new Feedback
                    {
                        StudentId = (int)reder["studentId"],
                        Rating = (int)reder["rating"],
                        Comment = (string)reder["comment"]
                    });
                }

                return feedbacks;
            }
        }

        public async Task<Feedback?> GetFeedbackByIdAsync(int id)
        {
            var feedbacks=new Feedback();
            using (var connect = new SqlConnection(_connect))
            {

                await connect.OpenAsync();
                var command = new SqlCommand("select *from Feedbacks where feedbackId=@feedbackId", connect);
                command.Parameters.AddWithValue("@feedbackId", id);
                var reder = await command.ExecuteReaderAsync();

                if (await reder.ReadAsync())
                {
                    feedbacks.StudentId = (int)reder["studentId"];
                    feedbacks.Rating = (int)reder["rating"];
                    feedbacks.Comment = (string)reder["comment"];
                }

                return feedbacks;
            }
        }

        public async Task<IEnumerable<Feedback>> GetFeedbacksByStudentAsync(int studentId)
        {
            var feedbacks = new List<Feedback>();
            using (var connect = new SqlConnection(_connect))
            {

                await connect.OpenAsync();
                var command = new SqlCommand("select *from Feedbacks where studentId=@studentId", connect);
                command.Parameters.AddWithValue("@studentId", studentId);
                var reder = await command.ExecuteReaderAsync();

                while(await reder.ReadAsync())
                {
                    feedbacks.Add(new Feedback
                    {
                        StudentId = (int)reder["studentId"],
                         Rating = (int)reder["rating"],
                        Comment = (string)reder["comment"]
                    });
                }

                return feedbacks;
            }
        }

        public async Task<bool> SubmitFeedbackAsync(FeedbacDto feedback)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();
                var command = new SqlCommand("insert into Feedbacks (studentId,rating,comment)" +
                    "values(@studentId,@rating,@comment)", connect);
                command.Parameters.AddWithValue("@studentId", feedback.StudentId);
                command.Parameters.AddWithValue("@rating", feedback.Rating);
                command.Parameters.AddWithValue("@comment", feedback.Comment);
                
                var result =await command.ExecuteNonQueryAsync();
                return result > 0;

            }
        }
    }
}
