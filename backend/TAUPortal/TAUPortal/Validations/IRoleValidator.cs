using TAUPortal.Models.Tables;
using TAUPortal.Models.Enums;
namespace TAUPortal.Validations
{
    public interface IRoleValidator
    {
        bool IsRoleValidForPerson(RoleType  roletype, Person person);
    }
}
