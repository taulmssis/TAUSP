using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace TAUPortal.Migrations
{
    /// <inheritdoc />
    public partial class StudentNumberAdded : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "StudentNumber",
                table: "Students",
                type: "character(9)",
                fixedLength: true,
                maxLength: 9,
                nullable: false,
                defaultValue: "");

            // The default above gives every existing row the same empty string, which the
            // unique index below would then reject on any database with more than one
            // student. Back-fill a unique placeholder (their own ID, zero-padded) first;
            // it doesn't need to pass StudentNumberHelper's checksum since it's only ever
            // read as an opaque identifier, not regenerated for already-created students.
            migrationBuilder.Sql(
                @"UPDATE ""Students"" SET ""StudentNumber"" = LPAD(""ID""::text, 9, '0');");

            migrationBuilder.CreateTable(
                name: "StudentNumberSequences",
                columns: table => new
                {
                    Year = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    LastValue = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StudentNumberSequences", x => x.Year);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Students_StudentNumber",
                table: "Students",
                column: "StudentNumber",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "StudentNumberSequences");

            migrationBuilder.DropIndex(
                name: "IX_Students_StudentNumber",
                table: "Students");

            migrationBuilder.DropColumn(
                name: "StudentNumber",
                table: "Students");
        }
    }
}
