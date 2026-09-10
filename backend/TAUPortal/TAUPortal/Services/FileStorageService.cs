namespace TAUPortal.Services
{
    using TAUPortal.Interfaces;
    using TAUPortal.Models.Common;
    using TAUPortal.Models.Enums;

    public class FileStorageService : IFileStorageService
    {
        private const long DefaultMaxFileSizeBytes = 100L * 1024 * 1024;


        private static readonly Dictionary<string, byte[][]> MagicBytesByExtension = new(StringComparer.OrdinalIgnoreCase)
        {
            [".pdf"] = new[] { new byte[] { 0x25, 0x50, 0x44, 0x46 } },                               // %PDF
            [".png"] = new[] { new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A } },
            [".jpg"] = new[] { new byte[] { 0xFF, 0xD8, 0xFF } },
            [".jpeg"] = new[] { new byte[] { 0xFF, 0xD8, 0xFF } },
            [".gif"] = new[] { new byte[] { 0x47, 0x49, 0x46, 0x38 } },                               // GIF8
            [".bmp"] = new[] { new byte[] { 0x42, 0x4D } },                                           // BM
            [".zip"] = new[] { new byte[] { 0x50, 0x4B, 0x03, 0x04 }, new byte[] { 0x50, 0x4B, 0x05, 0x06 }, new byte[] { 0x50, 0x4B, 0x07, 0x08 } },
            [".docx"] = new[] { new byte[] { 0x50, 0x4B, 0x03, 0x04 } },                              // OOXML = zip container
            [".pptx"] = new[] { new byte[] { 0x50, 0x4B, 0x03, 0x04 } },
            [".xlsx"] = new[] { new byte[] { 0x50, 0x4B, 0x03, 0x04 } },
            [".doc"] = new[] { new byte[] { 0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1 } },        // legacy OLE compound file
            [".ppt"] = new[] { new byte[] { 0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1 } },
            [".xls"] = new[] { new byte[] { 0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1 } },
            [".rar"] = new[] { new byte[] { 0x52, 0x61, 0x72, 0x21, 0x1A, 0x07 } },                    // "Rar!"
            [".7z"] = new[] { new byte[] { 0x37, 0x7A, 0xBC, 0xAF, 0x27, 0x1C } },
        };

        private static readonly HashSet<string> TextExtensionsWithoutSignature = new(StringComparer.OrdinalIgnoreCase)
        {
            ".txt", ".csv", ".md", ".json", ".xml", ".py", ".java", ".c", ".cpp",
            ".h", ".hpp", ".cs", ".js", ".ts", ".sql", ".ipynb"
        };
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

            if (MagicBytesByExtension.TryGetValue(extension, out var signatures))
            {
                var header = new byte[16];
                int bytesRead;

                await using (var headerStream = file.OpenReadStream())
                {
                    bytesRead = await headerStream.ReadAsync(header.AsMemory(0, header.Length));
                }

                var matchesSignature = signatures.Any(sig =>
                    bytesRead >= sig.Length && header.AsSpan(0, sig.Length).SequenceEqual(sig));

                if (!matchesSignature)
                {
                    return Fail($"The file's content doesn't match its '{extension}' extension.");
                }
            }
            else if (TextExtensionsWithoutSignature.Contains(extension))
            {
                var buffer = new byte[8192];
                int bytesRead;

                await using (var probeStream = file.OpenReadStream())
                {
                    bytesRead = await probeStream.ReadAsync(buffer.AsMemory(0, buffer.Length));
                }

                if (buffer.AsSpan(0, bytesRead).Contains((byte)0))
                {
                    return Fail($"The file's content doesn't look like a valid '{extension}' text file.");
                }
            }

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
