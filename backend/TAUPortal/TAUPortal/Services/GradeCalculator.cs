using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public static class GradeCalculator
    {
        public static decimal CalculateFinalResult(IEnumerable<AssessmentResult> results)
        {
            var resultsList = results.ToList();

            if (resultsList.Count == 0) throw new ArgumentException("No assesment results were provided");

            var totalWeight = resultsList.Sum(r => r.Assessment.Weight);

            if (totalWeight != 1.0m) throw new ArgumentException("Total weight must be equal to 1");

            return Math.Round(
                resultsList.Sum(
                    r => r.Score * r.Assessment.Weight), 2);
        }
    }
}
