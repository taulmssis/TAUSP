using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace TAUPortal.Migrations
{
    /// <inheritdoc />
    public partial class SectionsImproved : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Sections_Instructors_InstructorID",
                table: "Sections");

            migrationBuilder.AlterColumn<int>(
                name: "InstructorID",
                table: "Sections",
                type: "integer",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.CreateTable(
                name: "SectionStaff",
                columns: table => new
                {
                    ID = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    SectionID = table.Column<int>(type: "integer", nullable: false),
                    PersonID = table.Column<int>(type: "integer", nullable: false),
                    Role = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SectionStaff", x => x.ID);
                    table.ForeignKey(
                        name: "FK_SectionStaff_People_PersonID",
                        column: x => x.PersonID,
                        principalTable: "People",
                        principalColumn: "ID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SectionStaff_Sections_SectionID",
                        column: x => x.SectionID,
                        principalTable: "Sections",
                        principalColumn: "ID",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_SectionStaff_PersonID",
                table: "SectionStaff",
                column: "PersonID");

            migrationBuilder.CreateIndex(
                name: "IX_SectionStaff_SectionID_PersonID",
                table: "SectionStaff",
                columns: new[] { "SectionID", "PersonID" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Sections_Instructors_InstructorID",
                table: "Sections",
                column: "InstructorID",
                principalTable: "Instructors",
                principalColumn: "ID");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Sections_Instructors_InstructorID",
                table: "Sections");

            migrationBuilder.DropTable(
                name: "SectionStaff");

            migrationBuilder.AlterColumn<int>(
                name: "InstructorID",
                table: "Sections",
                type: "integer",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "integer",
                oldNullable: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Sections_Instructors_InstructorID",
                table: "Sections",
                column: "InstructorID",
                principalTable: "Instructors",
                principalColumn: "ID",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
