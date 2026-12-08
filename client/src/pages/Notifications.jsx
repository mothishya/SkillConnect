
import { useEffect, useState } from "react";
import api from "../api";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch notifications from backend
  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/notifications");

      setNotifications(response.data.notifications);
      setUnreadCount(response.data.unreadCount);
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

  // Mark notification as read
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

  return (
    <div className="notifications-page">
      <h1>Notifications</h1>

      <p>
        You have <strong>{unreadCount}</strong> unread notifications.
      </p>

      {loading && <p>Loading notifications...</p>}

      {error && (
        <div>
          <p>{error}</p>
          <button onClick={fetchNotifications}>Retry</button>
        </div>
      )}

      {!loading && !error && notifications.length === 0 && (
        <p>No notifications yet.</p>
      )}

      <div className="notification-list">
        {notifications.map((notification) => (
          <div
            key={notification._id}
            className={`notification-card ${
              notification.isRead ? "read" : "unread"
            }`}
          >
            <h3>
              {notification.type === "request_received" &&
                "New Connection Request"}

              {notification.type === "request_accepted" &&
                "Connection Accepted"}

              {notification.type === "request_rejected" &&
                "Connection Rejected"}
            </h3>

            <p>{notification.message}</p>

            <p>
              From: {notification.sender?.name || "Unknown Student"}
            </p>

            <small>
              {new Date(notification.createdAt).toLocaleString()}
            </small>

            {notification.isRead ? (
              <p>✓ Read</p>
            ) : (
              <button
                onClick={() => markAsRead(notification._id)}
              >
                Mark as Read
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default Notifications;
