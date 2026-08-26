namespace TAUPortal.Models.Tables
{
    public class University
    {
        public int ID { get; set; }

        public required string Name { get; set; }

        public decimal MaxCreditsPerSemester { get; set; }

        public int MaxRetakesPerSemester { get; set; }

        public int MaxRetakes { get; set; }

        public ICollection<Department> Departments { get; set; } = new List<Department>();

        public ICollection<UniversityGpaPolicy> GpaPolicies { get; set; } = new List<UniversityGpaPolicy>();
    }
}