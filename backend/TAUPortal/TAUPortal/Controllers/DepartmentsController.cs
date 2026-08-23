using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Department;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class DepartmentsController : ControllerBase
    {
        private readonly IDepartmentService _departmentService;
        public DepartmentsController(IDepartmentService departmentService) => _departmentService = departmentService;

        // GET: api/departments
        [Authorize]
        [HttpGet]
        public async Task<IActionResult> GetDepartments(CancellationToken cancellationToken)
            => Ok(await _departmentService.GetDepartmentsAsync(cancellationToken));

        // GET: api/departments/1
        [Authorize]
        [HttpGet("{departmentId:int}")]
        public async Task<IActionResult> GetDepartment(int departmentId, CancellationToken cancellationToken)
        {
            var result = await _departmentService.GetDepartmentByIdAsync(departmentId, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/departments
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> CreateDepartment(DepartmentCreateDto request, CancellationToken cancellationToken)
        {
            var result = await _departmentService.CreateDepartmentAsync(request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(nameof(GetDepartment), new { departmentId = result.Data!.DepartmentId }, result.Data);
        }

        // PUT: api/departments/1
        [Authorize(Roles = "Admin")]
        [HttpPut("{departmentId:int}")]
        public async Task<IActionResult> UpdateDepartment(int departmentId, DepartmentUpdateDto request, CancellationToken cancellationToken)
        {
            var result = await _departmentService.UpdateDepartmentAsync(departmentId, request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // DELETE: api/departments/1
        [Authorize(Roles = "Admin")]
        [HttpDelete("{departmentId:int}")]
        public async Task<IActionResult> DeleteDepartment(int departmentId, CancellationToken cancellationToken)
        {
            var result = await _departmentService.DeleteDepartmentAsync(departmentId, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}
