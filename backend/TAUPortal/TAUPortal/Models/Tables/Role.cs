using TAUPortal.Models.Enums;

namespace TAUPortal.Models.Tables
{
    public class Role
    {
        public int ID { get; set; }
        
        public RoleType RoleName { get; set; }

        public ICollection<User> Users { get; set; } = new List<User>();
    }
}
