using PocNet.Domain.Common;
using PocNet.Domain.Products;

namespace PocNet.UnitTests.Domain;

public class ProductTests
{
    private static readonly DateTime Now = new(2025, 1, 1, 0, 0, 0, DateTimeKind.Utc);
    private const string Owner = "user-1";

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Create_without_owner_throws_domain_exception(string? ownerId)
    {
        var ex = Assert.Throws<DomainException>(() => Product.Create(ownerId!, "Keyboard", null, 1m, 0, Now));
        Assert.Equal("Product owner is required.", ex.Message);
    }

    [Fact]
    public void Create_with_valid_data_sets_all_fields()
    {
        var product = Product.Create(Owner, "  Keyboard ", "Mechanical", 49.99m, 10, Now);

        Assert.NotEqual(Guid.Empty, product.Id);
        Assert.Equal(Owner, product.OwnerId);
        Assert.Equal("Keyboard", product.Name);
        Assert.Equal("Mechanical", product.Description);
        Assert.Equal(49.99m, product.Price);
        Assert.Equal(10, product.Stock);
        Assert.Equal(Now, product.CreatedAtUtc);
        Assert.Null(product.UpdatedAtUtc);
    }

    [Theory]
    [InlineData("", 1, 0, "Product name is required.")]
    [InlineData("   ", 1, 0, "Product name is required.")]
    [InlineData("Valid", -0.01, 0, "Price cannot be negative.")]
    [InlineData("Valid", 1, -1, "Stock cannot be negative.")]
    public void Create_with_invalid_data_throws_domain_exception(string name, decimal price, int stock, string message)
    {
        var ex = Assert.Throws<DomainException>(() => Product.Create(Owner, name, null, price, stock, Now));
        Assert.Equal(message, ex.Message);
    }

    [Fact]
    public void Create_with_name_longer_than_max_throws()
    {
        var name = new string('x', Product.NameMaxLength + 1);
        var ex = Assert.Throws<DomainException>(() => Product.Create(Owner, name, null, 1m, 0, Now));
        Assert.Equal($"Product name cannot exceed {Product.NameMaxLength} characters.", ex.Message);
    }

    [Fact]
    public void Update_changes_fields_and_sets_updated_timestamp()
    {
        var product = Product.Create(Owner, "Mouse", null, 10m, 1, Now);
        var later = Now.AddHours(1);

        product.Update("Wireless Mouse", "2.4GHz", 15m, 5, later);

        Assert.Equal("Wireless Mouse", product.Name);
        Assert.Equal("2.4GHz", product.Description);
        Assert.Equal(15m, product.Price);
        Assert.Equal(5, product.Stock);
        Assert.Equal(Now, product.CreatedAtUtc);
        Assert.Equal(later, product.UpdatedAtUtc);
        Assert.Equal(Owner, product.OwnerId);
    }

    [Fact]
    public void Update_with_invalid_data_leaves_product_unchanged()
    {
        var product = Product.Create(Owner, "Mouse", null, 10m, 1, Now);

        Assert.Throws<DomainException>(() => product.Update("Mouse", null, -5m, 1, Now.AddHours(1)));

        Assert.Equal(10m, product.Price);
        Assert.Null(product.UpdatedAtUtc);
    }
}
