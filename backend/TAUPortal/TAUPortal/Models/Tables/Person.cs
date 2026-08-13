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

    }
}
