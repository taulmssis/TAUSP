using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TAUPortal.Migrations
{
    /// <inheritdoc />
    public partial class AdditionalFeaturesInDatabase : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Residency",
                table: "Students");

            migrationBuilder.AddColumn<string>(
                name: "Address",
                table: "People",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "City",
                table: "People",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Country",
                table: "People",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Nationality",
                table: "People",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PersonalEmail",
                table: "People",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Address",
                table: "People");

            migrationBuilder.DropColumn(
                name: "City",
                table: "People");

            migrationBuilder.DropColumn(
                name: "Country",
                table: "People");

            migrationBuilder.DropColumn(
                name: "Nationality",
                table: "People");

            migrationBuilder.DropColumn(
                name: "PersonalEmail",
                table: "People");

            migrationBuilder.AddColumn<string>(
                name: "Residency",
                table: "Students",
                type: "text",
                nullable: true);
        }
    }
}
