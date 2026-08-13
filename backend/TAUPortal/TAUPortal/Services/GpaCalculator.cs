namespace TAUPortal.Services
{
    public static class GpaCalculator
            // arabir comment qoyun kod oxunaqli olsun pls
    {
        public static decimal CalculateGpa(IEnumerable<CourseGrade> courses)

            // This method can calculate both GPA and CGPA, depending on the input. 
            // If you want to calculate the CGPA, pass all the courses as the function variable.
            
        {
            var courseList = courses.ToList();
            if (courseList.Count == 0) throw new ArgumentException("No courses were provided");
            if (courseList.Any(c => c.Credits < 0)) throw new ArgumentException("Credits cannot be smaller than zero");

            var totalCredits = courseList.Sum(c => c.Credits);
            if (totalCredits == 0) throw new ArgumentException("Cannot calculate GPA with 0 total credits");

            var totalPoints = courseList.Sum(c => c.GradePoint * c.Credits);

            return Math.Round(totalPoints / totalCredits, 2);


        }
    }        
}
