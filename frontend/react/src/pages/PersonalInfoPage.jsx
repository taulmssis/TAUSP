import React from "react";

export default function PersonalInfo() {

    return (

        <div className="page">

            <h1>Personal Information</h1>

            <div className="profile-card">

                <img
                    className="profile-photo"
                    src="/src/assets/profile-large.jpg"
                    alt="Profile"
                />

                <div className="profile-main">

                    <h2>Walter White</h2>

                    <p className="student-id">
                        Student ID: 2023000000
                    </p>

                    <div className="badges">

                        <span className="badge active">
                            Active
                        </span>

                        <span className="badge metu">
                            METH
                        </span>

                        <span className="badge department">
                            Computer Engineering
                        </span>

                    </div>

                </div>

            </div>

            <div className="info-section">

                <h2> General Information</h2>

                <div className="info-row">
                    <span>Full Name</span>
                    <span>Walter White</span>
                </div>

                <div className="info-row">
                    <span>Gender</span>
                    <span>Male</span>
                </div>

                <div className="info-row">
                    <span>Date of Birth</span>
                    <span>06 July 1967</span>
                </div>

                <div className="info-row">
                    <span>Nationality</span>
                    <span>Azerbaijani</span>
                </div>

            </div>

            <div className="info-section">

                <h2>Contact Information</h2>

                <div className="info-row">
                    <span>University Email</span>
                    <span>iam.thedanger@tau.edu.az</span>
                </div>

                <div className="info-row">
                    <span>Personal Email</span>
                    <span>heisenberg@gmail.com</span>
                </div>

                <div className="info-row">
                    <span>Phone</span>
                    <span>+994 55 691 07 20</span>
                </div>

            </div>

            <div className="info-section">

                <h2>Address</h2>

                <div className="info-row">
                    <span>Country</span>
                    <span>USA</span>
                </div>

                <div className="info-row">
                    <span>City</span>
                    <span>Albuquerque</span>
                </div>

                <div className="info-row">
                    <span>Address</span>
                    <span>308 Negra Arroyo Lane</span>
                </div>

            </div>

        </div>

    );

}
