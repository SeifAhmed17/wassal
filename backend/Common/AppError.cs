using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace Wassal.Common;

public class AppError(int status, string title, string detail) : Exception(detail)
{
    public int Status { get; } = status;
    public string Title { get; } = title;

    public static AppError BadRequest(string detail) => new(400, "Check the input", detail);
    public static AppError Unauthorized(string detail) => new(401, "Not logged in", detail);
    public static AppError Forbidden(string detail) => new(403, "Not allowed", detail);
    public static AppError NotFound(string detail) => new(404, "Not found", detail);
    public static AppError Conflict(string detail) => new(409, "Cannot do that now", detail);
}

public static class IdentityResultExtensions
{
    public static void ThrowIfFailed(this IdentityResult result)
    {
        if (!result.Succeeded) throw AppError.BadRequest(string.Join(" ", result.Errors.Select(e => e.Description)));
    }
}

public class AppErrorHandler(IProblemDetailsService problems) : IExceptionHandler
{
    public ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken cancellationToken)
    {
        AppError? error = exception switch
        {
            AppError app => app,
            DbUpdateConcurrencyException => AppError.Conflict("This order was changed by someone else. Reload and try again."),
            DbUpdateException { InnerException: SqlException { Number: 2601 or 2627 } } =>
                AppError.Conflict("This value is already used by another record."),
            _ => null,
        };
        if (error is null) return ValueTask.FromResult(false);

        context.Response.StatusCode = error.Status;
        return problems.TryWriteAsync(new()
        {
            HttpContext = context,
            ProblemDetails = new() { Status = error.Status, Title = error.Title, Detail = error.Message },
            Exception = exception,
        });
    }
}
