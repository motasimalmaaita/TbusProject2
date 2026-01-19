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
    public class TrackingService : ITrackingService
    {
        private readonly string _connect;
        public TrackingService( IConfiguration configuration)
        {
       
            _connect = configuration.GetConnectionString("TBusConnection");
        }
        public Task BroadcastLocationToSubscribersAsync(int busId, Bus location)
        {  // Not implemented - polling is used instead of SignalR
            return Task.CompletedTask;
           throw new NotImplementedException();
        }

        public async Task<LatestLocationDto?> GetLatestLocationAsync(int busId)
        {
            using(var connect=new SqlConnection(_connect))
            {
                var LatestLocation = new LatestLocationDto();
                await connect.OpenAsync();

                var command = new SqlCommand("select latitude ,longitude,speed,lastGpsUpdate from Buses" +
                    " where busId=@busId",connect);

                command.Parameters.AddWithValue("@busId", busId);

                using(var reader = await command.ExecuteReaderAsync())
                {
                    if (await reader.ReadAsync())
                    {
                        LatestLocation.LastGpsUpdate = (DateTime)reader["lastGpsUpdate"];
                        LatestLocation.Latitude = (double)reader["latitude"];
                        LatestLocation.Longitude = (double)reader["longitude"];
                        LatestLocation.Speed = (double)reader["speed"];
                        

                    }
                }

                return LatestLocation;
            }
        }

        public Task<IEnumerable<Bus>> GetLocationHistoryAsync(int tripId)
        {
            throw new NotImplementedException();
        }

        public async Task<bool> IsBusOnlineAsync(int busId)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand(@"
            SELECT CASE 
            WHEN DATEDIFF(SECOND, lastGpsUpdate, GETDATE()) <= 30 
            THEN 1 ELSE 0 END
            FROM Buses WHERE busId = @busId", connect);

                command.Parameters.AddWithValue("@busId", busId);

                var result=await command.ExecuteNonQueryAsync();

                return result>0;
            }
        }

        public async Task<bool> ReceiveGpsUpdateAsync(int busId, double latitude, double longitude, double speed, DateTime timestamp)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command=new SqlCommand("update Buses set latitude=@latitude,longitude=@longitude,speed=@speed,lastGpsUpdate=@lastGpsUpdate " +
                    "where busId=@busId",connect);

                command.Parameters.AddWithValue("@latitude",latitude);
                command.Parameters.AddWithValue("@longitude", longitude);
                command.Parameters.AddWithValue("@speed", speed);
                command.Parameters.Add("@lastGpsUpdate", SqlDbType.DateTime).Value = timestamp;
                command.Parameters.AddWithValue("@busId", busId);

               var result= await command.ExecuteNonQueryAsync();

                return result>0;
            }
            

        }
    }
}
