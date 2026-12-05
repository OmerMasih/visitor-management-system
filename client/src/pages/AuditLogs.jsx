import { useEffect, useState } from "react";
import API_URL from "../config";
import DashboardSidebar from "../components/DashboardSidebar";
import "./AuditLogs.css";

function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const fetchAuditLogs = async () => {
    try {
      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("adminToken");

      if (!token) {
        window.location.assign("/admin/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/audit-logs`, {
        cache: "no-store",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401) {
        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminUser");
        window.location.assign("/admin/login");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load audit logs.");
      }

      setLogs(data.logs || []);
    } catch (err) {
      console.error("Fetch audit logs error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
  }, []);

  const handleDelete = async (log) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete this audit log?\n\nUser: ${log.username}\nAction: ${log.action}\n\nThis action cannot be undone.`,
    );

    if (!confirmed) return;

    try {
      setDeletingId(log._id);
      setError("");

      const token = sessionStorage.getItem("adminToken");

      if (!token) {
        window.location.assign("/admin/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/audit-logs/${log._id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401) {
        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminUser");
        window.location.assign("/admin/login");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete audit log.");
      }

      // Refresh the list to include the deletion record
      await fetchAuditLogs();
    } catch (err) {
      console.error("Delete audit log error:", err);
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return "—";
    return new Date(date).toLocaleString();
  };

  const filteredLogs = logs.filter((log) => {
    const search = searchTerm.toLowerCase();

    return (
      log.username?.toLowerCase().includes(search) ||
      log.action?.toLowerCase().includes(search) ||
      log.description?.toLowerCase().includes(search) ||
      log.role?.toLowerCase().includes(search)
    );
  });

  return (
    <div className="admin-layout">
      <DashboardSidebar />

      <main className="admin-main">
        <div className="audit-logs-page">
          <header className="audit-header">
            <div>
              <p className="welcome-label">ADMINISTRATION PORTAL</p>
              <h1>Audit Logs</h1>
              <p>Track important activities performed in the system.</p>
            </div>

            <button
              className="refresh-button"
              onClick={fetchAuditLogs}
              disabled={loading}
            >
              {loading ? "Loading..." : "↻ Refresh"}
            </button>
          </header>

          <section className="audit-summary">
            <h3>Total Activities</h3>
            <p>{logs.length}</p>
          </section>

          <section className="audit-controls">
            <input
              type="text"
              placeholder="Search username, action, or description..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </section>

          {error && <p className="error-message">{error}</p>}

          <section className="audit-table-wrapper">
            <table className="audit-table">
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>User</th>
                  <th>Role</th>
                  <th>Action</th>
                  <th>Description</th>
                  <th>Manage</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6">Loading audit logs...</td>
                  </tr>
                ) : filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan="6">No audit logs found.</td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => (
                    <tr key={log._id}>
                      <td>{formatDate(log.createdAt)}</td>
                      <td>{log.username}</td>
                      <td>{log.role}</td>
                      <td>{log.action}</td>
                      <td>{log.description}</td>
                      <td>
                        <button
                          className="delete-audit-button"
                          onClick={() => handleDelete(log)}
                          disabled={deletingId === log._id}
                        >
                          {deletingId === log._id ? "Deleting..." : "Delete"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>

          <footer className="audit-footer">
            Showing {filteredLogs.length} of {logs.length} activities
          </footer>
        </div>
      </main>
    </div>
  );
}

export default AuditLogs;
