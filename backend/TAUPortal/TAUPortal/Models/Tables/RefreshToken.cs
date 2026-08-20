namespace TAUPortal.Models.Tables
{
    public class RefreshToken
    {
        public int ID { get; set; }

        public int UserID { get; set; }

        public required string TokenHash { get; set; }

        public DateTime CreatedAt { get; set; }

        public DateTime ExpiresAt { get; set; }

        public DateTime LastUsedAt { get; set; }

        public DateTime? RevokedAt { get; set; }

        public int? ReplacedByTokenID { get; set; }

        public User User { get; set; } = null!;

        public RefreshToken? ReplacedByToken { get; set; }
    }
}