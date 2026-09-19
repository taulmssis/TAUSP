namespace TAUPortal.Models.Tables
{
    // Staff (Instructor / DepartmentHead) counterpart of AnnouncementRead. One row per
    // (Announcement, Person) pair once that staff member has opened the announcement -
    // existence of the row means "read", absence means unread.
    //
    // Keyed by PersonID rather than InstructorID on purpose: the JWT only carries the
    // person (CallerContext.PersonId), and a DepartmentHead is the same Person as their
    // Instructor row, so one key covers both roles and survives a role change.
    //
    // Kept as its own table instead of widening AnnouncementRead (StudentID is required
    // there and already backs the live student feed), so this is purely additive - no
    // change to the existing student table, its unique index or its data.
    public class StaffAnnouncementRead
    {
        public int ID { get; set; }

        public int AnnouncementID { get; set; }

        public int PersonID { get; set; }

        public DateTime ReadAt { get; set; }

        public Announcement Announcement { get; set; } = null!;

        public Person Person { get; set; } = null!;
    }
}
