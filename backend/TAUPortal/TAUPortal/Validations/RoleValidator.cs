using TAUPortal.Models.Tables;
using TAUPortal.Models.Enums;
namespace TAUPortal.Validations
{
    public class RoleValidator : IRoleValidator
    {
        public bool IsRoleValidForPerson(RoleType roletype, Person person)
        {
            return roletype switch
            {
                RoleType.Student => person.Student != null,
                RoleType.Instructor => person.Instructor != null,
                RoleType.DepartmentHead => person.Instructor != null,
                RoleType.Admin => true,
                _ => false
            };
        }
    }
}
