using System.Linq;
using TAUPortal.Models.Enums;

namespace TAUPortal.Services
{
    public static class GradeConverter
    {
        private static readonly Dictionary<string, decimal> METUSystem = new()
        {
            { "AA", 4.0m },
            { "BA", 3.5m },
            { "BB", 3.0m },
            { "CB", 2.5m },
            { "CC", 2.0m },
            { "DC", 1.5m },
            { "DD", 1.0m },
            { "FF", 0.0m }
        };

        private static readonly Dictionary<string, decimal> ITUSystem = new()
        {
            { "AA", 4.0m },
            { "BA+", 3.75m },
            { "BA", 3.5m },
            { "BB+", 3.25m },
            { "BB", 3.0m },
            { "CB+", 2.75m },
            { "CB", 2.5m },
            { "CC+", 2.25m },
            { "CC", 2.0m }, // passed
            { "DC+", 1.75m },
            { "DC", 1.5m },
            { "DD+", 1.25m },
            { "DD", 1.0m }, // conditonally passed(gpa 2.0+)
            { "FF", 0.0m } // failed
        };

        private static readonly Dictionary<string, decimal> HacettepeSystem = new()
        {
            { "A1", 4.0m },
            { "A2", 3.75m },
            { "A3", 3.5m },
            { "B1", 3.25m },
            { "B2", 3.0m },
            { "B3", 2.75m },
            { "C1", 2.5m },
            { "C2", 2.25m },
            { "C3", 2.0m }, // passed
            { "D", 1.75m }, // conditionally passed
            { "F1", 0.0m }, // failed
            { "F2", 0.0m }, // failed
            { "F3", 0.0m } // failed
        };

        public static decimal ConvertToGPA (GradeSystem system, string letterGrade)
        {
            Dictionary<string, decimal> selectedSystem = system switch
            {
                GradeSystem.METUSystem => METUSystem,
                GradeSystem.ITUSystem => ITUSystem,
                GradeSystem.HacettepeSystem => HacettepeSystem,
                _ => throw new ArgumentException("Invalid Grading System")
            };

            if (!selectedSystem.TryGetValue(letterGrade, out decimal gpa))
            {
                throw new ArgumentException(
                    $"Invalid letter grade '{letterGrade}' for {system}");
            }

            return gpa;
        }

        // Added so the frontend can offer a dropdown of exactly the letter grades
        // that will actually be accepted for a given department's grading system,
        // instead of a free-text field that only found out a grade was invalid
        // (a typo, or a grade from the wrong system) after the instructor submitted it.
        // Order matches the dictionaries above (highest to lowest).
        public static IReadOnlyList<string> GetValidGrades(GradeSystem system)
        {
            Dictionary<string, decimal> selectedSystem = system switch
            {
                GradeSystem.METUSystem => METUSystem,
                GradeSystem.ITUSystem => ITUSystem,
                GradeSystem.HacettepeSystem => HacettepeSystem,
                _ => throw new ArgumentException("Invalid Grading System")
            };

            return selectedSystem.Keys.ToList();
        }

     }
}
