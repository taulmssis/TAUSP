using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using System.Threading.RateLimiting;
using TAUPortal.Configuration;
using TAUPortal.Data;
using TAUPortal.Interfaces;
using TAUPortal.Middleware;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Services;
using TAUPortal.Validations;

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<JwtSettings>(
    builder.Configuration.GetSection("Jwt"));

var jwtSettings = builder.Configuration
    .GetSection("Jwt")
    .Get<JwtSettings>()!;

builder.Services.AddSingleton(jwtSettings);

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,

            ValidIssuer = jwtSettings.Issuer,
            ValidAudience = jwtSettings.Audience,

            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtSettings.Key))
        };
        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                var userIdClaim = context.Principal?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                var tokenVersionClaim = context.Principal?.FindFirst("TokenVersion")?.Value;

                if (userIdClaim is null || tokenVersionClaim is null ||
                    !int.TryParse(userIdClaim, out var userId) ||
                    !int.TryParse(tokenVersionClaim, out var tokenVersion))
                {
                    context.Fail("Invalid token.");
                    return;
                }

                var dbContextFactory = context.HttpContext.RequestServices
                    .GetRequiredService<IDbContextFactory<TAUPortalDbContext>>();

                await using var db = await dbContextFactory.CreateDbContextAsync();

                var currentTokenVersion = await db.Users
                    .Where(u => u.ID == userId)
                    .Select(u => (int?)u.TokenVersion)
                    .FirstOrDefaultAsync();

                if (currentTokenVersion is null || currentTokenVersion.Value != tokenVersion)
                {
                    context.Fail("Token has been revoked.");
                }
            }
        };
    });

builder.Services.AddAuthorization(options =>
{
    options.FallbackPolicy = new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .Build();
});

builder.Services.AddHttpContextAccessor();


builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new System.Text.Json.Serialization.JsonStringEnumConverter());
    });

builder.Services.AddOpenApi();

builder.Services.AddDbContextFactory<TAUPortalDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("DefaultConnection")
    ));

builder.Services.AddScoped<TAUPortalDbContext>(sp =>
    sp.GetRequiredService<IDbContextFactory<TAUPortalDbContext>>()
      .CreateDbContext());


builder.Services.AddScoped<IPasswordService, PasswordService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IPersonService, PersonService>();
builder.Services.AddScoped<IStudentService, StudentService>();
builder.Services.AddScoped<ISemesterService, SemesterService>();
builder.Services.AddScoped<ICourseService, CourseService>();
builder.Services.AddScoped<ISectionService, SectionService>();
builder.Services.AddScoped<IEnrollmentService, EnrollmentService>();
builder.Services.AddScoped<IInstructorService, InstructorService>();
builder.Services.AddScoped<IDepartmentService, DepartmentService>();
builder.Services.AddScoped<IFacultyService, FacultyService>();
builder.Services.AddScoped<IAssignmentService, AssignmentService>();
builder.Services.AddScoped<IRoleValidator,  RoleValidator>();
builder.Services.AddScoped<IPasswordValidator, PasswordValidator>();
builder.Services.AddScoped<IAssessmentService, AssessmentService>();
builder.Services.AddScoped<IFileStorageService, FileStorageService>();
builder.Services.AddScoped<IAnnouncementService, AnnouncementService>();
builder.Services.AddScoped<IGradingService, GradingService>();
builder.Services.AddScoped<IAssessmentResultService, AssessmentResultService>();
builder.Services.AddScoped<ISubmissionService, SubmissionService>();
builder.Services.AddScoped<ICalendarService, CalendarService>();
builder.Services.AddScoped<IAuditLogService, AuditLogService>();
builder.Services.AddScoped<ITranscriptService, TranscriptService>();
builder.Services.AddScoped<ICourseMaterialService, CourseMaterialService>();
builder.Services.AddSingleton<IAuthorizationMiddlewareResultHandler, AuditingAuthorizationMiddlewareResultHandler>();
builder.Services.AddScoped<StudentNumberSequenceService>();
builder.Services.AddScoped<IUniversityService, UniversityService>();
builder.Services.AddScoped<IUniversityGpaPolicyService, UniversityGpaPolicyService>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy
            .WithOrigins("http://localhost:5173")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.OnRejected = async (context, cancellationToken) =>
    {
        var auditLogService = context.HttpContext.RequestServices
            .GetRequiredService<IAuditLogService>();

        var userIdClaim = context.HttpContext.User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        int? userId = int.TryParse(userIdClaim, out var id) ? id : null;

        await auditLogService.LogAsync(
            AuditEventType.RateLimitExceeded,
            userId,
            $"Rate limit exceeded on {context.HttpContext.Request.Path}.",
            context.HttpContext.Connection.RemoteIpAddress?.ToString(),
            cancellationToken);

        if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
        {
            context.HttpContext.Response.Headers.RetryAfter =
                ((int)retryAfter.TotalSeconds).ToString();
        }

        context.HttpContext.Response.ContentType = "application/json";

        var errorResponse = new ErrorResponse
        {
            Error = "TooManyRequests",
            Message = "Too many attempts. Please wait before trying again."
        };

        await context.HttpContext.Response.WriteAsync(
            JsonSerializer.Serialize(errorResponse),
            cancellationToken);
    };

    var loginPerAccountLimiter = PartitionedRateLimiter.Create<HttpContext, string>(httpContext =>
    {
        if (!LoginUsernameCaptureMiddleware.IsLoginRequest(httpContext))
            return RateLimitPartition.GetNoLimiter<string>("not-login");

        var ip = httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var username = httpContext.Items
            .TryGetValue(LoginUsernameCaptureMiddleware.UsernameItemKey, out var value)
                ? value as string ?? "unknown"
                : "unknown";

        return RateLimitPartition.GetSlidingWindowLimiter(
            partitionKey: $"login:{ip}:{username}",
            factory: _ => new SlidingWindowRateLimiterOptions
            {
                PermitLimit = 7,
                Window = TimeSpan.FromMinutes(30),
                SegmentsPerWindow = 6,
                QueueLimit = 0
            });
    });

    var loginPerIpLimiter = PartitionedRateLimiter.Create<HttpContext, string>(httpContext =>
    {
        if (!LoginUsernameCaptureMiddleware.IsLoginRequest(httpContext))
            return RateLimitPartition.GetNoLimiter<string>("not-login");

        var ip = httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";

        return RateLimitPartition.GetSlidingWindowLimiter(
            partitionKey: $"login-ip:{ip}",
            factory: _ => new SlidingWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(1),
                SegmentsPerWindow = 6,
                QueueLimit = 0
            });
    });

    options.GlobalLimiter = PartitionedRateLimiter.CreateChained(
        loginPerAccountLimiter,
        loginPerIpLimiter);

    options.AddPolicy("ChangePasswordLimiter", httpContext =>
    {
        var userId = httpContext.User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "unknown";

        return RateLimitPartition.GetSlidingWindowLimiter(
            partitionKey: $"change-password:{userId}",
            factory: _ => new SlidingWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromMinutes(30),
                SegmentsPerWindow = 6,
                QueueLimit = 0
            });
    });

    options.AddPolicy("RefreshLimiter", httpContext =>
    {
        var ip = httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";

        return RateLimitPartition.GetSlidingWindowLimiter(
            partitionKey: $"refresh:{ip}",
            factory: _ => new SlidingWindowRateLimiterOptions
            {
                PermitLimit = 30,
                Window = TimeSpan.FromMinutes(1),
                SegmentsPerWindow = 6,
                QueueLimit = 0
            });
    });
});

var app = builder.Build();

app.UseMiddleware<ExceptionHandlingMiddleware>();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();
}

app.UseHttpsRedirection();

app.UseCors("Frontend");

// Submission/material files are no longer served through this unauthenticated static
// route - see the authenticated download endpoints on AssignmentsController and
// SubmissionsController, which check per-resource ownership before streaming a file.

app.UseAuthentication();

app.UseMiddleware<LoginUsernameCaptureMiddleware>();
app.UseRateLimiter();

app.UseAuthorization();

app.UseMiddleware<ResourceAccessAuditMiddleware>();

app.MapControllers();

app.Run();
