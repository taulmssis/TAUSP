namespace TAUPortal.Models.Tables
{
    public class Assignment
    {
        public int ID { get; set; }

        public string? Description { get; set; }

        public DateTime CreatedAt { get; set; }

        public DateTime Deadline {  get; set; }

        public bool AllowLateSubmission { get; set; }

        public bool AllowResubmission { get; set; }

        public Assessment Assessment { get; set; } = null!;

        public ICollection<AssignmentMaterial> Materials { get; set; } = new List<AssignmentMaterial>();

        public ICollection<StudentSubmission> Submissions { get; set; }  = new List<StudentSubmission>();
    }
}
