using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IFileStorageService
    {
        Task<ServiceResult<string>> SaveFileAsync(IFormFile file, string folder);

        /// <summary>Maps a URL previously returned by SaveFileAsync back to its physical path on disk.</summary>
        string ResolvePhysicalPath(string fileUrl);
    }
}
