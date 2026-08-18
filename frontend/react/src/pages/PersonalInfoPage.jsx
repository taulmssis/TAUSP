import React, { useEffect, useState } from "react";

export default function PersonalInfo() {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadStudent() {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error("No authentication token found.");
        }

        const response = await fetch("/api/students/me", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (!response.ok) {
          throw new Error(`HTTP error: ${response.status}`);
        }

        const data = await response.json();

        console.log("Student:", data);
        setStudent(data);
      } catch (err) {
        console.error("Failed to load student:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadStudent();
  }, []);

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    });
  };

  if (loading) {
    return (
      <div className="page">
        <h1>Personal Information</h1>
        <p>Loading...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <h1>Personal Information</h1>
        <p className="error-text">
          Couldn't load information: {error}
        </p>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="page">
        <h1>Personal Information</h1>
        <p>No student information found.</p>
      </div>
    );
  }

  const fullName = [
    student.firstName,
    student.lastName
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="page">

      <h1>Personal Information</h1>

      <div className="profile-card">

        <img
          className="profile-photo"
          src="/assets/profile.jpeg"
          alt="Profile"
        />

        <div className="profile-main">

          <h2>{fullName || "—"}</h2>

          <p className="student-id">
            Student ID: {student.studentId ?? "—"}
          </p>

          <div className="badges">

            <span className="badge active">
              Active
            </span>

            <span className="badge metu">
              METU
            </span>

            <span className="badge department">
              {student.departmentName ?? "—"}
            </span>

          </div>

        </div>
      </div>

      <div className="info-section">

        <h2>General Information</h2>

        <div className="info-row">
          <span>Full Name</span>
          <span>{fullName || "—"}</span>
        </div>

        <div className="info-row">
          <span>Father Name</span>
          <span>{student.fatherName ?? "—"}</span>
        </div>

        <div className="info-row">
          <span>Gender</span>
          <span>{student.gender ?? "—"}</span>
        </div>

        <div className="info-row">
          <span>Date of Birth</span>
          <span>{formatDate(student.birthDate)}</span>
        </div>

        <div className="info-row">
          <span>Nationality</span>
          <span>{student.nationality ?? "—"}</span>
        </div>

      </div>

      <div className="info-section">

        <h2>Contact Information</h2>

        <div className="info-row">
          <span>University Email</span>
          <span>{student.universityEmail ?? "—"}</span>
        </div>

        <div className="info-row">
          <span>Personal Email</span>
          <span>{student.personalEmail ?? "—"}</span>
        </div>

        <div className="info-row">
          <span>Phone</span>
          <span>{student.phone ?? "—"}</span>
        </div>

      </div>

      <div className="info-section">

        <h2>Address</h2>

        <div className="info-row">
          <span>Country</span>
          <span>{student.country ?? "—"}</span>
        </div>

        <div className="info-row">
          <span>City</span>
          <span>{student.city ?? "—"}</span>
        </div>

        <div className="info-row">
          <span>Address</span>
          <span>{student.address ?? "—"}</span>
        </div>

      </div>

    </div>
  );
}