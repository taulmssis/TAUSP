using TAUPortal.Models.Common;
namespace TAUPortal.Models.Tables
{
    public class User : IAuditable
    {
        public int ID {  get; set; }

        public required string FirstName { get; set; }

        public required string LastName { get; set; }

        public required string FatherName { get; set; }

        public required string Username { get; set; }

        public int RoleID { get; set; }

        public DateOnly BirthDate { get; set; }

        public required string PasswordHash { get; set; }

        public required string Email { get; set; }

        public string? Phone {  get; set; }

        public bool IsActive { get; set; }

        public DateTime CreatedAt { get; set; }

        public DateTime UpdatedAt { get; set; }

        public Role Role { get; set; } = null!;

        public Student? Student { get; set; }

        public Instructor? Instructor { get; set; }

        public ICollection<Announcement> Announcements { get; set; } = new List<Announcement>(); 

    }
}
