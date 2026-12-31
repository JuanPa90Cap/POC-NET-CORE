using PocNet.Application.Abstractions;
using PocNet.Application.Common;
using PocNet.Application.Products;
using PocNet.Domain.Common;
using PocNet.Domain.Products;

namespace PocNet.UnitTests.Application;

public class ProductServiceTests
{
    private readonly FakeProductRepository _repository = new();
    private readonly FixedTimeProvider _clock = new(new DateTimeOffset(2025, 1, 1, 0, 0, 0, TimeSpan.Zero));
    private readonly FakeCurrentUser _currentUser = new("user-a");
    private readonly ProductService _sut;

    public ProductServiceTests() => _sut = new ProductService(_repository, _clock, _currentUser);

    private Product AddForeignProduct(string name = "Foreign")
    {
        var product = Product.Create("user-b", name, "theirs", 7m, 3, _clock.GetUtcNow().UtcDateTime);
        _repository.Items.Add(product);
        return product;
    }

    [Fact]
    public async Task CreateAsync_sets_owner_from_current_user()
    {
        var dto = await _sut.CreateAsync(new CreateProductRequest("Keyboard", null, 50m, 3));

        var stored = Assert.Single(_repository.Items);
        Assert.Equal(dto.Id, stored.Id);
        Assert.Equal("user-a", stored.OwnerId);
    }

    [Fact]
    public async Task ListAsync_passes_current_user_to_list_and_count_and_returns_only_own_products()
    {
        AddForeignProduct("Foreign mouse");
        await _sut.CreateAsync(new CreateProductRequest("Own mouse", null, 1m, 0));

        var page = await _sut.ListAsync(1, 20, search: "mouse");

        Assert.Equal("user-a", _repository.LastListOwner);
        Assert.Equal("user-a", _repository.LastCountOwner);
        Assert.Equal(1, page.TotalCount);
        Assert.Equal(["Own mouse"], page.Items.Select(p => p.Name));
    }

    [Fact]
    public async Task GetAsync_foreign_product_throws_same_not_found_as_unknown_id()
    {
        var foreign = AddForeignProduct();

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _sut.GetAsync(foreign.Id));

        Assert.Equal($"Product '{foreign.Id}' was not found.", ex.Message);
        Assert.Equal("user-a", _repository.LastGetOwner);
    }

    [Fact]
    public async Task UpdateAsync_foreign_product_throws_not_found_and_leaves_it_unchanged()
    {
        var foreign = AddForeignProduct();

        var ex = await Assert.ThrowsAsync<NotFoundException>(() =>
            _sut.UpdateAsync(foreign.Id, new UpdateProductRequest("Hijacked", null, 0m, 0)));

        Assert.Equal($"Product '{foreign.Id}' was not found.", ex.Message);
        Assert.Equal("Foreign", foreign.Name);
        Assert.Equal(7m, foreign.Price);
        Assert.Null(foreign.UpdatedAtUtc);
        Assert.Equal("user-b", foreign.OwnerId);
        Assert.Equal(0, _repository.SaveCount);
    }

    [Fact]
    public async Task DeleteAsync_foreign_product_throws_not_found_and_keeps_it()
    {
        var foreign = AddForeignProduct();

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _sut.DeleteAsync(foreign.Id));

        Assert.Equal($"Product '{foreign.Id}' was not found.", ex.Message);
        Assert.Contains(foreign, _repository.Items);
        Assert.Equal(0, _repository.SaveCount);
    }

    [Fact]
    public async Task UpdateAsync_keeps_owner()
    {
        var created = await _sut.CreateAsync(new CreateProductRequest("Mouse", null, 10m, 1));

        await _sut.UpdateAsync(created.Id, new UpdateProductRequest("Mouse Pro", null, 20m, 2));

        Assert.Equal("user-a", Assert.Single(_repository.Items).OwnerId);
    }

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

    [Fact]
    public async Task ListAsync_search_is_trimmed_and_case_insensitive_over_name_and_description()
    {
        await _sut.CreateAsync(new CreateProductRequest("Red MOUSE", null, 1m, 0));
        await _sut.CreateAsync(new CreateProductRequest("Keyboard", "Ships with a mouse pad", 1m, 0));
        await _sut.CreateAsync(new CreateProductRequest("Monitor", "27 inch", 1m, 0));

        var page = await _sut.ListAsync(1, 20, search: "  mOuSe ");

        Assert.Equal("mOuSe", _repository.LastQuery?.Search);
        Assert.Equal("mOuSe", _repository.LastCountSearch);
        Assert.Equal(2, page.TotalCount);
        Assert.Equal(["Red MOUSE", "Keyboard"], page.Items.Select(p => p.Name));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public async Task ListAsync_empty_search_applies_no_filter(string? search)
    {
        await _sut.CreateAsync(new CreateProductRequest("A", null, 1m, 0));
        await _sut.CreateAsync(new CreateProductRequest("B", null, 1m, 0));

        var page = await _sut.ListAsync(1, 20, search: search);

        Assert.Null(_repository.LastQuery?.Search);
        Assert.Equal(2, page.TotalCount);
        Assert.Equal(["A", "B"], page.Items.Select(p => p.Name));
    }

    [Fact]
    public async Task ListAsync_search_of_exactly_100_characters_is_accepted()
    {
        var page = await _sut.ListAsync(1, 20, search: new string('a', 100));

        Assert.Equal(new string('a', 100), _repository.LastQuery?.Search);
        Assert.Equal(0, page.TotalCount);
    }

    [Fact]
    public async Task ListAsync_search_longer_than_100_characters_throws_and_skips_repository()
    {
        var ex = await Assert.ThrowsAsync<ValidationException>(() => _sut.ListAsync(1, 20, search: new string('a', 101)));

        Assert.Equal("Search cannot exceed 100 characters.", ex.Message);
        Assert.Equal(0, _repository.ListCalls);
        Assert.Equal(0, _repository.CountCalls);
    }

    [Theory]
    [InlineData(null, ProductSortField.CreatedAt, false)]
    [InlineData("", ProductSortField.CreatedAt, false)]
    [InlineData("name", ProductSortField.Name, false)]
    [InlineData("-name", ProductSortField.Name, true)]
    [InlineData("price", ProductSortField.Price, false)]
    [InlineData("-price", ProductSortField.Price, true)]
    [InlineData("stock", ProductSortField.Stock, false)]
    [InlineData("-stock", ProductSortField.Stock, true)]
    [InlineData("createdAt", ProductSortField.CreatedAt, false)]
    [InlineData("-createdAt", ProductSortField.CreatedAt, true)]
    public async Task ListAsync_maps_sort_token_to_query(string? sort, ProductSortField field, bool descending)
    {
        await _sut.ListAsync(1, 20, sort: sort);

        Assert.Equal(new ProductListQuery(null, field, descending), _repository.LastQuery);
    }

    [Fact]
    public async Task ListAsync_sort_orders_results()
    {
        await _sut.CreateAsync(new CreateProductRequest("Cheap", null, 5m, 30));
        _clock.Now = _clock.Now.AddMinutes(1);
        await _sut.CreateAsync(new CreateProductRequest("Pricey", null, 20m, 10));
        _clock.Now = _clock.Now.AddMinutes(1);
        await _sut.CreateAsync(new CreateProductRequest("Middle", null, 10m, 20));

        Assert.Equal(["Cheap", "Middle", "Pricey"], (await _sut.ListAsync(1, 20, sort: "name")).Items.Select(p => p.Name));
        Assert.Equal(["Pricey", "Middle", "Cheap"], (await _sut.ListAsync(1, 20, sort: "-price")).Items.Select(p => p.Name));
        Assert.Equal(["Pricey", "Middle", "Cheap"], (await _sut.ListAsync(1, 20, sort: "stock")).Items.Select(p => p.Name));
        Assert.Equal(["Middle", "Pricey", "Cheap"], (await _sut.ListAsync(1, 20, sort: "-createdAt")).Items.Select(p => p.Name));
    }

    [Theory]
    [InlineData("bogus")]
    [InlineData("Name")]
    [InlineData("+price")]
    [InlineData("--price")]
    [InlineData("price ")]
    [InlineData("created_at")]
    public async Task ListAsync_invalid_sort_throws_and_skips_repository(string sort)
    {
        var ex = await Assert.ThrowsAsync<ValidationException>(() => _sut.ListAsync(1, 20, sort: sort));

        Assert.Equal("Sort must be one of: name, -name, price, -price, stock, -stock, createdAt, -createdAt.", ex.Message);
        Assert.Equal(0, _repository.ListCalls);
        Assert.Equal(0, _repository.CountCalls);
    }

    [Fact]
    public async Task DeleteManyAsync_deletes_only_own_products_counts_duplicates_once_and_ignores_the_rest()
    {
        var own1 = await _sut.CreateAsync(new CreateProductRequest("Own 1", null, 1m, 0));
        var own2 = await _sut.CreateAsync(new CreateProductRequest("Own 2", null, 1m, 0));
        var kept = await _sut.CreateAsync(new CreateProductRequest("Kept", null, 1m, 0));
        var foreign = AddForeignProduct();

        var result = await _sut.DeleteManyAsync([own1.Id, own2.Id, own1.Id, foreign.Id, Guid.NewGuid()]);

        Assert.Equal(new BulkDeleteProductsResponse(2), result);
        Assert.Equal("user-a", _repository.LastDeleteOwner);
        Assert.Equal(4, _repository.LastDeleteIds!.Count); // duplicates removed before the repository call
        Assert.Equal([kept.Id, foreign.Id], _repository.Items.Select(p => p.Id));
    }

    [Fact]
    public async Task DeleteManyAsync_with_no_matches_returns_zero()
    {
        var foreign = AddForeignProduct();

        var result = await _sut.DeleteManyAsync([foreign.Id, Guid.NewGuid()]);

        Assert.Equal(0, result.DeletedCount);
        Assert.Contains(foreign, _repository.Items);
    }

    [Fact]
    public async Task DeleteManyAsync_accepts_exactly_100_ids()
    {
        var own = await _sut.CreateAsync(new CreateProductRequest("Own", null, 1m, 0));
        var ids = Enumerable.Range(0, 99).Select(_ => Guid.NewGuid()).Append(own.Id).ToList();

        var result = await _sut.DeleteManyAsync(ids);

        Assert.Equal(1, result.DeletedCount);
        Assert.Empty(_repository.Items);
    }

    public static TheoryData<int?> InvalidBulkDeleteSizes => new() { null, 0, 101 };

    [Theory]
    [MemberData(nameof(InvalidBulkDeleteSizes))]
    public async Task DeleteManyAsync_with_missing_empty_or_too_many_ids_throws_and_deletes_nothing(int? size)
    {
        var own = await _sut.CreateAsync(new CreateProductRequest("Own", null, 1m, 0));
        var savesBefore = _repository.SaveCount;
        List<Guid>? ids = size is null ? null : Enumerable.Range(0, size.Value).Select(_ => own.Id).ToList();

        var ex = await Assert.ThrowsAsync<ValidationException>(() => _sut.DeleteManyAsync(ids));

        Assert.Equal("Ids must contain between 1 and 100 items.", ex.Message);
        Assert.Equal([own.Id], _repository.Items.Select(p => p.Id));
        Assert.Null(_repository.LastDeleteOwner);
        Assert.Equal(savesBefore, _repository.SaveCount);
    }

    private sealed class FixedTimeProvider(DateTimeOffset now) : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = now;

        public override DateTimeOffset GetUtcNow() => Now;
    }

    private sealed class FakeCurrentUser(string userId) : ICurrentUser
    {
        public string UserId { get; } = userId;
    }

    private sealed class FakeProductRepository : IProductRepository
    {
        public List<Product> Items { get; } = [];
        public int SaveCount { get; private set; }

        public Task<Product?> GetByIdAsync(Guid id, string ownerId, CancellationToken ct = default)
        {
            LastGetOwner = ownerId;
            return Task.FromResult(Items.FirstOrDefault(p => p.Id == id && p.OwnerId == ownerId));
        }

        public ProductListQuery? LastQuery { get; private set; }
        public string? LastCountSearch { get; private set; }
        public string? LastGetOwner { get; private set; }
        public string? LastListOwner { get; private set; }
        public string? LastCountOwner { get; private set; }
        public int ListCalls { get; private set; }
        public int CountCalls { get; private set; }

        // Mirrors the real repository's contract: case-insensitive filter on name or description,
        // then order. LINQ OrderBy is stable, so ties keep insertion order (the real one breaks them by id).
        public Task<IReadOnlyList<Product>> ListAsync(string ownerId, ProductListQuery query, int skip, int take, CancellationToken ct = default)
        {
            ListCalls++;
            LastQuery = query;
            LastListOwner = ownerId;
            var filtered = Filter(ownerId, query.Search);
            Func<Product, object> key = query.SortBy switch
            {
                ProductSortField.Name => p => p.Name,
                ProductSortField.Price => p => p.Price,
                ProductSortField.Stock => p => p.Stock,
                _ => p => p.CreatedAtUtc,
            };
            var ordered = query.Descending ? filtered.OrderByDescending(key) : filtered.OrderBy(key);
            return Task.FromResult<IReadOnlyList<Product>>(ordered.Skip(skip).Take(take).ToList());
        }

        public Task<int> CountAsync(string ownerId, string? search, CancellationToken ct = default)
        {
            CountCalls++;
            LastCountSearch = search;
            LastCountOwner = ownerId;
            return Task.FromResult(Filter(ownerId, search).Count());
        }

        private IEnumerable<Product> Filter(string ownerId, string? search) =>
            search is null
                ? Items.Where(p => p.OwnerId == ownerId)
                : Items.Where(p => p.OwnerId == ownerId).Where(p =>
                    p.Name.Contains(search, StringComparison.OrdinalIgnoreCase) ||
                    (p.Description?.Contains(search, StringComparison.OrdinalIgnoreCase) ?? false));

        public string? LastDeleteOwner { get; private set; }
        public IReadOnlyCollection<Guid>? LastDeleteIds { get; private set; }

        public Task<int> DeleteOwnedByIdsAsync(string ownerId, IReadOnlyCollection<Guid> ids, CancellationToken ct = default)
        {
            LastDeleteOwner = ownerId;
            LastDeleteIds = ids;
            return Task.FromResult(Items.RemoveAll(p => p.OwnerId == ownerId && ids.Contains(p.Id)));
        }

        public void Add(Product product) => Items.Add(product);

        public void Remove(Product product) => Items.Remove(product);

        public Task SaveChangesAsync(CancellationToken ct = default)
        {
            SaveCount++;
            return Task.CompletedTask;
        }
    }
}
