using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class GradeWeightMismatchException : Exception
    {
        public GradeWeightMismatchException(string message) : base(message) { }
    }

    public static class GradeCalculator
    {
        public static decimal CalculateFinalResult(IEnumerable<AssessmentResult> results)
        {
            var resultsList = results.ToList();

            if (resultsList.Count == 0) throw new ArgumentException("No assessment results were provided");

            var totalWeight = resultsList.Sum(r => r.Assessment.Weight);

            if (totalWeight != 1.0m) throw new GradeWeightMismatchException("Total weight of graded assessments must equal 1.0 before a final grade can be calculated.");

            return Math.Round(
                resultsList.Sum(
                    r => r.Score * r.Assessment.Weight), 2);
        }
    }
}
