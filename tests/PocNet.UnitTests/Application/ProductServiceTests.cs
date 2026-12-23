using PocNet.Application.Common;
using PocNet.Application.Products;
using PocNet.Domain.Common;
using PocNet.Domain.Products;

namespace PocNet.UnitTests.Application;

public class ProductServiceTests
{
    private readonly FakeProductRepository _repository = new();
    private readonly FixedTimeProvider _clock = new(new DateTimeOffset(2025, 1, 1, 0, 0, 0, TimeSpan.Zero));
    private readonly ProductService _sut;

    public ProductServiceTests() => _sut = new ProductService(_repository, _clock);

    [Fact]
    public async Task CreateAsync_persists_product_and_returns_dto()
    {
        var dto = await _sut.CreateAsync(new CreateProductRequest("Keyboard", null, 50m, 3));

        Assert.Equal("Keyboard", dto.Name);
        Assert.Equal(_clock.GetUtcNow().UtcDateTime, dto.CreatedAtUtc);
        Assert.Single(_repository.Items);
        Assert.Equal(1, _repository.SaveCount);
    }

    [Fact]
    public async Task CreateAsync_with_invalid_data_does_not_persist()
    {
        await Assert.ThrowsAsync<DomainException>(() => _sut.CreateAsync(new CreateProductRequest("", null, 1m, 0)));

        Assert.Empty(_repository.Items);
        Assert.Equal(0, _repository.SaveCount);
    }

    [Fact]
    public async Task GetAsync_unknown_id_throws_not_found()
    {
        var id = Guid.NewGuid();
        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _sut.GetAsync(id));
        Assert.Equal($"Product '{id}' was not found.", ex.Message);
    }

    [Fact]
    public async Task UpdateAsync_changes_existing_product()
    {
        var created = await _sut.CreateAsync(new CreateProductRequest("Mouse", null, 10m, 1));

        var updated = await _sut.UpdateAsync(created.Id, new UpdateProductRequest("Mouse Pro", "desc", 20m, 2));

        Assert.Equal("Mouse Pro", updated.Name);
        Assert.Equal(20m, updated.Price);
        Assert.NotNull(updated.UpdatedAtUtc);
        Assert.Equal(2, _repository.SaveCount);
    }

    [Fact]
    public async Task DeleteAsync_removes_product()
    {
        var created = await _sut.CreateAsync(new CreateProductRequest("Mouse", null, 10m, 1));

        await _sut.DeleteAsync(created.Id);

        Assert.Empty(_repository.Items);
    }

    [Fact]
    public async Task DeleteAsync_unknown_id_throws_and_saves_nothing()
    {
        await Assert.ThrowsAsync<NotFoundException>(() => _sut.DeleteAsync(Guid.NewGuid()));
        Assert.Equal(0, _repository.SaveCount);
    }

    [Fact]
    public async Task ListAsync_returns_requested_page_and_total()
    {
        for (var i = 0; i < 5; i++)
            await _sut.CreateAsync(new CreateProductRequest($"P{i}", null, 1m, 0));

        var page = await _sut.ListAsync(page: 2, pageSize: 2);

        Assert.Equal(5, page.TotalCount);
        Assert.Equal(2, page.Page);
        Assert.Equal(2, page.PageSize);
        Assert.Equal(["P2", "P3"], page.Items.Select(p => p.Name));
    }

    [Theory]
    [InlineData(0, 10, "Page must be greater than or equal to 1.")]
    [InlineData(1, 0, "Page size must be between 1 and 100.")]
    [InlineData(1, 101, "Page size must be between 1 and 100.")]
    public async Task ListAsync_with_invalid_paging_throws_validation(int page, int pageSize, string message)
    {
        var ex = await Assert.ThrowsAsync<ValidationException>(() => _sut.ListAsync(page, pageSize));
        Assert.Equal(message, ex.Message);
    }

    private sealed class FixedTimeProvider(DateTimeOffset now) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => now;
    }

    private sealed class FakeProductRepository : IProductRepository
    {
        public List<Product> Items { get; } = [];
        public int SaveCount { get; private set; }

        public Task<Product?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
            Task.FromResult(Items.FirstOrDefault(p => p.Id == id));

        public Task<IReadOnlyList<Product>> ListAsync(int skip, int take, CancellationToken ct = default) =>
            Task.FromResult<IReadOnlyList<Product>>(Items.Skip(skip).Take(take).ToList());

        public Task<int> CountAsync(CancellationToken ct = default) => Task.FromResult(Items.Count);

        public void Add(Product product) => Items.Add(product);

        public void Remove(Product product) => Items.Remove(product);

        public Task SaveChangesAsync(CancellationToken ct = default)
        {
            SaveCount++;
            return Task.CompletedTask;
        }
    }
}
