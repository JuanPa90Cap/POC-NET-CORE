using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PocNet.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddProductOwner : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Existing products have no owner and cannot be attributed to anyone: delete them
            // before the required OwnerId column (and its FK to AspNetUsers) is added.
            migrationBuilder.Sql("DELETE FROM products;");

            migrationBuilder.AddColumn<string>(
                name: "OwnerId",
                table: "products",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateIndex(
                name: "IX_products_OwnerId",
                table: "products",
                column: "OwnerId");

            migrationBuilder.AddForeignKey(
                name: "FK_products_AspNetUsers_OwnerId",
                table: "products",
                column: "OwnerId",
                principalTable: "AspNetUsers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        // Removes the owner column only; products deleted by Up() are not restored.
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_products_AspNetUsers_OwnerId",
                table: "products");

            migrationBuilder.DropIndex(
                name: "IX_products_OwnerId",
                table: "products");

            migrationBuilder.DropColumn(
                name: "OwnerId",
                table: "products");
        }
    }
}
