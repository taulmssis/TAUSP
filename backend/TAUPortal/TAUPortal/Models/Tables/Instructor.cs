namespace TAUPortal.Models.Tables
{
    public class Instructor
    {
        public int ID {  get; set; }

        public int UserID { get; set; } 

        public int DepartmentID { get; set; }   

        public User User { get; set; } = null!;

        public Department Department { get; set; } = null!;

        public ICollection<Section> Sections { get; set; }  = new List<Section>();
    }
}
