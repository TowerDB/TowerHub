using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Tower.Server.Controllers;

namespace Tower.Server.Utilities.Auth;

/// <summary>
/// Replaces <see cref="AuthorizeAttribute"/> on actions that need a user. Besides the cookie, it checks the account still
/// exists, which the cookie alone can't say, so the action can read <see cref="TowerController.SignedInUser"/>. Both answer 401.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public class SignedInAttribute : AuthorizeAttribute, IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        // An [AllowAnonymous] action under a [SignedIn] controller reads the user itself, if at all.
        bool isAnonymous = context.ActionDescriptor.EndpointMetadata.OfType<IAllowAnonymous>().Any();
        if (!isAnonymous && context.Controller is TowerController controller
            && await controller.GetCurrentUserAsync(context.HttpContext.RequestAborted) is null)
        {
            context.Result = new UnauthorizedResult();
            return;
        }

        await next();
    }
}
