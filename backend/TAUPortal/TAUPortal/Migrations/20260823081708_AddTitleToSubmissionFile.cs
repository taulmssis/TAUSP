using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TAUPortal.Migrations
{
    /// <inheritdoc />
    public partial class AddTitleToSubmissionFile : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Title",
                table: "SubmissionFiles",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Title",
                table: "SubmissionFiles");
        }
    }
}
