using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.DTO.Complaint;
using TBus.Core.Entities;

namespace TBus.Application.Interfase
{
    public interface IComplaintService
    {
        Task<bool> SubmitComplaintAsync(SubmitComplaint complaint);
        Task<IEnumerable<Complaint>> GetStudentComplaintsAsync(int studentId);
        Task<IEnumerable<Complaint>> GetAllComplaintsAsync(); // Admin
        Task<bool> UpdateComplaintStatusAsync(int complaintId, string status);
    }
}
