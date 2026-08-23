namespace TAUPortal.Models.Tables
{
    public class SubmissionFile
    {
        public int ID { get; set; }

        public int SubmissionID { get; set; }

        public string? Title { get; set; }

        public required string FileURL { get; set; }

        public StudentSubmission StudentSubmission { get; set; } = null!; 
    }
}
