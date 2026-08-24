using System.Text;
using System.Text.Json;

namespace TAUPortal.Middleware
{
    // The login rate limiter needs the attempted username so it can key its
    // per-(IP, username) partition, but rate limiting runs before MVC model
    // binding, so the request body has not been parsed yet at that point.
    //
    // This middleware peeks at the body for the login route only, stashes the
    // username on HttpContext.Items, and rewinds the stream so the controller's
    // normal model binding still works unchanged.
    public class LoginUsernameCaptureMiddleware
    {
        public const string UsernameItemKey = "LoginUsername";

        private readonly RequestDelegate _next;

        public LoginUsernameCaptureMiddleware(RequestDelegate next)
        {
            _next = next;
        }

        public static bool IsLoginRequest(HttpContext context) =>
            HttpMethods.IsPost(context.Request.Method) &&
            context.Request.Path.StartsWithSegments(
                "/api/auth/login",
                StringComparison.OrdinalIgnoreCase);

        public async Task InvokeAsync(HttpContext context)
        {
            if (IsLoginRequest(context))
            {
                context.Request.EnableBuffering();

                using (var reader = new StreamReader(
                    context.Request.Body,
                    encoding: Encoding.UTF8,
                    detectEncodingFromByteOrderMarks: false,
                    bufferSize: 1024,
                    leaveOpen: true))
                {
                    var body = await reader.ReadToEndAsync();
                    context.Request.Body.Position = 0;

                    TryCaptureUsername(context, body);
                }
            }

            await _next(context);
        }

        private static void TryCaptureUsername(HttpContext context, string body)
        {
            if (string.IsNullOrWhiteSpace(body))
                return;

            try
            {
                using var doc = JsonDocument.Parse(body);

                // A valid JSON body that is not an object (an array, a bare
                // string) would make EnumerateObject throw, so check first.
                if (doc.RootElement.ValueKind != JsonValueKind.Object)
                    return;

                foreach (var property in doc.RootElement.EnumerateObject())
                {
                    if (string.Equals(property.Name, "username", StringComparison.OrdinalIgnoreCase) &&
                        property.Value.ValueKind == JsonValueKind.String)
                    {
                        var username = property.Value.GetString();

                        if (!string.IsNullOrWhiteSpace(username))
                        {
                            // Normalised so that varying the casing cannot split
                            // one account across several rate limit buckets.
                            context.Items[UsernameItemKey] = username.Trim().ToLowerInvariant();
                        }

                        return;
                    }
                }
            }
            catch (JsonException)
            {
                // Malformed body. The username stays unset, the request falls
                // into the shared "unknown" bucket, and model binding rejects
                // it as a bad request further down the pipeline.
            }
        }
    }
}
