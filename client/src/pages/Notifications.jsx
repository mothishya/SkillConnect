
import { useEffect, useState } from "react";
import api from "../api";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/notifications");

      setNotifications(response.data.notifications || []);
      setUnreadCount(response.data.unreadCount || 0);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to fetch notifications. Please login first."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markAsRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification._id === id
            ? { ...notification, isRead: true }
            : notification
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Unable to mark notification as read"
      );
    }
  };

  const getTitle = (type) => {
    if (type === "request_received") return "New Connection Request";
    if (type === "request_accepted") return "Connection Accepted";
    if (type === "request_rejected") return "Connection Rejected";
    return "Notification";
  };

  return (
    <div className="notifications-page">
      <div className="notifications-container">

        <div className="notifications-header">
          <div>
            <span className="notifications-label">
              STAY UPDATED
            </span>
            <h1>Notifications</h1>
            <p>Keep track of your SkillConnect activities.</p>
          </div>

          <div className="unread-counter">
            <strong>{unreadCount}</strong>
            <span>Unread</span>
          </div>
        </div>

        {loading && (
          <div className="notification-status">
            Loading notifications...
          </div>
        )}

        {error && (
          <div className="notification-status error">
            <p>{error}</p>
            <button onClick={fetchNotifications}>Try Again</button>
          </div>
        )}

        {!loading && !error && notifications.length === 0 && (
          <div className="notification-empty">
            <div className="empty-icon">🔔</div>
            <h2>No notifications yet</h2>
            <p>
              When someone connects with you, their activity
              will appear here.
            </p>
          </div>
        )}

        {!loading && !error && notifications.length > 0 && (
          <div className="notification-list">
            {notifications.map((notification) => (
              <div
                key={notification._id}
                className={`notification-card ${
                  notification.isRead ? "read" : "unread"
                }`}
              >
                <div className="notification-icon">
                  {notification.type === "request_received" && "👋"}
                  {notification.type === "request_accepted" && "🤝"}
                  {notification.type === "request_rejected" && "✉️"}
                </div>

                <div className="notification-content">
                  <div className="notification-title-row">
                    <h3>{getTitle(notification.type)}</h3>

                    {!notification.isRead && (
                      <span className="new-badge">NEW</span>
                    )}
                  </div>

                  <p className="notification-message">
                    {notification.message}
                  </p>

                  <p className="notification-sender">
                    From: {notification.sender?.name || "Unknown Student"}
                  </p>

                  <small>
                    {new Date(notification.createdAt).toLocaleString()}
                  </small>

                  {!notification.isRead && (
                    <button
                      className="mark-read-btn"
                      onClick={() => markAsRead(notification._id)}
                    >
                      ✓ Mark as Read
                    </button>
                  )}

                  {notification.isRead && (
                    <span className="read-label">✓ Read</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}

export default Notifications;
