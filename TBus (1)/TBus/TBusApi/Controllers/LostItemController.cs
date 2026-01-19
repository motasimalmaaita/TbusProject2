using Microsoft.AspNetCore.Mvc;
using TBus.Application.Interfase;
using TBus.Core.DTO.LostItemDto;
using TBus.Core.DTO.ReservationDto;
using TBus.Core.Entities;
using TBus.Infrastructure.Service;

namespace TBusApi.Controllers
{
    [Route("api/[Controller]")]
    [ApiController]
    public class LostItemController : Controller
    {
        private readonly ILostItemService _lostItemService;
        public LostItemController(ILostItemService lostItemService)
        {
            _lostItemService = lostItemService;
        }
        [HttpPost("ReportLostItem")]
        public async Task<IActionResult> ReportLostItemAsync(ReportLostItems lostItemDto)
        {
            if (lostItemDto == null)
            {
                return BadRequest("LostItem data is required.");

            }
            try
            {
                bool result = await _lostItemService.ReportLostItemAsync(lostItemDto);
                if (result)
                {

                    return Ok(new { message = "Report LostItem  Successfully" });
                }
                else
                {
                    return Ok(new { message = "Report LostItem Failuer" });

                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }
        }
        [HttpDelete("Delete LostItem ")]
        public async Task<IActionResult> DeleteLostItem(int id)
        {
            if (id == 0)
            {
                return BadRequest("Invalid LostItem ID. LostItem ID must be greater than zero");
            }
            try
            {
                bool result = await _lostItemService.DeleteLostItemAsync(id);
                if (result)
                {
                    return Ok(new { message = "Delete LostItem Succesfuly" });
                }
                else
                {
                    return Conflict(new { message = "The LostItem does not exist" });

                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }

        }
        [HttpGet("Get:AllLostItems")]
        public async Task<IActionResult> GetAllLostItemsAsync()
        {
            try
            {
                var result = await _lostItemService.GetAllLostItemsAsync();

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        }    
        [HttpGet("Get:LostItemById")]
        public async Task<IActionResult> GetLostItemByIdAsync( int id)
        {
            if (id == 0)
            {
                return BadRequest("Invalid LostItem ID. LostItem ID must be greater than zero");
            }
            try
            {
                var result = await _lostItemService.GetLostItemByIdAsync(id);

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        }
        [HttpGet("Get:LostItemsByStudent")]
        public async Task<IActionResult> GetLostItemsByStudentAsync( int id)
        {
            if (id == 0)
            {
                return BadRequest("Invalid LostItem ID. LostItem ID must be greater than zero");
            }
            try
            {
                var result = await _lostItemService.GetLostItemsByStudentAsync(id);

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        }
        [HttpPost("SearchLostItemsAsync")]
        public async Task<IActionResult> SearchLostItemsAsync([FromBody]LostItemDto filter)
        {
            if (filter == null)
            {
                return BadRequest("filter data is required.");

            }
            try
            {
                var result = await _lostItemService.SearchLostItemsAsync(filter);

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        }
        [HttpPut("Update LostItem Status")]

        public async Task<IActionResult> UpdateLostItemStatusAsync(int itemId,string stutes)
        {
            if (itemId <= 0)
            {
                return BadRequest(new { message = "Invalid item ID." });
            }

            if (string.IsNullOrWhiteSpace(stutes))
            {
                return BadRequest(new { message = "Status is required." });
            }
            try
            {
                var result=await _lostItemService.UpdateLostItemStatusAsync(itemId, stutes);

                if (result)
                {
                    return Ok(new { message = "Lost item status updated successfully." });
                }
                else
                {
                    return Ok(new { message = "Lost item status updated Failuer." });
                }




            }
            catch (Exception ex)
            {

                return StatusCode(500,ex.Message);
            }
        } 
        [HttpPut("Update Lost Item")]

        public async Task<IActionResult> UpdateLostItemAsync(int itemId, string status, string? adminReply = null, string? attachmentUrl = null)
        {
            if (itemId <= 0)
            {
                return BadRequest(new { message = "Invalid item ID." });
            }

            if (string.IsNullOrWhiteSpace(status))
            {
                return BadRequest(new { message = "Status is required." });
            }
            try
            {
                var result=await _lostItemService.UpdateLostItemAsync(itemId,status,adminReply,attachmentUrl);

                if (result)
                {
                    return Ok(new { message = "Lost item status updated successfully." });
                }
                else
                {
                    return Ok(new { message = "Lost item status updated Failuer." });
                }




            }
            catch (Exception ex)
            {

                return StatusCode(500,ex.Message);
            }
        }
    }
}
