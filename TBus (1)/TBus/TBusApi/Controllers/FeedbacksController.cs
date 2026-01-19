using Microsoft.AspNetCore.Mvc;
using Microsoft.VisualBasic;
using TBus.Application.Interfase;
using TBus.Core.DTO.FeedbackDto;
using TBus.Core.Entities;
using TBus.Infrastructure.Service;

namespace TBusApi.Controllers
{
    [Route("api/[Controller]")]
    [ApiController]
    public class FeedbacksController : Controller
    {
        private readonly IFeedbackService _feedbackService;
        public FeedbacksController(IFeedbackService feedbackService)
        {
        _feedbackService = feedbackService;
        }
        [HttpGet("Get:FeedbackBy(Id)")]
        public async Task<IActionResult> GetFeedbackByIdAsync(int id )
        {
            if (id == 0)
            {
                return BadRequest("Invalid user ID. User ID must be greater than zero");
            }
            try
            {
                var result=await _feedbackService.GetFeedbackByIdAsync(id);
              
                    return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }
        }
        [HttpGet("Get:FeedbacksByStudent(Id)")]
        public async Task<IActionResult> GetFeedbacksByStudent(int id )
        {
            if (id == 0)
            {
                return BadRequest("Invalid user ID. User ID must be greater than zero");
            }
            try
            {
                var result=await _feedbackService.GetFeedbacksByStudentAsync(id);
              
                    return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }
        }
        [HttpGet("Get:AllFeedbacks")]
        public async Task<IActionResult> GetAllFeedbacks()
        {
            try
            {
                var result=await _feedbackService.GetAllFeedbacksAsync();
              
                    return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }
        }
        [HttpPost(":SubmitFeedback")]
        public async Task<IActionResult> SubmitFeedback([FromBody]FeedbacDto feedback)
        {
            if (feedback == null)
            {

                return BadRequest("Feedback data is required.");
            }
            try
            {
                var result=await _feedbackService.SubmitFeedbackAsync(feedback);
                if (result)
                {
                    return Ok(new {message= "SubmitFeedback Succesfuly"});
                }
                else
                {
                  return Ok(new { message = "SubmitFeedback Failuer" });

                }
            }
            catch (Exception ex)
            {

                return StatusCode(500,ex.Message);
            }

        }
        [HttpDelete("Delete Feedback ")]
        public async Task<IActionResult> DeleteFeedbackAsync(int id)
        {
            if (id == 0)
            {
                return BadRequest("Invalid user ID. User ID must be greater than zero");
            }
            try
            {
                bool result = await _feedbackService.DeleteFeedbackAsync(id);
                if (result)
                {
                    return Ok(new { message = "Delete Feedback Succesfuly" });
                }
                else
                {
                    return Conflict(new { message = "The Feedback does not exist" }); 

                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }

        }


    }
}
