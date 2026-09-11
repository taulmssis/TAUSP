namespace TAUPortal.Models.Tables
{
    // One row per (Announcement, Student) pair once that student has opened the
    // announcement - existence of the row means "read". There is intentionally no
    // "unread" row; absence of a row for a given student+announcement means unread.
    public class AnnouncementRead
    {
        public int ID { get; set; }

        public int AnnouncementID { get; set; }

        public int StudentID { get; set; }

        public DateTime ReadAt { get; set; }

        public Announcement Announcement { get; set; } = null!;

        public Student Student { get; set; } = null!;
    }
}
