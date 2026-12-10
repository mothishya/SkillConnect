
import { useEffect, useState } from "react";
import api from "../api";

function Connections() {
  const [requests, setRequests] = useState([]);
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [processingId, setProcessingId] = useState("");

  // Fetch incoming requests and accepted connections
  const fetchData = async () => {
    try {
      setLoading(true);
      setMessage("");

      const [requestResponse, connectionResponse] = await Promise.all([
        api.get("/connections/incoming"),
        api.get("/connections/my-connections"),
      ]);

      setRequests(requestResponse.data.requests || []);
      setConnections(connectionResponse.data.connections || []);
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Unable to load connection details"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Accept or reject a request
  const handleRequest = async (id, status) => {
    try {
      setProcessingId(id);
      setMessage("");

      const response = await api.patch(`/connections/${id}/status`, {
        status,
      });

      setMessage(response.data.message);

      // Remove the processed request
      setRequests((previous) =>
        previous.filter((request) => request._id !== id)
      );

      // Refresh accepted connections if request was accepted
      if (status === "accepted") {
        const connectionResponse = await api.get(
          "/connections/my-connections"
        );

        setConnections(connectionResponse.data.connections || []);
      }
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Unable to update connection request"
      );
    } finally {
      setProcessingId("");
    }
  };

  if (loading) {
    return (
      <div className="connections-page">
        <h2>Loading your connections...</h2>
      </div>
    );
  }

  return (
    <div className="connections-page">

      <div className="connections-container">

        <div className="connections-header">
          <span className="notifications-label">
            BUILD YOUR NETWORK
          </span>

          <h1>My Connections</h1>

          <p>
            Connect with students, share knowledge and learn together.
          </p>
        </div>

        {message && (
          <div className="connection-message">
            {message}
          </div>
        )}

        {/* Incoming Requests */}
        <section className="connection-section">

          <div className="connection-section-heading">
            <h2>Incoming Requests</h2>
            <span>{requests.length} Pending</span>
          </div>

          {requests.length === 0 ? (
            <div className="connection-empty">
              <h3>No pending requests</h3>
              <p>
                When someone sends you a connection request,
                it will appear here.
              </p>
            </div>
          ) : (
            <div className="connection-grid">
              {requests.map((request) => (
                <div className="connection-card" key={request._id}>

                  <div className="connection-avatar">
                    {request.sender?.name?.charAt(0).toUpperCase() || "S"}
                  </div>

                  <h3>{request.sender?.name || "Unknown Student"}</h3>

                  <p>{request.sender?.department || "Department not added"}</p>

                  <p>{request.sender?.college || "College not added"}</p>

                  <div className="connection-actions">
                    <button
                      disabled={processingId === request._id}
                      onClick={() =>
                        handleRequest(request._id, "accepted")
                      }
                    >
                      {processingId === request._id
                        ? "Please wait..."
                        : "Accept"}
                    </button>

                    <button
                      disabled={processingId === request._id}
                      onClick={() =>
                        handleRequest(request._id, "rejected")
                      }
                    >
                      Reject
                    </button>
                  </div>

                </div>
              ))}
            </div>
          )}

        </section>

        {/* Accepted Connections */}
        <section className="connection-section">

          <div className="connection-section-heading">
            <h2>My Accepted Connections</h2>
            <span>{connections.length} Connected</span>
          </div>

          {connections.length === 0 ? (
            <div className="connection-empty">
              <h3>No connections yet</h3>
              <p>
                Accept a connection request to start building
                your learning network.
              </p>
            </div>
          ) : (
            <div className="connection-grid">

              {connections.map((item) => (
                <div
                  className="connection-card accepted-card"
                  key={item.connectionId}
                >

                  <div className="connection-avatar">
                    {item.connectedUser?.name
                      ?.charAt(0).toUpperCase() || "S"}
                  </div>

                  <h3>
                    {item.connectedUser?.name || "Unknown Student"}
                  </h3>

                  <p>
                    {item.connectedUser?.department || "Department not added"}
                  </p>

                  <p>
                    {item.connectedUser?.college || "College not added"}
                  </p>

                  <span className="connected-badge">
                    ✓ Connected
                  </span>

                </div>
              ))}

            </div>
          )}

        </section>

      </div>
    </div>
  );
}

export default Connections;
