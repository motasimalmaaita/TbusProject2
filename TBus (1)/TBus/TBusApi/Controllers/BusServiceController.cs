using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TBus.Application.Interfase;
using TBus.Core.DTO.DtoBuse;
using TBus.Core.Entities;

namespace TBusApi.Controllers
{
    [Route("api/[Controller]")]
    [ApiController]
    public class BusServiceController : Controller
    {
        private readonly IBusService _busService;
        public BusServiceController(IBusService busService)
        {
            _busService = busService;

        }


        [HttpPost("(+)AddBuses")]
        
        public async Task<IActionResult> AddBuses([FromBody] AddBusDto bus)
        {
            try
            {
                if (bus == null)
                {
                    return BadRequest("Information not Found");
                }

                await _busService.AddBusAsync(bus);

                return Ok(new { message = "Add Bouses seccesfuly" });

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        }


        [HttpPost("AssignTripToBus")]
        public async Task<IActionResult> AssignTripToBus(int buseId, int TripId)
        {
            if (buseId < 0 && TripId < 0)
            {
                return BadRequest("Most inter Id Exists");

            }

            try
            {
                var result = await _busService.AssignTripToBusAsync(buseId, TripId);
                if (result)
                {
                    return Ok(new { message = "Assign Trip To Bus seccesfuly" });
                }
                else
                {
                    return BadRequest("Assign Trip To Bus Feiler ");
                }
            }
            catch (Exception ex)
            {

                return StatusCode(500, ex.Message);


            }

        }
        [HttpPut("Update Bus")]
        public async Task<IActionResult> UpdateBus(AddBusDto buse, int i)
        {
            if (buse == null && i < 0)
            {
                return BadRequest("Most Enter Id Buses Exestes");
            }
            try
            {
                var result = await _busService.UpdateBusAsync(buse, i);
                if (result)
                {
                    return Ok(new { message = "Update buse Succesfuly" });

                }
                else
                {
                    return BadRequest("Update Buse Failuer");
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
        [HttpDelete]
        public async Task<IActionResult> DeleteBus(int id)
        {
            if (id == 0)
            {
                return BadRequest("Plese Enter your Id  buses");
            }
            try
            {

                var result=await _busService.DeleteBusAsync(id);
                if (result)
                {
                    return Ok(new { message = "Delete Buse Succesfuly"});

                }
                else
                {
                    return BadRequest("Delete Buse Failuer");
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }

        }


        [HttpGet("GetAllBuse")]
        [Authorize(Roles = "Admin,PendingDriver")]
        public async Task<IActionResult> GetAllBuse()
        {
            
            try
            {
                var result=await _busService.GetAllBusesAsync();

                return Ok(result);

            }catch(Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
        [HttpGet("GetBuseById")]
        public async Task<IActionResult>GetBuseById(int id)
        {
            if(id < 0)
            {
                return BadRequest("Please Enter Your Buses Id");
            }
            try
            {
                var result=await _busService.GetBusByIdAsync(id);

                return Ok(result);

            }catch(Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        } 
        [HttpGet("GetBusSeatCapacityAsync")]
        public async Task<IActionResult> GetBusSeatCapacityAsync(int id)
        {
            if(id < 0)
            {
                return BadRequest("Please Enter Your Buses Id");
            }
            try
            {
                var result=await _busService.GetBusSeatCapacityAsync(id);

                return Ok(result);

            }catch(Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
        [HttpGet("BusExists")]
        public async Task<IActionResult> BusExistsAsync(int id)
        {
            if(id < 0)
            {
                return BadRequest("Please Enter Your Buses Id");
            }
            try
            {
                var result=await _busService.BusExistsAsync(id);

                if (result)
                {
                return Ok(new {message= "Yes Bus Exists" });

                }
                else
                {
                    return BadRequest("No Bus is not Exists");
                }

            }catch(Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
        [HttpGet("GetBusTrips")]
        public async Task<IActionResult> GetBusTripsAsync(int id)
        {
            if(id < 0)
            {
                return BadRequest("Please Enter Your Buses Id");
            }
            try
            {
                var result=await _busService.GetBusTripsAsync(id);

                
                return Ok(result);

             

            }catch(Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
    }
}
