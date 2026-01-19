using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.DTO.PollDto;
using TBus.Core.Entities;

namespace TBus.Application.Interfase
{
    public interface IPollService
    {
        Task<bool> CreatePollAsync(PollDto poll);
        Task<bool> UpdatePollAsync(int id, PollDto poll);
        Task<bool> DeletePollAsync(int id);

        Task<bool> AddOptionAsync(int pollId, string optionText);
        Task<bool> ClosePollAsync(int pollId);
        Task<IEnumerable<GetOption>> GetOptionPolls(int pollId);        //جلب حميع الخيارات الخاصه استطلاع معين


        Task<IEnumerable<PollDto>> GetActivePollsAsync();
        Task<bool> VoteAsync(int studentId, int pollId, int optionId);
    }
}
