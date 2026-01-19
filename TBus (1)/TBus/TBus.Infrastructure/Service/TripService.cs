using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore.Metadata.Conventions;
using Microsoft.EntityFrameworkCore.Query.Internal;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography.Xml;
using System.Text;
using System.Threading.Tasks;
using TBus.Application.Interfase;
using TBus.Core.DTO.TripDto;
using TBus.Core.Entities;

namespace TBus.Infrastructure.Service
{
    public class TripService : ITripService
    {
        private readonly string _connect;
        public TripService(IConfiguration configuration)
        {
            _connect = configuration.GetConnectionString("TBusConnection");

        }

        public Task<bool> AssignDriverAsync(int tripId, int driverId)
        {
            throw new NotImplementedException();
        }

        public async Task<bool> CloseReservationAsync(int scheduleId)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("update Trips set IsReservationOpen='0' where tripId=@tripId", connect);

                command.Parameters.AddWithValue("@tripId", scheduleId);

                var result = await command.ExecuteNonQueryAsync();

                return result > 0;
            }
        }


        //Scheduled
        //InProgress
        //Completed
        //Cancelled

        public async Task<bool> CreateTripAsync(CreateTrip trip)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("insert into Trips (scheduleTime,status,driverId,busId)" +
                    "values(@scheduleTime,@status,@driverId,@busId)", connect);
                command.Parameters.AddWithValue("@scheduleTime", trip.ScheduleTime);
                command.Parameters.AddWithValue("@status", trip.Status);
                command.Parameters.AddWithValue("@driverId", trip.DriverId);
                command.Parameters.AddWithValue("@busId", trip.BusId);

                var result=await command.ExecuteNonQueryAsync();    

                return result>0;


            }
            throw new NotImplementedException();
        }

        public async Task<bool> DeleteTripAsync(int id)
        {
            using (var connect = new SqlConnection(_connect))
            {
                 await connect.OpenAsync();

                var GetTrip=await GetTripByIdAsync(id);
                var Stauts = GetTrip.Status;

                if(GetTrip.Status == "InProgress")
                {
                    throw new Exception("Cannot cancel Trip after trip started");
                }
                if(GetTrip.Status == "Completed")
                {
                    throw new Exception("Cannot cancel Trip Allrady trip Completed");

                }
                if (GetTrip.Status == "Cancelled")
                {
                    throw new Exception("Cannot cancel Trip Allrady trip Completed");

                }

                var command=new SqlCommand("update Trips set status='Cancelled' where tripId=@tripId",connect);

                command.Parameters.AddWithValue("@tripId",id);

                var result=await command.ExecuteNonQueryAsync();    
                return result>0;

            }

        }

        public async Task<IEnumerable<CreateTrip>> GetAllTripsAsync()
        {
            var AllTrip =new List<CreateTrip>();

            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();


                var command = new SqlCommand("select * from Trips ", connect);

                using (var reder = await command.ExecuteReaderAsync())
                {

                    while (await reder.ReadAsync())
                    {

                        AllTrip.Add(new CreateTrip
                        {

                            ScheduleTime = (DateTime)reder["scheduleTime"],
                            Status = (string)reder["status"],
                            DriverId = (int)reder["driverId"],
                            BusId = (int)reder["busId"]


                        });
                    }

                }
                return AllTrip;


            }
            throw new NotImplementedException();
        }

        public async Task<IEnumerable<CreateTrip>> GetDriverTripsAsync(int driverId)
        {
            var allTrip = new List<CreateTrip>();
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("select * from Trips where driverId =@driverId", connect);
                
                command.Parameters.AddWithValue("@driverId",driverId);

                 using(var reder=await command.ExecuteReaderAsync())
                {
                    while(await reder.ReadAsync())
                    {
                        allTrip.Add(new CreateTrip
                        {
                            ScheduleTime = (DateTime)reder["scheduleTime"],
                            Status = (string)reder["status"],
                            DriverId = (int)reder["driverId"],
                            BusId = (int)reder["busId"]

                        }
                        );

                    }
                }
                 return allTrip;

            }
        }

        public async Task<CreateTrip?> GetTripByIdAsync(int id)
        {
            var GetTrips=new CreateTrip();

            using(var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("select * from Trips where tripId=@tripId ",connect);

                command.Parameters.AddWithValue("@tripId", id);

                using(var reder =await command.ExecuteReaderAsync())
                {
                    if(await reder.ReadAsync())
                    {
                        GetTrips.ScheduleTime = (DateTime)reder["scheduleTime"];
                        GetTrips.Status = (string)reder["status"];
                        GetTrips.DriverId = (int)reder["driverId"];
                        GetTrips.BusId = (int)reder["busId"];
                    }
                }
            }         
            return GetTrips;

        }

        public async Task<bool> OpenReservationAsync(int scheduleId)
        {
            using(var connect=new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("update Trips set IsReservationOpen='1' where tripId=@tripId", connect);

                command.Parameters.AddWithValue("@tripId",scheduleId);

                var result=await command.ExecuteNonQueryAsync();

                return result > 0;
            }
        }

        public async Task<bool> UpdateTripAsync(int id, CreateTrip trip)
        {
            using(var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("update Trips set scheduleTime=@scheduleTime,status=@status,driverId=@driverId,busId=@busId " +
                    "where tripId=@tripId", connect);

                command.Parameters.AddWithValue("@scheduleTime", trip.ScheduleTime);
                command.Parameters.AddWithValue("@status", trip.Status);
                command.Parameters.AddWithValue("@driverId", trip.DriverId);
                command.Parameters.AddWithValue("@busId", trip.BusId);
                command.Parameters.AddWithValue("@tripId",id);

                var result=await command.ExecuteNonQueryAsync();

                return result > 0;
            }
        }
    }
}
