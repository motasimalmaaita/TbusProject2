using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Application.Interfase;
using TBus.Core.DTO.PollDto;
using TBus.Core.DTO.TripDto;
using TBus.Core.Entities;

namespace TBus.Infrastructure.Service
{
    public class PollService : IPollService
    {
        private readonly string _connect;
        public PollService(IConfiguration configuration)
        {
            _connect = configuration.GetConnectionString("TBusConnection");

        }
        public async Task<bool> AddOptionAsync(int pollId, string optionText)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

               var checkCmd = new SqlCommand(
                  "SELECT COUNT(*) FROM Polls WHERE pollId=@pollId AND IsClosed=0",
                          connect);

                checkCmd.Parameters.AddWithValue("@pollId", pollId);

               int exists = (int)await checkCmd.ExecuteScalarAsync();
                 if (exists == 0)
                       return false;
               

                var command=new SqlCommand("insert into Options (pollId,text)values(@pollId,@text)", connect);
                command.Parameters.AddWithValue("pollId", pollId);
                command.Parameters.AddWithValue("text", optionText);

                var result=await command.ExecuteNonQueryAsync();
                return result > 0;

            }
        }

        public async Task<bool> ClosePollAsync(int pollId)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("update Polls set IsClosed='true '" +
                    " where pollId=@pollId", connect);


              
                command.Parameters.AddWithValue("@pollId", pollId);
              

                var result = await command.ExecuteNonQueryAsync();

                return result > 0;
            }


            throw new NotImplementedException();
        }

        public async Task<bool> CreatePollAsync(PollDto poll)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command =new SqlCommand("insert into Polls (adminId,question,createdAt,IsClosed)" +
                    " values (@adminId,@question,@createdAt,@IsClosed)", connect);

                command.Parameters.AddWithValue("@adminId", poll.AdminId);
                command.Parameters.AddWithValue("@question", poll.Question);
                command.Parameters.AddWithValue("@createdAt", poll.CreatedAt);
                command.Parameters.AddWithValue("@IsClosed", poll.IsClosed);

                var result=await command.ExecuteNonQueryAsync();

                return result > 0;



            }
        }

        public async Task<bool> DeletePollAsync(int id)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();
                var command =new SqlCommand("delete from Polls where pollId=@pollId",connect);

                command.Parameters.AddWithValue("@pollId", id);

                var result= await command.ExecuteNonQueryAsync();

                return result > 0;



            }
        }

        public async Task<IEnumerable<PollDto>> GetActivePollsAsync()
        {
            var activPoll=new List<PollDto>();
            using(var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();


                var command = new SqlCommand("select * from Polls where IsClosed='true'or IsClosed='false' ", connect);

                using (var reder = await command.ExecuteReaderAsync())
                {
                    while (await reder.ReadAsync())
                    {

                        activPoll.Add(new PollDto
                        {
                            Id = (int)reder["pollId"],
                            AdminId = (int)reder["adminId"],
                            Question = (string)reder["question"],
                            CreatedAt = (DateTime)reder["createdAt"],
                            IsClosed = (bool)reder["IsClosed"]

                        });

                    }
                }
                return activPoll;
            }
        }
        //جلب حميع الخيارات الخاصه استطلاع معين

        public async Task<IEnumerable<GetOption>> GetOptionPolls(int pollId)
        {
            var option = new List<GetOption>();
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();


                var command = new SqlCommand("select * from Options where pollId=@pollId ", connect);
                command.Parameters.AddWithValue("@pollId", pollId);

                using (var reder = await command.ExecuteReaderAsync())
                {
                    while (await reder.ReadAsync())
                    {

                        option.Add(new GetOption
                        {
                            Id = (int)reder["optionId"],
                            VoteCount = (int)reder["voteCount"],
                            Text = (string)reder["text"]

                        });

                    }
                }
                return option;
            }
        }

        public async Task<bool> UpdatePollAsync(int id,PollDto poll)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("update Polls set adminId=@adminId,question=@question,createdAt=@createdAt,IsClosed=@IsClosed" +
                    " where pollId=@pollId", connect);


                command.Parameters.AddWithValue("@adminId", poll.AdminId);
                command.Parameters.AddWithValue("@question", poll.Question);
                command.Parameters.AddWithValue("@createdAt", poll.CreatedAt);
                command.Parameters.AddWithValue("@IsClosed", poll.IsClosed);
                command.Parameters.AddWithValue("@pollId", id);
                
                var result = await command.ExecuteNonQueryAsync();

                return result > 0;
            }

        }

        public async Task<bool> VoteAsync(int studentId, int pollId, int optionId)
        {

            using (var connect = new SqlConnection(_connect))
                {

                await connect.OpenAsync();

                var cmdcheck = new SqlCommand("select count(*)from Polls where IsClosed=0 and pollId=@pollId", connect);

                cmdcheck.Parameters.AddWithValue("@pollId", pollId);

                var resultCheck=(int)await  cmdcheck.ExecuteScalarAsync();
                if (resultCheck == 0)
                {
                    throw new Exception("Cannot vote When Poll isClousd or Not Found Poll");
                }
                //تاكد انو الخيار ل نفس ال البول 



                var cmdoption=new SqlCommand("select count(*) from Options where optionId=@optionId and pollId=@pollId",connect);

                cmdoption.Parameters.AddWithValue("@optionId", optionId);
                cmdoption.Parameters.AddWithValue("@pollId", pollId);

                var result =(int)await cmdoption.ExecuteScalarAsync();

                if (resultCheck == 0)
                {

                    throw new Exception("Cannot vote Option not releted poll");
                }
                //تاكد من الطالب ما اختار من قبل
                var voteCheckCmd = new SqlCommand(
                  "SELECT COUNT(*) FROM StudentVotes WHERE studentId=@studentId AND pollId=@pollId",
                 connect);
                voteCheckCmd.Parameters.AddWithValue("@studentId", studentId);
                voteCheckCmd.Parameters.AddWithValue("@pollId", pollId);

                int alreadyVoted = (int)await voteCheckCmd.ExecuteScalarAsync();
                if (alreadyVoted > 0)
                    throw new Exception("Vote already Exisets");

                var insercmd = new SqlCommand("insert into StudentVotes (studentId,pollId,optionId,timestamp)" +
                    "values (@studentId,@pollId,@optionId,@timestamp)", connect);

                insercmd.Parameters.AddWithValue("@studentId", studentId);
                insercmd.Parameters.AddWithValue("@pollId", pollId);
                insercmd.Parameters.AddWithValue("@optionId", optionId);
                insercmd.Parameters.AddWithValue("@timestamp", DateTime.UtcNow);

                var result2=await insercmd.ExecuteNonQueryAsync();

                return result2 > 0;
            }

        }
    }
}
