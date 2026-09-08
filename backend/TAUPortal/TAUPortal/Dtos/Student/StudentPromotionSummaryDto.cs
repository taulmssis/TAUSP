namespace TAUPortal.Dtos.Student
{
    public record StudentPromotionSummaryDto(
        int TotalConsidered,
        int Promoted,
        int HeldBack,
        int Graduated
    );
}


