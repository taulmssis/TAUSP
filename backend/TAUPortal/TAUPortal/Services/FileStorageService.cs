namespace TAUPortal.Services
{
    using TAUPortal.Interfaces;
    using TAUPortal.Models.Common;
    using TAUPortal.Models.Enums;

    public class FileStorageService : IFileStorageService
    {
        private const long DefaultMaxFileSizeBytes = 100L * 1024 * 1024;

        private static readonly HashSet<string> DefaultAllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
        {
            ".pdf", ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".txt", ".csv",
            ".zip", ".rar", ".7z", ".png", ".jpg", ".jpeg", ".gif", ".bmp",
            ".md", ".java", ".py", ".c", ".cpp", ".h", ".hpp", ".cs", ".js", ".ts",
            ".json", ".xml", ".sql", ".ipynb"
        };

        private readonly string _basePath;
        private readonly string _baseUrl;
        private readonly long _maxFileSizeBytes;
        private readonly HashSet<string> _allowedExtensions;

        public FileStorageService(IConfiguration config)
        {
            _basePath = config["FileStorage:BasePath"]
                ?? throw new InvalidOperationException("FileStorage:BasePath is not configured.");
            _baseUrl = config["FileStorage:BaseUrl"]
                ?? throw new InvalidOperationException("FileStorage:BaseUrl is not configured.");
            _maxFileSizeBytes = config.GetValue<long?>("FileStorage:MaxFileSizeBytes") ?? DefaultMaxFileSizeBytes;

            var configuredExtensions = config.GetSection("FileStorage:AllowedExtensions").Get<string[]>();
            _allowedExtensions = configuredExtensions is { Length: > 0 }
                ? new HashSet<string>(configuredExtensions, StringComparer.OrdinalIgnoreCase)
                : DefaultAllowedExtensions;
        }

        public async Task<ServiceResult<string>> SaveFileAsync(IFormFile file, string folder)
        {
            if (file.Length == 0)
                return Fail("The uploaded file is empty.");

            if (file.Length > _maxFileSizeBytes)
                return Fail($"The uploaded file exceeds the maximum allowed size of {_maxFileSizeBytes / (1024 * 1024)}MB.");

            var extension = Path.GetExtension(file.FileName);
            if (string.IsNullOrEmpty(extension) || !_allowedExtensions.Contains(extension))
                return Fail($"Files of type '{extension}' are not allowed.");

            var targetDir = Path.Combine(_basePath, folder);
            Directory.CreateDirectory(targetDir);

            // Never trust the client-supplied file name as a path component (it can
            // contain "..", absolute paths, or separators and escape targetDir via
            // Path.Combine). Keep only the extension and generate the rest ourselves;
            // the original name is preserved separately (see SubmissionFile.Title) for
            // display only, never for building a path.
            var storedFileName = $"{Guid.NewGuid():N}{extension}";
            var filePath = Path.Combine(targetDir, storedFileName);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            return new ServiceResult<string> { Success = true, Data = $"{_baseUrl}/{folder}/{storedFileName}" };
        }

        public string ResolvePhysicalPath(string fileUrl)
        {
            if (!fileUrl.StartsWith(_baseUrl + "/", StringComparison.Ordinal))
                throw new ArgumentException("Unrecognized file URL.", nameof(fileUrl));

            var relative = fileUrl[(_baseUrl.Length + 1)..].Replace('/', Path.DirectorySeparatorChar);
            var fullPath = Path.GetFullPath(Path.Combine(_basePath, relative));

            // Defense in depth: the relative segment always comes from our own DB-stored
            // URL rather than directly from a client, but this keeps a future caller from
            // being able to break out of the storage root.
            var root = Path.GetFullPath(_basePath) + Path.DirectorySeparatorChar;
            if (!fullPath.StartsWith(root, StringComparison.Ordinal))
                throw new ArgumentException("Resolved path escapes storage root.", nameof(fileUrl));

            return fullPath;
        }

        private static ServiceResult<string> Fail(string message)
            => new() { Success = false, ErrorType = ErrorType.Validation, ErrorMessage = message };
    }
}
