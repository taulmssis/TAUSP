using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;
using Microsoft.IdentityModel.Tokens;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using System.Threading.RateLimiting;
using TAUPortal.Configuration;
using TAUPortal.Data;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Services;
using TAUPortal.Validations;
using TAUPortal.Middleware;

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
    });

builder.Services.AddAuthorization();


builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new System.Text.Json.Serialization.JsonStringEnumConverter());
    });

builder.Services.AddOpenApi();

builder.Services.AddDbContext<TAUPortalDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("TAUSP")
    ));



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

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy
            .WithOrigins("http://localhost:5173")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.OnRejected = async (context, cancellationToken) =>
    {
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

    // Login needs two limiters applied together, and a named policy can only
    // carry one, so the pair is chained onto the global limiter instead and
    // guarded by path. Every non-login request gets a no-op partition here and
    // is limited only by whatever named policy its own endpoint declares.
    //
    //  - per (IP, attempted username): 7 attempts / 30 minute sliding window.
    //    Acts as an account lockout, but scoped to the offending IP, so an
    //    attacker cannot lock a student out of their own account by burning
    //    the attempts from somewhere else.
    //
    //  - per IP across every username: 10 attempts / 1 minute sliding window.
    //    Stops the limiter above being sidestepped by spraying many different
    //    usernames from one source.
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

    // Same threat as login (repeated guesses against a credential) but already
    // authenticated, so it is keyed on the caller rather than the address.
    // Tighter than login because reaching this endpoint at all requires a valid,
    // possibly stolen, token.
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

    // A refresh token is 512 bits of randomness, so no rate limit meaningfully
    // changes the odds of guessing one. This is abuse and DoS hygiene rather
    // than guess prevention, so it stays generous enough for normal clients.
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
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.UseCors("Frontend");

/*
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(
        app.Configuration["FileStorage:BasePath"]!),
    RequestPath = app.Configuration["FileStorage:BaseUrl"]
});
*/
app.UseAuthentication();

// Order matters here. The username capture has to run before the rate limiter
// so the login partition can read what it stashed, and the rate limiter has to
// run after authentication so the change-password partition can read the
// caller's identity from the token.
app.UseMiddleware<LoginUsernameCaptureMiddleware>();
app.UseRateLimiter();

app.UseAuthorization();

app.MapControllers();

app.Run();
