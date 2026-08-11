namespace TAUPortal.Models.Tables
{
    public class AssignmentMaterial
    {
        public int ID { get; set; }
        public int AssignmentID { get; set; }

        public string? Title { get; set; }

        public required string FileURL { get; set; }

        public DateTime UploadedAt { get; set; }

        public Assignment Assignment { get; set; } = null!;
    }
}
