using Microsoft.AspNetCore.Mvc;
using TBus.Application.Interfase;
using TBus.Infrastructure.Service;



namespace TBusApi.Controllers
{
    [ApiController]
    [Route("api/[Controller]")]
    public class TrackingController : Controller
    {
        private readonly ITrackingService _trackingService;

        public TrackingController(ITrackingService trackingService)
        {
            _trackingService = trackingService;
        }
        [HttpPut("ReceiveGpsUpdate")]
        public async Task<IActionResult> ReceiveGpsUpdateAsync(int busId, double latitude, double longitude, double speed, DateTime timestamp)
        {
            if (busId == 0)
            {
                return BadRequest("Invalid bus ID. bus ID must be greater than zero");
            } 
            if (speed ==0 )
            {
                return BadRequest("Invalid speed. speed must be greater than zero");
            }    
            if (longitude==0)
            {
                return BadRequest("Invalid longitude.must be greater than zero");
            } 
            if (latitude==0)
            {
                return BadRequest("Invalid latitude. latitude must be greater than zero");
            }

            try
            {

                var result=await _trackingService.ReceiveGpsUpdateAsync(busId, latitude, longitude, speed, timestamp);
                if (result)
                {
                    return Ok(new { message = "ReceiveGpsUpdateAsync Succesfuly" });
                }
                else
                {
                    return Ok(new { message = "ReceiveGpsUpdateAsync Failuer" });
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500,ex.Message);
            }
        }
        [HttpGet("Get:LatestLocation(busId)")]
        public async Task<IActionResult> GetLatestLocationAsync(int busId)
        {
            if (busId == 0)
            {
                return BadRequest("Invalid bus ID . bus ID must be greater than zero");
            }
            try
            {
                var result = await _trackingService.GetLatestLocationAsync(busId);

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        } 
        [HttpGet("Get:IsBusOnline(busId)")]
        public async Task<IActionResult> IsBusOnlineAsync(int busId)
        {
            if (busId == 0)
            {
                return BadRequest("Invalid bus ID . bus ID must be greater than zero");
            }
            try
            {
                var result = await _trackingService.IsBusOnlineAsync(busId);

                if (result)
                {
                    return Ok(new {message= "Is Bus Online" });
                }
                else
                {        
                    return Ok(new {message= "Is Bus Offline" });

                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        }
    }
}
