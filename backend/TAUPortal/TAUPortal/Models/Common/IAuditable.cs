namespace TAUPortal.Models.Common
{
    public interface IAuditable : IHasUpdatedAt
    {
        DateTime CreatedAt { get; set; }
    }
}
