using Microsoft.Extensions.DependencyInjection;
using PocNet.Application.Products;

namespace PocNet.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddSingleton(TimeProvider.System);
        services.AddScoped<IProductService, ProductService>();
        return services;
    }
}
