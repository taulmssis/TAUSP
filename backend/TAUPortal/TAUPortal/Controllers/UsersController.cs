using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.User;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin")]
    public class UsersController : ControllerBase
    {
        private readonly IUserService _userService;

        public UsersController(IUserService userService)
        {
            _userService = userService;
        }

        // GET: api/Users
        [HttpGet]
        public async Task<ActionResult<List<UserDetailsDto>>> GetUsers()
        {
            return Ok(await _userService.GetUsersAsync());
        }

        // GET: api/Users/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<UserDetailsDto>> GetUserById(int id)
        {
            var user = await _userService.GetUserByIdAsync(id);

            if (user == null)
                return NotFound("User not found.");

            return Ok(user);
        }

        //POST: api/Users/create-user
        [HttpPost("create-user")]
        public async Task<ActionResult<UserCreatedDto>> CreateUser(UserCreateDto request)
        {
            var userInfo = await _userService.CreateUserAsync(request);

            if (userInfo == null)
                return BadRequest("Could not create user.");

            return CreatedAtAction(
                nameof(GetUserById),
                new { id = userInfo.User.ID },
                userInfo
            );
        }

        // PUT: api/Users/{id}/update
        [HttpPut("{id}/update")]
        public async Task<ActionResult<UserDetailsDto>> UpdateUser(
            int id,
            UserUpdateDto request)
        {
            var user = await _userService.UpdateUserAsync(id, request);

            if (user == null)
                return NotFound("User not found.");

            return Ok(user);
        }

        // DELETE: api/Users/{id}
        [HttpDelete("{id}")]
        public async Task<ActionResult<ServiceResult<UserDetailsDto>>> DeleteUser(int id)
        {
            var result = await _userService.DeleteUserAsync(id);

            if (!result.Success)
                return NotFound(result);

            return Ok(result);
        }
    }
}