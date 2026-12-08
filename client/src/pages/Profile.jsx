
import { useEffect, useState } from "react";
import api from "../api";

function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    name: "",
    department: "",
    college: "",
    bio: "",
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await api.get("/auth/profile");
      setUser(response.data.user);

      setForm({
        name: response.data.user.name || "",
        department: response.data.user.department || "",
        college: response.data.user.college || "",
        bio: response.data.user.bio || "",
      });
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load profile."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await api.put("/auth/profile", form);

      setUser(response.data.user);
      setEditing(false);
      setMessage("Profile updated successfully!");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setForm({
      name: user.name || "",
      department: user.department || "",
      college: user.college || "",
      bio: user.bio || "",
    });

    setEditing(false);
    setError("");
  };

  if (loading) {
    return <div className="profile-loading">Loading your profile...</div>;
  }

  if (error && !user) {
    return <div className="profile-error">{error}</div>;
  }

  if (!user) return null;

  const initial = user.name?.charAt(0).toUpperCase() || "S";

  return (
    <div className="profile-page">
      <div className="profile-container">

        <div className="profile-header">
          <div className="profile-avatar">{initial}</div>

          <div className="profile-heading">
            <span className="profile-label">STUDENT PROFILE</span>
            <h1>{user.name}</h1>
            <p>{user.email}</p>
            <span className="student-badge">Student Account</span>
          </div>

          {!editing && (
            <button
              className="primary-btn profile-edit-btn"
              onClick={() => {
                setMessage("");
                setEditing(true);
              }}
            >
              Edit Profile
            </button>
          )}
        </div>

        {message && <p className="profile-success">{message}</p>}
        {error && <p className="profile-error">{error}</p>}

        {editing ? (
          <section className="profile-section">
            <div className="section-heading">
              <h2>Edit Personal Details</h2>
              <p>Update your SkillConnect profile information.</p>
            </div>

            <form onSubmit={handleSave} className="profile-edit-form">
              <label>Full Name</label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                required
              />

              <label>Department</label>
              <input
                name="department"
                value={form.department}
                onChange={handleChange}
                placeholder="Example: CCE"
              />

              <label>College</label>
              <input
                name="college"
                value={form.college}
                onChange={handleChange}
                placeholder="Enter your college name"
              />

              <label>About Me</label>
              <textarea
                name="bio"
                value={form.bio}
                onChange={handleChange}
                rows="4"
                placeholder="Tell others about yourself..."
              />

              <div className="profile-form-actions">
                <button
                  type="submit"
                  className="primary-btn"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>

                <button
                  type="button"
                  className="profile-cancel-btn"
                  onClick={handleCancel}
                  disabled={saving}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        ) : (
          <>
            <section className="profile-section">
              <div className="section-heading">
                <h2>Personal Information</h2>
                <p>Your academic and personal details</p>
              </div>

              <div className="profile-info-grid">
                <div className="profile-info-item">
                  <span>Department</span>
                  <strong>{user.department || "Not added yet"}</strong>
                </div>

                <div className="profile-info-item">
                  <span>College</span>
                  <strong>{user.college || "Not added yet"}</strong>
                </div>
              </div>
            </section>

            <section className="profile-section">
              <div className="section-heading">
                <h2>About Me</h2>
                <p>A little introduction about yourself</p>
              </div>

              <div className="profile-bio">
                {user.bio || "You haven't added your introduction yet."}
              </div>
            </section>

            <section className="profile-section">
              <div className="section-heading">
                <h2>Skills Offered</h2>
                <p>Skills you can teach other students</p>
              </div>

              <div className="skill-tags">
                {user.skillsOffered?.length > 0 ? (
                  user.skillsOffered.map((skill, index) => (
                    <span className="skill-tag offered" key={index}>
                      {skill}
                    </span>
                  ))
                ) : (
                  <p className="empty-skills">No skills offered yet.</p>
                )}
              </div>
            </section>

            <section className="profile-section">
              <div className="section-heading">
                <h2>Skills Wanted</h2>
                <p>Skills you want to learn from others</p>
              </div>

              <div className="skill-tags">
                {user.skillsWanted?.length > 0 ? (
                  user.skillsWanted.map((skill, index) => (
                    <span className="skill-tag wanted" key={index}>
                      {skill}
                    </span>
                  ))
                ) : (
                  <p className="empty-skills">No skills wanted yet.</p>
                )}
              </div>
            </section>
          </>
        )}

      </div>
    </div>
  );
}

export default Profile;
