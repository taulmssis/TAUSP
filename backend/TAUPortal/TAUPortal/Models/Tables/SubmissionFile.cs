namespace TAUPortal.Models.Tables
{
    public class SubmissionFile
    {
        public int ID { get; set; }

        public int SubmissionID { get; set; }

        public required string FileURL { get; set; }

        public DateTime UploadedAt { get; set; }

        public StudentSubmission Submission { get; set; } = null!; 
    }
}
