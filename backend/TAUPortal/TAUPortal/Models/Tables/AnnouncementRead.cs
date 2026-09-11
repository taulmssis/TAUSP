namespace TAUPortal.Models.Tables
{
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
