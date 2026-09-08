using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TAUPortal.Migrations
{
    /// <inheritdoc />
    public partial class FixStudentNumberVarLength : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // StudentNumber was a fixed-length character(9) column, but every value
            // GenerateStudentNumber produces is exactly 8 digits, so Postgres silently
            // right-padded every stored value with one trailing space. Any Username
            // built from that value (e.g. "u26010025 ") inherited the same space,
            // making it impossible for the affected student to ever type a matching
            // username. Trim both columns before narrowing the type so existing
            // accounts are repaired, not just newly-created ones.
            migrationBuilder.Sql(@"UPDATE ""Students"" SET ""StudentNumber"" = RTRIM(""StudentNumber"");");
            migrationBuilder.Sql(@"UPDATE ""Users"" SET ""Username"" = RTRIM(""Username"") WHERE ""Username"" <> RTRIM(""Username"");");

            migrationBuilder.AlterColumn<string>(
                name: "StudentNumber",
                table: "Students",
                type: "character varying(8)",
                maxLength: 8,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character(9)",
                oldFixedLength: true,
                oldMaxLength: 9);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "StudentNumber",
                table: "Students",
                type: "character(9)",
                fixedLength: true,
                maxLength: 9,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(8)",
                oldMaxLength: 8);
        }
    }
}
