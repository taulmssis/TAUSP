using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TAUPortal.Migrations
{
    /// <inheritdoc />
    public partial class AddRegistrationWindow : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "RegistrationCloseDate",
                table: "Semesters",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "RegistrationOpenDate",
                table: "Semesters",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "RegistrationCloseDate",
                table: "Sections",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "RegistrationOpenDate",
                table: "Sections",
                type: "timestamp with time zone",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "RegistrationCloseDate",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "RegistrationOpenDate",
                table: "Semesters");

            migrationBuilder.DropColumn(
                name: "RegistrationCloseDate",
                table: "Sections");

            migrationBuilder.DropColumn(
                name: "RegistrationOpenDate",
                table: "Sections");
        }
    }
}
