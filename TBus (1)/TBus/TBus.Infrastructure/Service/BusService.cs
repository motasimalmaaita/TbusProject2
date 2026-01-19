using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Data;
using System.Data.SqlTypes;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Application.Interfase;
using TBus.Core.DTO.DtoBuse;
using TBus.Core.Entities;

namespace TBus.Infrastructure.Service
{
    public class BusService : IBusService
    {
        private readonly string _connection;

        public BusService(IConfiguration configuration)
        {
            _connection = configuration.GetConnectionString("TBusConnection");

        
        }
        public async Task AddBusAsync(AddBusDto bus)
        {
            using (var connect = new SqlConnection(_connection))
            {
               await connect.OpenAsync();

                var command = new SqlCommand("insert into Buses (route ,currentLocation,capacity,availableSeats)" +
                    "values(@route ,@currentLocation,@capacity,@availableSeats)", connect);

                command.Parameters.AddWithValue("@route", bus.Route);
                command.Parameters.AddWithValue("@currentLocation", bus.CurrentLocation);
                command.Parameters.AddWithValue("@capacity", bus.Capacity);
                command.Parameters.AddWithValue("@availableSeats", bus.AvailableSeats);

               await command.ExecuteNonQueryAsync();
               
            }
            
        }

        public async Task<bool> AssignTripToBusAsync(int busId, int tripId)
        {
            using (var connect = new SqlConnection(_connection))
            {
               await connect.OpenAsync();
                
                var command = new SqlCommand("update Trips set busId=@busId where tripId=@tripId",connect);
                command.Parameters.AddWithValue("@tripId", tripId);
                command.Parameters.AddWithValue("@busId", busId);

                int result= await command.ExecuteNonQueryAsync();

                return result > 0;



            }
        }

        public async Task<bool> BusExistsAsync(int busId)
        {
            using (var connect = new SqlConnection(_connection))
            {
                await connect.OpenAsync();
                var command = new SqlCommand("select * from Buses where busId=@busId", connect);
                command.Parameters.AddWithValue("@busId",busId);
                var reader = await command.ExecuteReaderAsync();
                var result =await reader.ReadAsync();

                return result;
            }
        }
          
        public async Task<bool> DeleteBusAsync(int id)
        {
            using (var connect = new SqlConnection(_connection))
            {
                await connect.OpenAsync();

                var command1 = new SqlCommand("delete from Trips where busId=@busId", connect);
                var command = new SqlCommand("delete from Buses where busId=@busId", connect);
                command1.Parameters.AddWithValue("@busId", id);
                command.Parameters.AddWithValue("@busId", id);
               await command1.ExecuteNonQueryAsync();
               int result=await command.ExecuteNonQueryAsync();
                return result > 0;
            }
        }

        public async Task<IEnumerable<AddBusDto>> GetAllBusesAsync()
        {
            var allBus=new List<AddBusDto>();   

            using(var connect = new SqlConnection(_connection))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("select * from Buses", connect);
                var reder = await command.ExecuteReaderAsync();
                while (await reder.ReadAsync())
                {
                    allBus.Add(new AddBusDto
                    {
                        Id = reder.GetInt32("busId"),
                        Route = (string)reder["route"],
                        CurrentLocation = (string)reder["currentLocation"],
                        Capacity = (int)reder["capacity"],
                        AvailableSeats = (int)reder["availableSeats"]

                    });
                }

                return allBus;
            }
        }

        public async Task<Bus?> GetBusByIdAsync(int id)
        {
            using(var connect = new SqlConnection(_connection))
            {
                Bus bus=new Bus();
                await connect.OpenAsync();
                var command = new SqlCommand("select * from Buses where busId =@busId", connect);
                command.Parameters.AddWithValue("@busId",id);
                var reder = await command.ExecuteReaderAsync();
                if (await reder.ReadAsync()) {

                    bus.Route =(string) reder["route"];
                    bus.CurrentLocation = (string)reder["currentLocation"];
                    bus.Capacity = (int)reder["capacity"];
                    bus.AvailableSeats = (int)reder["availableSeats"];
                }

                return bus;
            }
        }

        public async Task<int> GetBusSeatCapacityAsync(int busId)
        {            
            int result =0;

            using(SqlConnection connect = new SqlConnection(_connection))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("select capacity from Buses where busId=@busId ", connect);
                command.Parameters.AddWithValue("@busId",busId);
                 var reder =await command.ExecuteReaderAsync();
                if (await reder.ReadAsync())
                {

                    result = (int)reder["capacity"];

                }
                return result;
            }
        }

        public async Task<IEnumerable<Trip>> GetBusTripsAsync(int busId)
        {
            using(var connect=new SqlConnection(_connection))
            {
                var Trip=new List<Trip>();    
                await connect.OpenAsync();

                var command = new SqlCommand("select *from Trips where busId=@busId ", connect);

                command.Parameters.AddWithValue("@busId", busId);

                var reder = await command.ExecuteReaderAsync();
                while(await reder.ReadAsync())
                {
                    Trip.Add(new Trip
                    { ScheduleTime = (DateTime)reder["scheduleTime"],
                   Status=(string)reder["status"],
                    BusId = (int)reder["busId"],
                    DriverId = (int)reder["driverId"],

                    });
                   
                }

                return Trip;

            }
        }

      

        public async Task<bool> UpdateBusAsync(AddBusDto bus, int id)
        {
            using(var connect=new SqlConnection(_connection))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("update Buses set route=@route,currentLocation=@currentLocation,capacity=@capacity,availableSeats=@availableSeats where busId=@busId", connect);
                command.Parameters.AddWithValue("@busId", id);
                command.Parameters.AddWithValue("@route", bus.Route);
                command.Parameters.AddWithValue("@currentLocation", bus.CurrentLocation);
                command.Parameters.AddWithValue("@capacity", bus.Capacity);
                command.Parameters.AddWithValue("@availableSeats", bus.AvailableSeats);

             int result=await command.ExecuteNonQueryAsync(); 
                return result > 0;
            }

        }
    }
}
