using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.DTO.FeedbackDto;
using TBus.Core.Entities;

namespace TBus.Application.Interfase
{
    public interface IFeedbackService
    {
        Task<bool> SubmitFeedbackAsync(FeedbacDto feedback);
        Task<IEnumerable<Feedback>> GetFeedbacksByStudentAsync(int studentId);
        Task<IEnumerable<Feedback>> GetAllFeedbacksAsync();

        // إاختيارية مهمة
        Task<Feedback?> GetFeedbackByIdAsync(int id);//لل ادمن 
        Task<bool> DeleteFeedbackAsync(int id);
        Task<IEnumerable<Feedback>> FilterFeedbackAsync(Feedback filter);// اختياري للادمن
    }
}
