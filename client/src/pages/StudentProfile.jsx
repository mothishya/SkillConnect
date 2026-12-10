
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api";

function StudentProfile() {
  const { id } = useParams();

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [requestSent, setRequestSent] = useState(false);

  useEffect(() => {
    const fetchStudent = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(`/skills/profile/${id}`);
        setStudent(response.data.student);
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load student profile."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchStudent();
  }, [id]);

  const sendConnectionRequest = async () => {
    try {
      setSending(true);
      setRequestMessage("");

      const response = await api.post("/connections/send", {
        receiverId: id,
      });

      setRequestSent(true);
      setRequestMessage(
        response.data.message || "Connection request sent successfully!"
      );
    } catch (err) {
      setRequestMessage(
        err.response?.data?.message ||
        "Unable to send connection request."
      );
    } finally {
      setSending(false);
    }
  };

  if (loading) return <p>Loading student profile...</p>;
  if (error) return <p>{error}</p>;
  if (!student) return <p>Student not found.</p>;

  return (
    <div className="discover-page">
      <div className="student-card">

        <div className="student-avatar">
          {student.name?.charAt(0).toUpperCase()}
        </div>

        <h2>{student.name}</h2>
        <p>{student.department || "Department not added"}</p>
        <p>{student.college || "College not added"}</p>

        <h3>About</h3>
        <p>{student.bio || "No bio available"}</p>

        <h3>Skills Offered</h3>
        <div className="skill-tags">
          {student.skillsOffered?.length > 0 ? (
            student.skillsOffered.map((skill, index) => (
              <span key={index}>{skill}</span>
            ))
          ) : (
            <p>No skills added yet.</p>
          )}
        </div>

        <h3>Skills Wanted</h3>
        <div className="skill-tags">
          {student.skillsWanted?.length > 0 ? (
            student.skillsWanted.map((skill, index) => (
              <span key={index}>{skill}</span>
            ))
          ) : (
            <p>No skills added yet.</p>
          )}
        </div>

        <div className="send-request-section">

          {requestMessage && (
            <p className="request-message">{requestMessage}</p>
          )}

          <button
            className="send-request-btn"
            onClick={sendConnectionRequest}
            disabled={sending || requestSent}
          >
            {sending
              ? "Sending..."
              : requestSent
              ? "✓ Request Sent"
              : "+ Send Connection Request"}
          </button>

        </div>

      </div>
    </div>
  );
}

export default StudentProfile;
