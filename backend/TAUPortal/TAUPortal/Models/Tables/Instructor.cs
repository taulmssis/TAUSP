namespace TAUPortal.Models.Tables
{
    public class Instructor
    {
        public int ID {  get; set; }

        public int PersonID { get; set; }

        public Person Person { get; set; } = null!;

        public int DepartmentID { get; set; }   

        public Department Department { get; set; } = null!;

        public ICollection<Section> Sections { get; set; }  = new List<Section>();
    }
}
