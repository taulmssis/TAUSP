using TAUPortal.Models.Enums;

namespace TAUPortal.Models.Tables
{
    public class Person
    {
        public int ID { get; set; }

        public required string FirstName { get; set; }

        public required string LastName { get; set; }

        public required string FatherName { get; set; }

        public DateOnly BirthDate { get; set; }

        public string? Phone { get; set; }

        public Gender Gender { get; set; }

        public string? PersonalEmail { get; set; }

        public string? Nationality { get; set; }

        public string? Country { get; set; }

        public string? City { get; set; }

        public string? Address { get; set; }

        public Student? Student { get; set; }
        public Instructor? Instructor { get; set; }
        public User? User { get; set; }
        public ICollection<SectionStaff> SectionStaff { get; set; } = new List<SectionStaff>();

    }
}