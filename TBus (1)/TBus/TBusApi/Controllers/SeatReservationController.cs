using Microsoft.AspNetCore.Mvc;
using TBus.Application.Interfase;
using TBus.Core.DTO.ReservationDto;
using TBus.Core.Entities;
using TBus.Infrastructure.Service;

namespace TBusApi.Controllers
{
    [Route("api/[Controller]")]
    [ApiController]
    public class SeatReservationController : Controller
    {
        private readonly ISeatReservationService _ISeatReservationService;
        public SeatReservationController(ISeatReservationService seatReservationService)
        {
            _ISeatReservationService = seatReservationService;
        }
        [HttpPost("ReserveSeat")]
        public async Task<IActionResult> ReserveSeat(ReserveSeatDto reservation)
        {
            if (reservation == null)
            {
                return BadRequest("Reservation data is required.");

            }
            try
            {
                bool result = await _ISeatReservationService.ReserveSeatAsync(reservation);
                if (result)
                {

                    return Ok(new { message = "Reservation Seat Successfully" });
                }
                else
                {
                    return Ok(new { message = "Reservation Seat Failuer" });

                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }
        }
        [HttpGet("Get:BusSeatCapacity(scheduleId)")]
        public async Task<IActionResult> GetBusSeatCapacity(int scheduleId)
        {
            if (scheduleId == 0)
            {
                return BadRequest("Invalid schedule ID . schedule ID must be greater than zero");
            }
            try
            {
                var result = await _ISeatReservationService.GetBusSeatCapacityAsync(scheduleId);

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        }
        [HttpGet("Get:StudentReservations(studentId)")]
        public async Task<IActionResult> GetStudentReservations(int studentId)
        {
            if (studentId == 0)
            {
                return BadRequest("Invalid schedule ID . schedule ID must be greater than zero");
            }
            try
            {
                var result = await _ISeatReservationService.GetStudentReservationsAsync(studentId);

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        }
        //هاي الحجوزات الخاصه بلرحله جلب جميع الحجوزات اخر تعديل

        [HttpGet("Get:AllReservationsByTrip(TripeId)")]
        public async Task<IActionResult> GetAllReservationsByTripAsync(int TripId)
        {
            if (TripId == 0)
            {
                return BadRequest("Invalid Trip ID . Trip ID must be greater than zero");
            }
            try
            {
                var result = await _ISeatReservationService.GetAllReservationsByTripAsync(TripId);

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        }
        [HttpGet("Get:AvailableSeats(tripId)")]
        public async Task<IActionResult> GetAvailableSeatsAsync(int tripId)
        {
            if (tripId == 0)
            {
                return BadRequest("Invalid schedule ID . schedule ID must be greater than zero");
            }
            try
            {
                var result = await _ISeatReservationService.GetAvailableSeatsAsync(tripId);

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        }
        [HttpPut("Change:SeatAsync( reservationId,  newSeatNumber)")]
        public async Task<IActionResult> ChangeSeatAsync(int reservationId, int newSeatNumber)
        {
            if ( reservationId==0 &&  newSeatNumber ==0)
            {
                return BadRequest("Invalid  reservationId or newSeatNumber . ID must be greater than zero");
            }
            try
            {
                var result = await _ISeatReservationService.ChangeSeatAsync(reservationId,newSeatNumber);

                if (result)
                {

                    return Ok(new { message = "ChangeSeat Successfuly" });
                }
                else
                {
                return BadRequest("ChangeSeat Failuer");

                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        }     
        [HttpPut("CancelReservationAsync( reservationId)")]
        public async Task<IActionResult> CancelReservation(int reservationId)
        {
            if (reservationId==0)
            {
                return BadRequest("Invalid  reservationId  . ID must be greater than zero");
            }
            try
            {
                var result = await _ISeatReservationService.CancelReservationAsync(reservationId);

                if (result)
                {

                    return Ok(new { message = "Cancel Reservation Successfuly" });
                }
                else
                {
                return BadRequest("Cancel Reservation Failuer");

                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        }
    }
}
