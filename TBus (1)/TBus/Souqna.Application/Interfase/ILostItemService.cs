using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TBus.Core.DTO.LostItemDto;
using TBus.Core.Entities;

namespace TBus.Application.Interfase
{
    public interface ILostItemService
    {
        Task<bool> ReportLostItemAsync(ReportLostItems lostItem);
        Task<IEnumerable<LostItemDto>> GetLostItemsByStudentAsync(int studentId);
        Task<IEnumerable<LostItemDto>> GetAllLostItemsAsync();
        Task<bool> UpdateLostItemStatusAsync(int itemId, string status);
        Task<bool> UpdateLostItemAsync(
      int itemId,
      string status,
      string? adminReply = null,
      string? attachmentUrl = null
  );
        // توصيات مهمة
        Task<LostItemDto?> GetLostItemByIdAsync(int itemId);
        Task<bool> DeleteLostItemAsync(int itemId);
        Task<IEnumerable<LostItemDto>> SearchLostItemsAsync(LostItemDto filter);
    }
}
