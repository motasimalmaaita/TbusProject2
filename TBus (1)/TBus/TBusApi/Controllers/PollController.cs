using Microsoft.AspNetCore.Mvc;
using TBus.Application.Interfase;
using TBus.Core.DTO.PollDto;
using TBus.Core.DTO.TripDto;
using TBus.Core.Entities;
using TBus.Infrastructure.Service;

namespace TBusApi.Controllers
{
    [Route("api/[Controller]")]
    [ApiController]
    public class PollController : Controller
    {
        private readonly IPollService _pollService;
        public PollController(IPollService pollService)
        {
            _pollService = pollService;
        }
        [HttpPost("CreatePoll")]
        public async Task<IActionResult> CreatePoll(PollDto poll)
        {
            if (poll == null)
            {
                return BadRequest("Poll data is required.");
            }
            try
            {

                var result = await _pollService.CreatePollAsync(poll);
                if (result)
                {
                    return Ok(new { message = "Creat Poll  Successfully" });
                }
                else
                {
                    return BadRequest("Creat Poll  Failuer");
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }

        }

        [HttpDelete("Delete Poll")]
        public async Task<IActionResult> DeletePoll(int id)
        {
            if (id == 0)
            {
                return BadRequest("Invalid Poll ID. Poll ID must be greater than zero");
            }
            try
            {
                bool result = await _pollService.DeletePollAsync(id);
                if (result)
                {
                    return Ok(new { message = "Delete Poll Succesfuly" });
                }
                else
                {
                    return Ok(new { message = "Delete Poll Failuer" });

                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }

        }

        [HttpGet("Get Active Polls")]
        public async Task<IActionResult> GetActivePolls()
        {

            try
            {
                var result = await _pollService.GetActivePollsAsync();

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
        [HttpPut("Update:Poll")]
        public async Task<IActionResult> UpdatePoll(int id, PollDto poll)
        {
            if (id == 0 && poll==null)
            {
                return BadRequest("Invalid request. Please provide a valid poll ID and a non-empty Poll.");
            }

            try
            {
                var result = await _pollService.UpdatePollAsync(id,poll);

                if (result)
                {
                    return Ok(new { message = "Poll  updated successfully" });

                }
                else
                {
                    return BadRequest("Poll updated Failuer.");

                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        } 
        [HttpPut("Close Poll")]
        public async Task<IActionResult> ClosePoll(int id)
        {
            if (id == 0 )
            {
               return BadRequest("Invalid poll ID . poll ID must be greater than zero");
                
            }

            try
            {
                var result = await _pollService.ClosePollAsync(id);

                if (result)
                {
                    return Ok(new { message = "Close Poll successfully" });

                }
                else
                {
                    return BadRequest("Close Poll Failuer.");

                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
        [HttpPost("AddOption")]
        public async Task<IActionResult> AddOptionAsync(int pollId,string option)
        {
            if (string.IsNullOrEmpty(option) && pollId == 0)
            {
                return BadRequest("Invalid request. Please provide a valid poll ID and a non-empty option.");
            }
            try
            {

                var result=await _pollService.AddOptionAsync(pollId,option);

                if (result)
                {
                    return Ok(new { message = "Add Option  successfully" });

                }
                else
                {
                    return BadRequest("Add Option  Failuer.");

                }
            }
            catch (Exception ex)
            {
                return StatusCode(500,ex.Message);
            }
        }
        //جلب حميع الخيارات الخاصه استطلاع معين
        [HttpGet("Get:OptionPollsByPollId")]
        public async Task<IActionResult> GetOptionPolls(int id)
        {
            if (id == 0)
            {
                return BadRequest("Invalid Poll ID. Poll ID must be greater than zero");
            }
            try
            {
                var result = await _pollService.GetOptionPolls(id);

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }
        }

        [HttpPost("VoteAsync")]
        public async Task<IActionResult> VoteAsync(int studentId, int pollId, int optionId)
        {
            if (studentId==0&& pollId == 0&&optionId==0)
            {
                return BadRequest("Invalid  studentId and pollId and optionId. ID must be greater than zero");
            }
            try
            {

                var result=await _pollService.VoteAsync(studentId,pollId,optionId);

                if (result)
                {
                    return Ok(new { message = "Add Option  successfully" });

                }
                else
                {
                    return BadRequest("Add Option  Failuer.");

                }
            }
            catch (Exception ex)
            {
                return StatusCode(500,ex.Message);
            }
        }
    }

}
