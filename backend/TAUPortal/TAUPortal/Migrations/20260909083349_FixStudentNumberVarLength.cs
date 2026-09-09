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
            // StudentNumber was a fixed-length character(9) column. Every value
            // StudentNumberHelper.GenerateStudentNumber actually produces is exactly
            // 8 digits, so Postgres silently right-padded those values with one
            // trailing space to fill the 9th slot. Any Username built from a padded
            // value (e.g. "u26010025 ") inherited the same invisible space, making
            // it impossible for the affected student to ever type a matching
            // username. Trim both columns so any padded accounts are repaired, not
            // just newly-created ones.
            //
            // Three real accounts (student IDs 2, 3, 4) had genuine 9-digit numbers
            // predating this generator - those were hand-corrected to the current
            // 8-digit format (with matching Username updates and a StudentNumberSequences
            // bump) in a prior step of this same migration effort, so this AlterColumn
            // no longer needs to truncate anything.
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
