namespace TAUPortal.Services
{
    using TAUPortal.Interfaces;

    public class FileStorageService : IFileStorageService
    {
        private readonly string _basePath;
        private readonly string _baseUrl;

        public FileStorageService(IConfiguration config)
        {
            _basePath = config["FileStorage:BasePath"]
                ?? throw new InvalidOperationException("FileStorage:BasePath is not configured.");
            _baseUrl = config["FileStorage:BaseUrl"]
                ?? throw new InvalidOperationException("FileStorage:BaseUrl is not configured.");
        }

        public async Task<string> SaveFileAsync(IFormFile file, string folder)
        {
            var targetDir = Path.Combine(_basePath, folder);
            Directory.CreateDirectory(targetDir);

            // Never trust the client-supplied file name as a path component (it can
            // contain "..", absolute paths, or separators and escape targetDir via
            // Path.Combine). Keep only the extension and generate the rest ourselves;
            // the original name is preserved separately (see SubmissionFile.Title) for
            // display only, never for building a path.
            var extension = Path.GetExtension(file.FileName);
            var storedFileName = $"{Guid.NewGuid():N}{extension}";

            var filePath = Path.Combine(targetDir, storedFileName);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            return $"{_baseUrl}/{folder}/{storedFileName}";
        }
    }
}