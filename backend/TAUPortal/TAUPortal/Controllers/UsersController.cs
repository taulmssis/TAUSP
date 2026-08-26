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

        // GET: api/users
        [HttpGet]
        public async Task<IActionResult> GetUsers(
            CancellationToken cancellationToken)
        {
            var result = await _userService.GetUsersAsync(
                cancellationToken);

            return Ok(result.Data);
        }

        // GET: api/users/locked
        [HttpGet("locked")]
        public async Task<IActionResult> GetLockedAccounts(
            CancellationToken cancellationToken)
        {
            var result = await _userService.GetLockedAccountsAsync(
                cancellationToken);

            return Ok(result.Data);
        }

        // GET: api/users/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetUserById(
            int id,
            CancellationToken cancellationToken)
        {
            var result = await _userService.GetUserByIdAsync(
                id,
                cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/users
        [HttpPost]
        public async Task<IActionResult> CreateUser(
            UserCreateDto request,
            CancellationToken cancellationToken)
        {
            var result = await _userService.CreateUserAsync(
                request,
                cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(
                nameof(GetUserById),
                new { id = result.Data!.User.ID },
                result.Data
            );
        }

        // PUT: api/users/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateUser(
            int id,
            UserUpdateDto request,
            CancellationToken cancellationToken)
        {
            var result = await _userService.UpdateUserAsync(
                id,
                request,
                cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // DELETE: api/users/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteUser(
            int id,
            CancellationToken cancellationToken)
        {
            var result = await _userService.DeleteUserAsync(
                id,
                cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return NoContent();
        }

        // PUT: api/users/{id}/unlock
        [HttpPut("{id}/unlock")]
        public async Task<IActionResult> UnlockUser(
            int id,
            CancellationToken cancellationToken)
        {
            var result = await _userService.UnlockUserAsync(
                id,
                cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // PUT: api/users/{id}/reset-password
        [HttpPut("{id}/reset-password")]
        public async Task<IActionResult> ResetPassword(
            int id,
            CancellationToken cancellationToken)
        {
            var result = await _userService.ResetPasswordAsync(
                id,
                cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}