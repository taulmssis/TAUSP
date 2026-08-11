namespace TAUPortal.Models.Tables
{
    public class Faculty
    {
        public int ID { get; set; }

        public required string Name { get; set; }

        public ICollection<Department> Departments { get; set; } = new List<Department>();
    }
}
