using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Course;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [Route("api/courses")]
    [ApiController]
    public class CourseController : ControllerBase
    {
        private readonly ICourseService _courseService;
        public CourseController(ICourseService courseService) => _courseService = courseService;

        // GET: api/Courses
        [Authorize]
        [HttpGet]
        public async Task<IActionResult> GetCourses(CancellationToken cancellationToken)
            => Ok(await _courseService.GetCoursesAsync(cancellationToken));

        // GET: api/Courses/{id}
        [Authorize]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetCourseById(int id, CancellationToken cancellationToken)
        {
            var result = await _courseService.GetCourseByIdAsync(id, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/Courses
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> CreateCourse(CourseCreateDto request, CancellationToken cancellationToken)
        {
            var result = await _courseService.CreateCourseAsync(request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(nameof(GetCourseById), new { id = result.Data!.ID }, result.Data);
        }

        // PUT : api/Courses/{id}
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateCourse(int id, CourseUpdateDto request, CancellationToken cancellationToken)
        {
            var result = await _courseService.UpdateCourseAsync(id, request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // DELETE: api/Courses/{id}
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCourse(int id, CancellationToken cancellationToken)
        {
            var result = await _courseService.DeleteCourseAsync(id, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}
