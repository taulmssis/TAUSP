using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Department;
using TAUPortal.Interfaces;

namespace TAUPortal.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class DepartmentsController : ControllerBase
    {
        private readonly IDepartmentService _departmentService;

        public DepartmentsController(IDepartmentService departmentService)
        {
            _departmentService = departmentService;
        }

        // GET: api/departments
        [HttpGet]
        public async Task<ActionResult<List<DepartmentDetailsDto>>> GetDepartments()
        {
            var departments = await _departmentService.GetDepartmentsAsync();

            return Ok(departments);
        }

        // GET: api/departments/1
        [HttpGet("{departmentId:int}")]
        public async Task<ActionResult<DepartmentDetailsDto>> GetDepartment(int departmentId)
        {
            var department = await _departmentService.GetDepartmentByIdAsync(departmentId);

            if (department == null)
                return NotFound("Department not found.");

            return Ok(department);
        }

        // POST: api/departments/create-department
        [HttpPost("create-department")]
        public async Task<ActionResult<DepartmentDetailsDto>> CreateDepartment(
            DepartmentCreateDto request)
        {
            var department = await _departmentService.CreateDepartmentAsync(request);

            if (department == null)
                return BadRequest("Invalid FacultyId or DepartmentHeadId.");

            return CreatedAtAction(
                nameof(GetDepartment),
                new { departmentId = department.DepartmentId },
                department);
        }

        // PUT: api/departments/1
        [HttpPut("{departmentId:int}/update")]
        public async Task<ActionResult<DepartmentDetailsDto>> UpdateDepartment(
            int departmentId,
            DepartmentUpdateDto request)
        {
            var department = await _departmentService
                .UpdateDepartmentByIdAsync(departmentId, request);

            if (department == null)
                return NotFound("Department not found or referenced entity does not exist.");

            return Ok(department);
        }

        // DELETE: api/departments/1
        [HttpDelete("{departmentId:int}")]
        public async Task<ActionResult<DepartmentDetailsDto>> DeleteDepartment(
            int departmentId)
        {
            var result = await _departmentService.DeleteDepartmentAsync(departmentId);

            if (!result.Success)
                return NotFound(result.ErrorMessage);

            return Ok(result.Data);
        }
    }
}