using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TAUPortal.Migrations
{
    /// <inheritdoc />
    public partial class RemoveOldInstructorSectionRelationship : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Sections_Instructors_InstructorID",
                table: "Sections");

            migrationBuilder.DropIndex(
                name: "IX_Sections_InstructorID",
                table: "Sections");

            migrationBuilder.DropColumn(
                name: "InstructorID",
                table: "Sections");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "InstructorID",
                table: "Sections",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Sections_InstructorID",
                table: "Sections",
                column: "InstructorID");

            migrationBuilder.AddForeignKey(
                name: "FK_Sections_Instructors_InstructorID",
                table: "Sections",
                column: "InstructorID",
                principalTable: "Instructors",
                principalColumn: "ID");
        }
    }
}
