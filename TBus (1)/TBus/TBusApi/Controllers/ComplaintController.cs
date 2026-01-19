using Microsoft.AspNetCore.Mvc;
using TBus.Application.Interfase;
using TBus.Core.DTO.Complaint;
using TBus.Core.DTO.FeedbackDto;
using TBus.Core.Entities;
using TBus.Infrastructure.Service;

namespace TBusApi.Controllers
{
    [ApiController]
    [Route("api/[Controller]")]
    public class ComplaintController : Controller
    {
        private readonly IComplaintService _IComplaintService;
        public ComplaintController(IComplaintService complaintService)
        {
            _IComplaintService = complaintService;
        }

        [HttpPost(":SubmitComplaint")]
        public async Task<IActionResult> SubmitComplaintAsync([FromBody] SubmitComplaint complaint)
        {
            if (complaint == null)
            {

                return BadRequest("Complaint data is required.");
            }
            try
            {
                var result = await _IComplaintService.SubmitComplaintAsync(complaint);
                if (result)
                {
                    return Ok(new { message = "SubmitComplaint Succesfuly" });
                }
                else
                {
                    return Ok(new { message = "SubmitComplaint Failuer" });

                }
            }
            catch (Exception ex)
            {

                return StatusCode(500, ex.Message);
            }
        }
        [HttpGet("Get:AllComplaints")]
        public async Task<IActionResult> GetAllComplaintsAsync()
        {
            try
            {
                var result = await _IComplaintService.GetAllComplaintsAsync();

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }
        }
        [HttpGet("Get:StudentComplaints(StudentId)")]
        public async Task<IActionResult> GetStudentComplaintsAsync(int StudentId)
        {
            if (StudentId == 0)
            {
                return BadRequest("Invalid user ID. User ID must be greater than zero");
            }
            try
            {
                var result = await _IComplaintService.GetStudentComplaintsAsync(StudentId);

                return Ok(result);

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }
        }
        [HttpPut("Update:ComplaintStatus(Id)")]
        public async Task<IActionResult> UpdateComplaintStatusAsync(int complaintId, string status)
        {
            if (complaintId == 0 )
            {
                return BadRequest("Invalid user ID. User ID must be greater than zero");
            }
            if ( string.IsNullOrEmpty(status))
            {
                return BadRequest("Invalid request. non-empty status.");
            }
            try
            {
                var result = await _IComplaintService.UpdateComplaintStatusAsync(complaintId,status);
                if (result)
                {
                    return Ok("Update Complaint Status Succesfuly");

                }
                else
                {
                    return BadRequest("Update Complaint Status Failuer");
                }

            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);

            }
        }
    }
    }
