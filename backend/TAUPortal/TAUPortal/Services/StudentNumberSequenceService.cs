using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;

namespace TAUPortal.Services
{
    public class StudentNumberSequenceService
    {
        private readonly TAUPortalDbContext _context;

        public StudentNumberSequenceService(TAUPortalDbContext context)
        {
            _context = context;
        }

        public async Task<int> GetNextSequenceAsync(int year, CancellationToken cancellationToken = default)
        {
            var results = await _context.Database
                .SqlQueryRaw<int>(
                    @"INSERT INTO ""StudentNumberSequences"" (""Year"", ""LastValue"")
              VALUES ({0}, 1)
              ON CONFLICT (""Year"")
              DO UPDATE SET ""LastValue"" = ""StudentNumberSequences"".""LastValue"" + 1
              RETURNING ""LastValue""", year)
                .ToListAsync(cancellationToken);

            return results.Single();
        }
    }
}