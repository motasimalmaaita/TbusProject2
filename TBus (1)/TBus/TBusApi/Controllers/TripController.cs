using Microsoft.AspNetCore.Mvc;
using TBus.Application.Interfase;
using TBus.Core.DTO.DtoBuse;
using TBus.Core.DTO.TripDto;
using TBus.Core.Entities;
using TBus.Infrastructure.Service;

namespace TBusApi.Controllers
{
    [Route("api/[Controller]")]
    [ApiController]
    public class TripController : Controller
    {
        private readonly ITripService _tripService;
        public TripController(ITripService tripService)
        {
            _tripService = tripService;
        }
        [HttpPost("CreateTrip")]
        public async Task<IActionResult> CreateTrip(CreateTrip Trip)
        {
            if (Trip == null)
            {
                return BadRequest("Trip data is required.");

            }
            try
            {

                var result = await _tripService.CreateTripAsync(Trip);
                if (result)
                {
                    return Ok(new { message = "Creat Trip  Successfully" });
                }
                else
                {
                    return BadRequest("Creat Trip  Failuer");
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }
            
        }
        [HttpGet("Get:TripBy(Id)")]
        public async Task<IActionResult> GetTripById(int id)
        {
            if (id == 0)
            {
                return BadRequest("Invalid Trip ID . trip ID must be greater than zero");
            }
            try
            {
                var result = await _tripService.GetTripByIdAsync(id);

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
        [HttpPut("CancelTrip( tripId)")]
        public async Task<IActionResult> DeleteTrip(int tripId)
        {
            if (tripId == 0)
            {
                return BadRequest("Invalid  trip  ID must be greater than zero");
            }
            try
            {
                var result = await _tripService.DeleteTripAsync(tripId);

                if (result)
                {

                    return Ok(new { message = "Cancel Trip Successfuly" });
                }
                else
                {
                    return BadRequest("Cancel Trip Failuer");

                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        }
        [HttpPut("OpenReservation( tripId)")]
        public async Task<IActionResult> OpenReservationAsync(int tripId)
        {
            if (tripId == 0)
            {
                return BadRequest("Invalid  trip  ID must be greater than zero");
            }
            try
            {
                var result = await _tripService.OpenReservationAsync(tripId);

                if (result)
                {

                    return Ok(new { message = "OpenReservationA Trip Successfuly" });
                }
                else
                {
                    return BadRequest("OpenReservation Trip Failuer");

                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        }
        [HttpPut("CloseReservation( tripId)")]
        public async Task<IActionResult> CloseReservationAsync(int tripId)
        {
            if (tripId == 0)
            {
                return BadRequest("Invalid  trip  ID must be greater than zero");
            }
            try
            {
                var result = await _tripService.CloseReservationAsync(tripId);

                if (result)
                {

                    return Ok(new { message = "CloseReservation Trip Successfuly" });
                }
                else
                {
                    return BadRequest("CloseReservation Trip Failuer");

                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        }
        [HttpGet("GetAll Trips")]
        public async Task<IActionResult> GetAllTrips()
        {

            try
            {
                var result = await _tripService.GetAllTripsAsync();

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
        [HttpGet("Get:DriverTrips(driverId)")]
        public async Task<IActionResult> GetDriverTripsAsync(int driverId)
        {
            if (driverId == 0)
            {
                return BadRequest("Invalid driver  ID must be greater than zero");
            }
            try
            {
                var result = await _tripService.GetDriverTripsAsync(driverId);

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
        [HttpPut("Edit:TripAsync")]
        public async Task<IActionResult> UpdateTripAsync(int id, CreateTrip trip)
        {
            if (id == 0 && trip == null)
            {
                return BadRequest("Invalid request. Please provide a valid trip and a non-empty trip.");
            }

            try
            {
                var result = await _tripService.UpdateTripAsync(id, trip);

                if (result)
                {
                    return Ok(new { message = "Trip  Edit successfully" });

                }
                else
                {
                    return BadRequest("Trip  Edit  Failuer.");

                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
    }
}
