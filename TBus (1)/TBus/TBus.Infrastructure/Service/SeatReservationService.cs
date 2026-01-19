using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Application.Interfase;
using TBus.Core.DTO.ReservationDto;
using TBus.Core.Entities;

namespace TBus.Infrastructure.Service
{
    public class SeatReservationService: ISeatReservationService
    {
        private readonly string _connect;
        public SeatReservationService(IConfiguration configuration)
        {
            _connect = configuration.GetConnectionString("TBusConnection");
        }
     //Scheduled
     //InProgress
     //Completed
     //Cancelled
        public async Task<bool>CancelReservationAsync(int reservationId)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var commandGetInformationReservation1 = new SqlCommand("Select r.tripId,r.seatNumber,t.status,t.scheduleTime" +
                    " from Reservations r " +
                    "join Trips t on r.tripId=t.tripId where r.reservationId=@reservationId", connect);
                commandGetInformationReservation1.Parameters.AddWithValue("@reservationId", reservationId);
              //___var
                int tripId=0, seatNumber=0;
                DateTime scheduleTime=DateTime.Now;
                string tripStatus="";
                //___var
                using (var reder = await commandGetInformationReservation1.ExecuteReaderAsync())
                {
                    while (reder.Read())
                    {
                        tripId = (int)reder["tripId"];
                        seatNumber = (int)reder["seatNumber"];
                        scheduleTime = (DateTime)reder["scheduleTime"];
                        tripStatus = (string)reder["status"];

                    }

                }
                if (tripStatus == "InProgress" || tripStatus == "Completed")
                    throw new Exception("Cannot cancel reservation after trip started");
                if(DateTime.Now>=scheduleTime.AddMinutes(-30))
                    throw new Exception("Cancellation not allowed less than 30 minutes before trip");

                //cancelSer
                var commandCancel = new SqlCommand("update Reservations set status='Cancelled'where reservationId=@reservationId"
                    , connect);
                commandCancel.Parameters.AddWithValue("@reservationId", reservationId);
                await commandCancel.ExecuteNonQueryAsync();
                var commandSeat=new SqlCommand("update Buses  SET availableSeats = availableSeats + 1 " +
                    "WHERE busId = (SELECT busId FROM Trips WHERE tripId = @tripId)",connect);
                commandSeat.Parameters.AddWithValue("@tripId", tripId);

                var result= await commandSeat.ExecuteNonQueryAsync();
                return result > 0;

            }
        }

        public async Task<bool> ChangeSeatAsync(int reservationId, int newSeatNumber)
        {
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var commandGetReservetion = new SqlCommand("select seatNumber,tripId from Reservations" +
                    " where reservationId=@reservationId", connect);
                commandGetReservetion.Parameters.AddWithValue("@reservationId", reservationId);

                //--var 
                int currentSeat = 0;
                int tripId = 0;
                using (var reder = await commandGetReservetion.ExecuteReaderAsync())
                {
                    while (await reder.ReadAsync())
                    {
                        currentSeat = (int)reder["seatNumber"];
                        tripId = (int)reder["tripId"];
                    }
                }

                if (currentSeat == newSeatNumber)
                { return true; }

                bool cmdIsAvailbale=await IsSeatAvailableAsync(tripId, newSeatNumber);
                if (!cmdIsAvailbale)
                {
                    return false;
                }

                var cmdUpdateSeat=new SqlCommand("update Reservations set seatNumber=@seatNumber " +
                    "where reservationId=@reservationId",connect);
                cmdUpdateSeat.Parameters.AddWithValue("@reservationId",reservationId);
                cmdUpdateSeat.Parameters.AddWithValue("@seatNumber", newSeatNumber);

                var result= await cmdUpdateSeat.ExecuteNonQueryAsync();
                return result > 0;

            }
        }

        public async Task<IEnumerable<int>> GetAvailableSeatsAsync(int tripId)
        {
            int busId=0;
            int Capcity = 0;
            using (var connect = new SqlConnection(_connect))
            {
                var setes = new List<int>();
                await connect.OpenAsync();



                Capcity = await GetBusSeatCapacityAsync(tripId);

                var command = new SqlCommand("select seatNumber from Reservations where status='Reserved' " +
                    "and tripId=@tripId", connect);

                command.Parameters.AddWithValue("@tripId", tripId);

                var reder = await command.ExecuteReaderAsync();

                while (reder.Read())
                {
                    setes.Add(reder.GetInt32(0));
                }

                reder.Close();
                var avalibaleSeats=new List<int>(); 
                for(int i = 0; i < Capcity; i++)
                {
                    if (!setes.Contains(i))
                    {
                        avalibaleSeats.Add(i);
                    }
                }
                return avalibaleSeats;
            }
        }

        public async Task<int> GetBusSeatCapacityAsync(int scheduleId)
        {
            int capacity = 0;
            using (var connect = new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                var command = new SqlCommand("Select capacity from Buses where busId=(select busId from Trips where tripId =@tripId)", connect);
                command.Parameters.AddWithValue("@tripId", scheduleId);
                var reder = await command.ExecuteReaderAsync();
                if (await reder.ReadAsync())
                {
                    capacity = (int)reder["capacity"];
                }
                return capacity;
            }
        }

        public async Task<IEnumerable<Reservation>> GetStudentReservationsAsync(int studentId)
        {
            using (var connect = new SqlConnection(_connect))
            {
                List<Reservation> reserveSeat = new List<Reservation>();
                await connect.OpenAsync();

                var command = new SqlCommand("Select * from Reservations where studentId=@studentId", connect);
                command.Parameters.AddWithValue("@studentId", studentId);
                var reder = await command.ExecuteReaderAsync();
                while (await reder.ReadAsync())
                {
                    reserveSeat.Add(new Reservation
                    {
                        Id = (int)reder["reservationId"],
                        SeatNumber = (int)reder["seatNumber"],
                        Status = (string)reder["status"],
                        TripId = (int)reder["tripId"],
                        StudentId = (int)reder["studentId"]



                    });
                }
                return reserveSeat;
            }
        }

        public async Task<bool> CanReserveAsync(int studentId, int scheduleId)
        {
            using (var connect = new SqlConnection(_connect))
            {

                await connect.OpenAsync();


                var command = new SqlCommand("Select Count(*)from Reservations where studentId=@studentId and tripId=@tripId", connect);
                command.Parameters.AddWithValue("@studentId", studentId);
                command.Parameters.AddWithValue("@tripId", scheduleId);
                int reder = (int)await command.ExecuteScalarAsync();

                var commandIsOpenReserve=new SqlCommand("SELECT IsReservationOpen  FROM Trips where tripId=@tripId",connect);

                commandIsOpenReserve.Parameters.AddWithValue("@tripId", scheduleId);

                var isOpen = false;

                var resultIsOpen = await commandIsOpenReserve.ExecuteScalarAsync();

                isOpen=(bool)resultIsOpen;
              
                if (!isOpen)
                {
                    throw new Exception("Cannot  reservation trip Is Reservation Clouse");
                }
                return reder == 0;
            }

        }

        public async Task<bool> IsSeatAvailableAsync(int scheduleId, int seatNumber)
        {
            using (var connect = new SqlConnection(_connect))
            {
               
                await connect.OpenAsync();


                var command = new SqlCommand("Select Count(*)from Reservations where seatNumber=@seatNumber and tripId=@tripId", connect);
                command.Parameters.AddWithValue("@seatNumber", seatNumber);
                command.Parameters.AddWithValue("@tripId", scheduleId);
                int reder=(int)await command.ExecuteScalarAsync();
              
                return reder==0;
            }
          
        }

        public async Task<bool> ReserveSeatAsync(ReserveSeatDto reservation)
        {
            using(var connect=new SqlConnection(_connect))
            {
                await connect.OpenAsync();

                bool canReserve=await CanReserveAsync(reservation.StudentId,reservation.TripId);
                if (!canReserve)
                {
                    return false;

                }
                bool cheeck = await IsSeatAvailableAsync(reservation.TripId,reservation.SeatNumber);
                if (cheeck)
                {
                    var command = new SqlCommand("insert into Reservations (seatNumber,status,tripId,studentId)" +
                        "values (@seatNumber,@status,@tripId,@studentId) ", connect);

                    command.Parameters.AddWithValue("@seatNumber", reservation.SeatNumber);
                    command.Parameters.AddWithValue("@status", reservation.Status);
                    command.Parameters.AddWithValue("@tripId", reservation.TripId);
                    command.Parameters.AddWithValue("@studentId", reservation.StudentId);
                    var result = await command.ExecuteNonQueryAsync();
                    return result > 0;
                }

                return false;
            }
        }
        //هاي الحجوزات الخاصه بلرحله جلب جميع الحجوزات اخر تعديل
        public async Task<IEnumerable<Reservation>> GetAllReservationsByTripAsync(int tripId)
        {
            using (var connect = new SqlConnection(_connect))
            {
                List<Reservation> reserveSeat = new List<Reservation>();
                await connect.OpenAsync();

                var command = new SqlCommand("Select * from Reservations where tripId=@tripId", connect);
                command.Parameters.AddWithValue("@tripId", tripId);
                var reder = await command.ExecuteReaderAsync();
                while (await reder.ReadAsync())
                {
                    reserveSeat.Add(new Reservation
                    {
                        Id = (int)reder["reservationId"],
                        SeatNumber = (int)reder["seatNumber"],
                        Status = (string)reder["status"],
                        TripId = (int)reder["tripId"],
                        StudentId = (int)reder["studentId"]



                    });
                }
                return reserveSeat;
            }
        }
    }
}
