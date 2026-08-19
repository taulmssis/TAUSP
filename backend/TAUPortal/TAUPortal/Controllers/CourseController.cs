using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Course;
using TAUPortal.Interfaces;

namespace TAUPortal.Controllers
{
    [Route("api/courses")]
    [ApiController]
    public class CourseController : ControllerBase
    {
        private readonly ICourseService _courseService;
        public CourseController(ICourseService courseService) => _courseService = courseService;

        // GET: api/Courses
        [HttpGet]
        public async Task<IActionResult> GetCourses()
            => Ok(await _courseService.GetCoursesAsync());

        // GET: api/Courses/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetCourseById(int id)
        {
            var course = await _courseService.GetCourseByIdAsync(id);
            return course == null ? NotFound("Course not found.") : Ok(course);
        }

        // POST: api/Courses/create-course
        [HttpPost("create-course")]
        public async Task<IActionResult> CreateCourse(CourseCreateDto request)
        {
            try
            {
                var course = await _courseService.CreateCourseAsync(request);
                if (course == null) return NotFound("Department not found.");
                return CreatedAtAction(nameof(GetCourseById), new { id = course.ID }, course);
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(ex.Message);
            }
        }

        // PUT : api/Courses/{id}/update
        [HttpPut("{id}/update")]
        public async Task<IActionResult> UpdateCourse(int id, CourseUpdateDto request)
        {
            try
            {
                var course = await _courseService.UpdateCourseAsync(id, request);
                return course == null ? NotFound("Course not found.") : Ok(course);
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(ex.Message);
            }
        }

        // DELETE: api/Courses/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCourse(int id)
        {
            var result = await _courseService.DeleteCourseAsync(id);
            return !result.Success ? NotFound(result.ErrorMessage) : Ok(result.Data);
        }
    }
}
