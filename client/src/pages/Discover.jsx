
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../api";

function Discover() {
  const [skill, setSkill] = useState("");
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  // Load all students when the page opens
  const fetchAllStudents = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/skills/all");

      setStudents(response.data.students || []);
    } catch (err) {
      setStudents([]);
      setError(
        err.response?.data?.message ||
        "Unable to load students. Please log in and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllStudents();
  }, []);

  // Search students by skill
  const handleSearch = async (e) => {
    e.preventDefault();

    if (!skill.trim()) {
      setError("Please enter a skill to search.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSearched(true);

      const response = await api.get(
        `/skills/discover?skill=${encodeURIComponent(skill.trim())}`
      );

      setStudents(response.data.students || []);
    } catch (err) {
      setStudents([]);
      setError(
        err.response?.data?.message ||
        "Unable to discover students. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Clear search and display all students again
  const handleClearSearch = () => {
    setSkill("");
    setSearched(false);
    fetchAllStudents();
  };

  return (
    <div className="discover-page">

      <div className="discover-header">
        <h1>Discover Students</h1>
        <p>Find students who can share the skills you want to learn.</p>
      </div>

      <form className="discover-search" onSubmit={handleSearch}>
        <input
          type="text"
          placeholder="Search skills (Java, Python, React...)"
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
        />

        <button type="submit" disabled={loading}>
          {loading ? "Please wait..." : "Search"}
        </button>

        {searched && (
          <button
            type="button"
            onClick={handleClearSearch}
            disabled={loading}
          >
            Clear Search
          </button>
        )}
      </form>

      {error && <p className="discover-error">{error}</p>}

      {loading && <p>Loading students...</p>}

      {!loading && !error && students.length === 0 && (
        <p className="discover-empty">
          {searched
            ? "No students found for this skill. Try another skill."
            : "No students registered yet."}
        </p>
      )}

      {!loading && students.length > 0 && (
        <>
          <h2 className="discover-results-title">
            {searched
              ? `Found ${students.length} student(s)`
              : `All Students (${students.length})`}
          </h2>

          <div className="student-grid">
            {students.map((student) => (
              <div className="student-card" key={student._id}>

                <div className="student-avatar">
                  {student.name?.charAt(0).toUpperCase()}
                </div>

                <h3>{student.name}</h3>
                <p>{student.department || "Department not added"}</p>
                <p>{student.college || "College not added"}</p>

                <p className="student-bio">
                  {student.bio || "No bio available"}
                </p>

                <div className="student-skills">
                  <strong>Skills Offered</strong>

                  <div className="skill-tags">
                    {student.skillsOffered?.map((item, index) => (
                      <span key={index}>{item}</span>
                    ))}
                  </div>
                </div>

                <Link
                  to={`/student/${student._id}`}
                  className="view-profile-btn"
                >
                  View Profile
                </Link>

              </div>
            ))}
          </div>
        </>
      )}

    </div>
  );
}

export default Discover;
