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

            var filePath = Path.Combine(targetDir, file.FileName);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            return $"{_baseUrl}/{folder}/{file.FileName}";
        }
    }
}