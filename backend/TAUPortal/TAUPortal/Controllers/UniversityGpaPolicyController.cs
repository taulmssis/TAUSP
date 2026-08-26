using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.University;
using TAUPortal.Dtos.UniversityGpaPolicy;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

namespace TAUPortal.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class UniversityGpaPoliciesController : ControllerBase
    {
        private readonly IUniversityGpaPolicyService _gpaPolicyService;
        public UniversityGpaPoliciesController(IUniversityGpaPolicyService gpaPolicyService) => _gpaPolicyService = gpaPolicyService;

        // GET: api/universitygpapolicies
        [Authorize]
        [HttpGet]
        public async Task<IActionResult> GetGpaPolicies(CancellationToken cancellationToken)
            => Ok(await _gpaPolicyService.GetGpaPoliciesAsync(cancellationToken));

        // GET: api/universitygpapolicies/by-university/1
        [Authorize]
        [HttpGet("by-university/{universityId:int}")]
        public async Task<IActionResult> GetGpaPoliciesByUniversity(int universityId, CancellationToken cancellationToken)
            => Ok(await _gpaPolicyService.GetGpaPoliciesByUniversityAsync(universityId, cancellationToken));

        // GET: api/universitygpapolicies/1
        [Authorize]
        [HttpGet("{policyId:int}")]
        public async Task<IActionResult> GetGpaPolicy(int policyId, CancellationToken cancellationToken)
        {
            var result = await _gpaPolicyService.GetGpaPolicyByIdAsync(policyId, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/universitygpapolicies
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> CreateGpaPolicy(UniversityGpaPolicyCreateDto request, CancellationToken cancellationToken)
        {
            var result = await _gpaPolicyService.CreateGpaPolicyAsync(request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return CreatedAtAction(nameof(GetGpaPolicy), new { policyId = result.Data!.ID }, result.Data);
        }

        // PUT: api/universitygpapolicies/1
        [Authorize(Roles = "Admin")]
        [HttpPut("{policyId:int}")]
        public async Task<IActionResult> UpdateGpaPolicy(int policyId, UniversityGpaPolicyUpdateDto request, CancellationToken cancellationToken)
        {
            var result = await _gpaPolicyService.UpdateGpaPolicyAsync(policyId, request, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // DELETE: api/universitygpapolicies/1
        [Authorize(Roles = "Admin")]
        [HttpDelete("{policyId:int}")]
        public async Task<IActionResult> DeleteGpaPolicy(int policyId, CancellationToken cancellationToken)
        {
            var result = await _gpaPolicyService.DeleteGpaPolicyAsync(policyId, cancellationToken);
            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }
    }
}