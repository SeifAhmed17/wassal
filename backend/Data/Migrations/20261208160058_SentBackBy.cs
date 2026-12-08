using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Wassal.Data.Migrations
{
    /// <inheritdoc />
    public partial class SentBackBy : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "SentBackById",
                table: "Orders",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Orders_SentBackById",
                table: "Orders",
                column: "SentBackById");

            migrationBuilder.AddForeignKey(
                name: "FK_Orders_AspNetUsers_SentBackById",
                table: "Orders",
                column: "SentBackById",
                principalTable: "AspNetUsers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Orders_AspNetUsers_SentBackById",
                table: "Orders");

            migrationBuilder.DropIndex(
                name: "IX_Orders_SentBackById",
                table: "Orders");

            migrationBuilder.DropColumn(
                name: "SentBackById",
                table: "Orders");
        }
    }
}
