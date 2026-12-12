import { Link } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BookOpenCheck, CalendarClock, CalendarDays, Clock, GraduationCap, Star, Users, Wrench } from "lucide-react";
import useAsync from "../hooks/useAsync";
import { userService } from "../services";
import { useAuth } from "../context/AuthContext";
import StatCard from "../components/StatCard";
import Avatar from "../components/Avatar";
import StudentCard from "../components/StudentCard";
import { EmptyState, ErrorState, SkeletonList } from "../components/States";
import { formatDateTime, timeAgo } from "../utils/format";

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(async () => {
    const [dash, rec] = await Promise.all([userService.dashboard(), userService.recommendations()]);
    return { ...dash, matches: rec.matches };
  }, []);

  if (loading) return <SkeletonList rows={4} height={110} />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const { stats, upcoming, notifications, progress, matches } = data;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{greeting}, {user.name.split(" ")[0]}</h1>
          <p>Here's what's happening with your learning.</p>
        </div>
        <Link to="/discover" className="btn btn-primary">Find learning partners</Link>
      </div>

      {stats.profileCompletion < 80 && (
        <div className="card card-pad mb-3 row wrap" style={{ gap: 16 }}>
          <div style={{ flex: 1, minWidth: 220 }}>
            <strong>Your profile is {stats.profileCompletion}% complete</strong>
            <div className="progress mt-1"><span style={{ width: `${stats.profileCompletion}%` }} /></div>
            <p className="small muted mt-1 mb-0">Complete profiles get more connection requests.</p>
          </div>
          <Link to="/profile" className="btn btn-outline btn-sm">Complete profile</Link>
        </div>
      )}

      <div className="grid-4 mb-3">
        <StatCard icon={Wrench} label="Skills offered" value={stats.skillsOffered} tone="purple" />
        <StatCard icon={GraduationCap} label="Skills wanted" value={stats.skillsWanted} tone="teal" />
        <StatCard icon={Users} label="Connections" value={stats.connections} tone="navy" />
        <StatCard icon={Clock} label="Pending requests" value={stats.pendingRequests} tone="amber" hint={`${stats.pendingConnectionRequests} connection · ${stats.pendingSessionRequests} session`} />
        <StatCard icon={CalendarClock} label="Upcoming sessions" value={stats.upcomingSessions} tone="teal" />
        <StatCard icon={BookOpenCheck} label="Completed sessions" value={stats.completedSessions} tone="purple" hint={`${stats.sessionsTaught} taught · ${stats.sessionsLearned} learned`} />
        <StatCard icon={Star} label="Average rating" value={stats.ratingCount ? stats.averageRating.toFixed(1) : "—"} tone="amber" hint={`${stats.ratingCount} review${stats.ratingCount === 1 ? "" : "s"}`} />
        <StatCard icon={CalendarDays} label="Profile completion" value={`${stats.profileCompletion}%`} tone="navy" />
      </div>

      <div className="grid-2 mb-3" style={{ gridTemplateColumns: "1.4fr 1fr" }}>
        <section className="card">
          <div className="card-head"><h2>Learning progress</h2><span className="small muted">Completed sessions, last 6 months</span></div>
          <div className="card-body" style={{ height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={progress} margin={{ left: -20, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#5b3fd6" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#5b3fd6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#eef0f6" vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip />
                <Area type="monotone" dataKey="sessions" stroke="#5b3fd6" strokeWidth={2} fill="url(#g)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="card">
          <div className="card-head"><h2>Upcoming sessions</h2><Link to="/sessions" className="small">All sessions</Link></div>
          {upcoming.length ? (
            upcoming.map((s) => {
              const other = s.mentor._id === user._id ? s.learner : s.mentor;
              return (
                <div key={s._id} className="list-item">
                  <Avatar user={other} size={36} />
                  <div className="grow">
                    <div className="truncate"><strong>{s.skill?.name}</strong> with {other.name}</div>
                    <div className="small muted">{formatDateTime(s.scheduledAt)} · {s.mentor._id === user._id ? "You teach" : "You learn"}</div>
                  </div>
                </div>
              );
            })
          ) : (
            <EmptyState icon={CalendarDays} title="No sessions booked">Book one from a student's profile.</EmptyState>
          )}
        </section>
      </div>

      <div className="grid-2" style={{ gridTemplateColumns: "1.4fr 1fr" }}>
        <section>
          <div className="row-between mb-2"><h2 className="mb-0">Recommended for you</h2><Link to="/discover?tab=matches" className="small">See all matches</Link></div>
          {matches.length ? (
            <div className="grid-cards">
              {matches.slice(0, 4).map((m) => <StudentCard key={m.user._id} student={{ ...m.user, skillsOffered: m.teaches, skillsWanted: m.learns.map((l) => l.name) }} reasons={m.reasons} />)}
            </div>
          ) : (
            <div className="card"><EmptyState icon={GraduationCap} title="No matches yet" action={<Link to="/skills" className="btn btn-primary btn-sm">Add skills</Link>}>Add skills you want to learn and teach to get recommendations.</EmptyState></div>
          )}
        </section>
        <section className="card" style={{ alignSelf: "start" }}>
          <div className="card-head"><h2>Recent activity</h2><Link to="/notifications" className="small">View all</Link></div>
          {notifications.length ? (
            notifications.map((n) => (
              <Link key={n._id} to={n.link || "/notifications"} className={`list-item ${n.isRead ? "" : "unread"}`} style={{ color: "inherit", textDecoration: "none" }}>
                <Avatar user={n.sender} size={32} />
                <div className="grow"><div className="small">{n.message}</div><div className="small muted">{timeAgo(n.createdAt)}</div></div>
              </Link>
            ))
          ) : (
            <p className="card-body muted mb-0">No activity yet.</p>
          )}
        </section>
      </div>
    </>
  );
}
