import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Bell,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  Clock3,
  Command,
  Filter,
  LayoutDashboard,
  LogOut,
  Plus,
  Search,
  Settings2,
  ShieldAlert,
  Sparkles,
  UserRound,
  UserPlus,
  Users,
  X,
} from "lucide-react";

type Severity = "Critical" | "High" | "Medium" | "Low";
type Status = "Open" | "In Progress" | "Resolved";
type View = "overview" | "all" | "mine" | "admin" | "profile";
type Role = "Admin" | "Member";

type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
};

type Bug = {
  id: string;
  title: string;
  description: string;
  severity: Severity;
  status: Status;
  assignee: string;
  component: string;
  createdAt: string;
  reporter: string;
};

type AlertItem = {
  id: string;
  message: string;
  bugId: string;
  time: string;
};

const STORAGE_KEY = "bug-base:v1";
const TEAM_STORAGE_KEY = "bug-base:team:v1";
const SESSION_STORAGE_KEY = "bug-base:session:v1";
const DEMO_PASSWORD = "demo1234";
const INITIAL_TEAM: TeamMember[] = [
  { id: "member-jordan", name: "Jordanne Leen", email: "jordanne@bugbase.demo", role: "Admin", active: true },
  { id: "member-maya", name: "Mavoya Cheng", email: "mavoya@bugbase.demo", role: "Member", active: true },
  { id: "member-alex", name: "Alexerd Morgana", email: "alexerd@bugbase.demo", role: "Member", active: true },
  { id: "member-sam", name: "Samaro Rivera", email: "samaro@bugbase.demo", role: "Member", active: true },
];

const INITIAL_BUGS: Bug[] = [
  {
    id: "BUG-2481",
    title: "Checkout page freezes after applying discount",
    description:
      "The checkout page becomes unresponsive after applying a discount code to an order with multiple items.",
    severity: "Critical",
    status: "Open",
    assignee: "Mavoya Cheng",
    component: "Checkout",
    createdAt: new Date(Date.now() - 34 * 60_000).toISOString(),
    reporter: "Jordanne Leen",
  },
  {
    id: "BUG-2480",
    title: "Profile avatar appears pixelated on retina screens",
    description:
      "Profile photos render at low resolution on high-density displays.",
    severity: "Low",
    status: "In Progress",
    assignee: "Alexerd Morgana",
    component: "User profile",
    createdAt: new Date(Date.now() - 2 * 60 * 60_000).toISOString(),
    reporter: "Samaro Rivera",
  },
  {
    id: "BUG-2479",
    title: "Search results don't update when filters change",
    description:
      "Changing the category filter keeps showing results from the previous selection.",
    severity: "High",
    status: "Open",
    assignee: "Unassigned",
    component: "Search",
    createdAt: new Date(Date.now() - 5 * 60 * 60_000).toISOString(),
    reporter: "Mavoya Cheng",
  },
  {
    id: "BUG-2478",
    title: "Email verification link expires too early",
    description:
      "Users report that verification links expire before they have a chance to open them.",
    severity: "Medium",
    status: "Resolved",
    assignee: "Jordanne Leen",
    component: "Authentication",
    createdAt: new Date(Date.now() - 23 * 60 * 60_000).toISOString(),
    reporter: "Alexerd Morgana",
  },
  {
    id: "BUG-2477",
    title: "Notifications count stays visible after reading",
    description:
      "The unread badge does not clear when all notifications have been opened.",
    severity: "Low",
    status: "In Progress",
    assignee: "Samaro Rivera",
    component: "Notifications",
    createdAt: new Date(Date.now() - 29 * 60 * 60_000).toISOString(),
    reporter: "Jordanne Leen",
  },
  {
    id: "BUG-2476",
    title: "CSV export truncates long customer names",
    description:
      "Names with accented characters are cut off in exported reports.",
    severity: "Medium",
    status: "Open",
    assignee: "Mavoya Cheng",
    component: "Reporting",
    createdAt: new Date(Date.now() - 46 * 60 * 60_000).toISOString(),
    reporter: "Alexerd Morgana",
  },
];

function isSeverity(value: unknown): value is Severity {
  return value === "Critical" || value === "High" || value === "Medium" || value === "Low";
}

function isStatus(value: unknown): value is Status {
  return value === "Open" || value === "In Progress" || value === "Resolved";
}

function isTeamMember(value: unknown): value is TeamMember {
  if (!value || typeof value !== "object") return false;
  const member = value as Record<string, unknown>;
  return (
    typeof member.id === "string" &&
    typeof member.name === "string" &&
    typeof member.email === "string" &&
    (member.role === "Admin" || member.role === "Member") &&
    typeof member.active === "boolean"
  );
}

function isBug(value: unknown): value is Bug {
  if (!value || typeof value !== "object") return false;
  const bug = value as Record<string, unknown>;
  return (
    typeof bug.id === "string" &&
    typeof bug.title === "string" &&
    typeof bug.description === "string" &&
    isSeverity(bug.severity) &&
    isStatus(bug.status) &&
    typeof bug.assignee === "string" &&
    typeof bug.component === "string" &&
    typeof bug.createdAt === "string" &&
    typeof bug.reporter === "string"
  );
}

function loadBugs(): Bug[] {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === null) return INITIAL_BUGS;
  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed) || !parsed.every(isBug)) {
    throw new Error("Saved bug data is invalid. Clear this app's local storage to reset it.");
  }
  return parsed;
}

function loadTeamMembers(): TeamMember[] {
  const saved = localStorage.getItem(TEAM_STORAGE_KEY);
  if (saved === null) return INITIAL_TEAM;
  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed) || !parsed.every(isTeamMember)) {
    throw new Error("Saved team data is invalid. Clear this app's local storage to reset it.");
  }
  return parsed;
}

function formatRelativeTime(date: string): string {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  const initials = name === "Unassigned"
    ? "—"
    : name.split(" ").map((part) => part[0]).join("").slice(0, 2);
  const colors: Record<string, string> = {
    "Jordanne Leen": "avatar-blue",
    "Mavoya Cheng": "avatar-lilac",
    "Alexerd Morgana": "avatar-peach",
    "Samaro Rivera": "avatar-mint",
    Unassigned: "avatar-empty",
  };
  return (
    <span className={`avatar ${colors[name] ?? "avatar-blue"}${small ? " avatar-small" : ""}`}>
      {initials}
    </span>
  );
}

function App() {
  const [bugs, setBugs] = useState<Bug[]>(loadBugs);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(loadTeamMembers);
  const [sessionMemberId, setSessionMemberId] = useState<string | null>(
    () => localStorage.getItem(SESSION_STORAGE_KEY),
  );
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [view, setView] = useState<View>("overview");
  const [statusFilter, setStatusFilter] = useState<"All" | Status>("All");
  const [severityFilter, setSeverityFilter] = useState<"All" | Severity>("All");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);
  const [detailBug, setDetailBug] = useState<Bug | null>(null);
  const [toast, setToast] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 6;
  const currentUser = teamMembers.find((member) => member.id === sessionMemberId && member.active);
  const assignableNames = [
    ...teamMembers.filter((member) => member.active).map((member) => member.name),
    "Unassigned",
  ];

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bugs));
  }, [bugs]);

  useEffect(() => {
    localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(teamMembers));
  }, [teamMembers]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const counts = useMemo(() => ({
    total: bugs.length,
    open: bugs.filter((bug) => bug.status === "Open").length,
    inProgress: bugs.filter((bug) => bug.status === "In Progress").length,
    resolved: bugs.filter((bug) => bug.status === "Resolved").length,
    critical: bugs.filter((bug) => bug.severity === "Critical" && bug.status !== "Resolved").length,
  }), [bugs]);

  const filteredBugs = useMemo(() => {
    const query = search.trim().toLowerCase();
    return bugs.filter((bug) => {
      const matchesView = view !== "mine" || bug.assignee === currentUser?.name;
      const matchesStatus = statusFilter === "All" || bug.status === statusFilter;
      const matchesSeverity = severityFilter === "All" || bug.severity === severityFilter;
      const matchesSearch = !query || [
        bug.id,
        bug.title,
        bug.description,
        bug.assignee,
        bug.component,
        bug.severity,
      ].some((value) => value.toLowerCase().includes(query));
      return matchesView && matchesStatus && matchesSeverity && matchesSearch;
    });
  }, [currentUser?.name, bugs, search, severityFilter, statusFilter, view]);

  const pageCount = Math.max(1, Math.ceil(filteredBugs.length / pageSize));
  const visibleBugs = filteredBugs.slice((page - 1) * pageSize, page * pageSize);

  function addAlert(message: string, bugId: string) {
    const alert = { id: crypto.randomUUID(), message, bugId, time: new Date().toISOString() };
    setAlerts((current) => [alert, ...current].slice(0, 12));
    setToast(message);
  }

  function signIn(email: string, password: string): string | null {
    const member = teamMembers.find((candidate) =>
      candidate.email.toLowerCase() === email.trim().toLowerCase(),
    );
    if (!member || !member.active || password !== DEMO_PASSWORD) {
      return "Check your email and password, or ask an admin to reactivate your account.";
    }
    localStorage.setItem(SESSION_STORAGE_KEY, member.id);
    setSessionMemberId(member.id);
    setView("overview");
    return null;
  }

  function signOut() {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    setSessionMemberId(null);
    setView("overview");
  }

  function createBug(input: Omit<Bug, "id" | "createdAt" | "reporter">) {
    if (!currentUser) return;
    if (input.assignee !== "Unassigned" && !assignableNames.includes(input.assignee)) {
      setToast("Choose an active team member for this assignment.");
      return;
    }
    const nextNumber = bugs.reduce((max, bug) => {
      const number = Number(bug.id.replace("BUG-", ""));
      return Number.isNaN(number) ? max : Math.max(max, number);
    }, 2480) + 1;
    const newBug: Bug = {
      ...input,
      id: `BUG-${nextNumber}`,
      createdAt: new Date().toISOString(),
      reporter: currentUser.name,
    };
    setBugs((current) => [newBug, ...current]);
    setStatusFilter("All");
    setSeverityFilter("All");
    setSearch("");
    setView("all");
    setPage(1);
    setShowCreate(false);
    addAlert(`${newBug.id} was created and assigned to ${newBug.assignee}.`, newBug.id);
  }

  function updateAssignment(id: string, assignee: string) {
    const bug = bugs.find((item) => item.id === id);
    if (!bug || bug.assignee === assignee) return;
    if (assignee !== "Unassigned" && !assignableNames.includes(assignee)) {
      setToast("Choose an active team member for this assignment.");
      return;
    }
    setBugs((current) => current.map((item) => item.id === id ? { ...item, assignee } : item));
    addAlert(`${bug.id} was assigned to ${assignee}.`, bug.id);
  }

  function addTeamMember(name: string, email: string): string | null {
    if (teamMembers.some((member) => member.email.toLowerCase() === email.trim().toLowerCase())) {
      return "That email is already on this team.";
    }
    const member: TeamMember = {
      id: crypto.randomUUID(),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role: "Member",
      active: true,
    };
    setTeamMembers((current) => [...current, member]);
    setToast(`${member.name} was added to the team.`);
    return null;
  }

  function updateTeamMember(memberId: string, changes: Partial<Pick<TeamMember, "role" | "active">>) {
    const member = teamMembers.find((item) => item.id === memberId);
    if (!member || member.id === currentUser?.id) return;
    const removesActiveAdmin = member.role === "Admin" &&
      (changes.role === "Member" || changes.active === false) &&
      member.active &&
      teamMembers.filter((item) => item.active && item.role === "Admin").length === 1;
    if (removesActiveAdmin) {
      setToast("Keep at least one active admin on the team.");
      return;
    }
    setTeamMembers((current) => current.map((item) =>
      item.id === memberId ? { ...item, ...changes } : item,
    ));
    if (changes.active === false) {
      setToast(`${member.name} is inactive and can no longer be assigned new bugs.`);
    } else if (changes.active === true) {
      setToast(`${member.name} is active and can be assigned bugs.`);
    }
  }

  function removeTeamMember(memberId: string) {
    const member = teamMembers.find((item) => item.id === memberId);
    if (!member || member.id === currentUser?.id) return;
    if (
      member.role === "Admin" &&
      member.active &&
      teamMembers.filter((item) => item.active && item.role === "Admin").length === 1
    ) {
      setToast("Keep at least one active admin on the team.");
      return;
    }
    const assigned = bugs.filter((bug) => bug.assignee === member.name);
    setTeamMembers((current) => current.filter((item) => item.id !== memberId));
    if (assigned.length > 0) {
      setBugs((current) => current.map((bug) =>
        bug.assignee === member.name ? { ...bug, assignee: "Unassigned" } : bug,
      ));
    }
    addAlert(
      `${member.name} was removed${assigned.length ? `; ${assigned.length} bug${assigned.length === 1 ? "" : "s"} reassigned to Unassigned` : ""}.`,
      assigned[0]?.id ?? "team",
    );
  }

  function updateStatus(id: string, status: Status) {
    const bug = bugs.find((item) => item.id === id);
    if (!bug || bug.status === status) return;
    setBugs((current) => current.map((item) => item.id === id ? { ...item, status } : item));
    addAlert(`${bug.id} moved to ${status.toLowerCase()}.`, bug.id);
  }

  function selectView(nextView: View) {
    setView(nextView);
    setPage(1);
  }

  if (!currentUser) {
    return <LoginPage onLogin={signIn} />;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Bug Base home" onClick={(event) => event.preventDefault()}>
          <span className="brand-mark"><ShieldAlert size={20} strokeWidth={2.2} /></span>
          <span>bug<span className="brand-light">base</span></span>
        </a>

        <div className="workspace-picker">
          <div className="workspace-icon">A</div>
          <div className="workspace-copy">
            <span className="eyebrow">WORKSPACE</span>
            <strong>Acme, Inc.</strong>
          </div>
          <ChevronDown size={15} className="muted-icon" />
        </div>

        <div className="nav-label">WORKSPACE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          <button className={`nav-item${view === "overview" ? " active" : ""}`} onClick={() => selectView("overview")}>
            <LayoutDashboard size={17} /> Overview
          </button>
          <button className={`nav-item${view === "all" ? " active" : ""}`} onClick={() => selectView("all")}>
            <ClipboardList size={17} /> All bugs
            <span className="nav-count">{counts.total}</span>
          </button>
          <button className={`nav-item${view === "mine" ? " active" : ""}`} onClick={() => selectView("mine")}>
            <UserRound size={17} /> My work
          </button>
          {currentUser.role === "Admin" && (
            <button className={`nav-item${view === "admin" ? " active" : ""}`} onClick={() => selectView("admin")}>
              <Users size={17} /> Admin console
            </button>
          )}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <div className="tip-icon"><Sparkles size={16} /></div>
            <strong>Stay on top of it</strong>
            <p>Assign a teammate to keep every issue moving.</p>
            <button onClick={() => setShowCreate(true)}>Create a bug <ArrowUp size={13} /></button>
          </div>
          <button className="nav-item support-link" onClick={() => setToast("Bug Base demo workspace")}>
            <CircleHelp size={17} /> Help &amp; support
          </button>
          <button className="profile" onClick={() => selectView("profile")} aria-label="View your profile">
            <Avatar name={currentUser.name} />
            <span className="profile-copy"><strong>{currentUser.name}</strong><span>{currentUser.role}</span></span>
            <Settings2 size={17} className="muted-icon" />
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><ChevronRight size={14} /><strong>{view === "admin" ? "Admin console" : view === "profile" ? "Profile" : view === "mine" ? "My work" : view === "all" ? "All bugs" : "Overview"}</strong></div>
          <div className="topbar-actions">
            {view !== "admin" && view !== "profile" && (
              <label className="global-search">
                <Search size={16} />
                <input aria-label="Search bugs" placeholder="Search anything..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
                <kbd><Command size={11} /> K</kbd>
              </label>
            )}
            <div className="alert-anchor">
              <button className={`icon-button${showAlerts ? " selected" : ""}`} aria-label="Notifications" onClick={() => setShowAlerts((open) => !open)}>
                <Bell size={18} />
                {alerts.length > 0 && <span className="notification-dot" />}
              </button>
              {showAlerts && (
                <div className="alerts-popover">
                  <div className="popover-heading"><strong>Activity alerts</strong><span>In-app only</span></div>
                  {alerts.length === 0 ? (
                    <div className="empty-alerts"><Bell size={20} /><span>You’re all caught up.</span></div>
                  ) : alerts.map((alert) => (
                    <div className="alert-row" key={alert.id}>
                      <span className="alert-mark"><Check size={14} /></span>
                      <div><p>{alert.message}</p><small>{formatRelativeTime(alert.time)}</small></div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button className="profile-avatar-button" aria-label="View your profile" title="View your profile" onClick={() => selectView("profile")}>
              <Avatar name={currentUser.name} small />
            </button>
            <button className="icon-button sign-out-button" aria-label="Sign out" title="Sign out" onClick={signOut}>
              <LogOut size={17} />
            </button>
          </div>
        </header>

        <div className="content">
          {view === "admin" ? (
            <AdminConsole
              members={teamMembers}
              bugs={bugs}
              currentUserId={currentUser.id}
              onAddMember={addTeamMember}
              onUpdateMember={updateTeamMember}
              onRemoveMember={removeTeamMember}
            />
          ) : view === "profile" ? (
            <ProfilePage
              user={currentUser}
              bugs={bugs}
              onViewWork={() => selectView("mine")}
            />
          ) : (
          <>
          <section className="page-heading">
            <div>
              <div className="overline"><span className="live-dot" /> PROJECT OVERVIEW</div>
              <h1>{view === "mine" ? "My work" : view === "all" ? "All bugs" : `Good morning, ${currentUser.name.split(" ")[0]}`}<span className="wave"> {view === "overview" ? "✦" : ""}</span></h1>
              <p>{view === "overview" ? "Here’s what’s happening with your project today." : view === "mine" ? "Bugs currently assigned to you." : "Track, assign, and resolve issues across your project."}</p>
            </div>
            <button className="primary-button" onClick={() => setShowCreate(true)}><Plus size={17} /> New bug</button>
          </section>

          <section className="stats-grid" aria-label="Bug summary">
            <StatCard label="Total bugs" value={counts.total} icon={<ClipboardList size={18} />} tone="blue" trend="Across all time" />
            <StatCard label="Open" value={counts.open} icon={<AlertCircle size={18} />} tone="orange" trend="Needs attention" />
            <StatCard label="In progress" value={counts.inProgress} icon={<Clock3 size={18} />} tone="purple" trend="Being worked on" />
            <StatCard label="Resolved" value={counts.resolved} icon={<Check size={18} />} tone="green" trend="Successfully fixed" />
          </section>

          <section className="focus-banner">
            <div className="focus-icon"><ShieldAlert size={18} /></div>
            <div className="focus-copy"><strong>{counts.critical} critical {counts.critical === 1 ? "issue" : "issues"} need attention</strong><span>Review high-priority bugs and make sure they have an owner.</span></div>
            <button onClick={() => { setStatusFilter("All"); setSeverityFilter("Critical"); setView("all"); setSearch(""); setPage(1); }}>Review critical issues <ArrowUp size={14} /></button>
          </section>

          <section className="bugs-panel">
            <div className="panel-heading">
              <div>
                <h2>{view === "mine" ? "Assigned to me" : view === "all" ? "Bug backlog" : "Recent bugs"}</h2>
                <p>Stay up to date with the latest reported issues</p>
              </div>
              <label className="filter-button">
                <Filter size={15} />
                <select aria-label="Filter by status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value as "All" | Status); setPage(1); }}>
                  <option value="All">All statuses</option><option>Open</option><option>In Progress</option><option>Resolved</option>
                </select>
                <ChevronDown size={14} />
              </label>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th><span className="th-label">BUG <ArrowDown size={11} /></span></th>
                    <th>SEVERITY</th>
                    <th>STATUS</th>
                    <th>ASSIGNEE</th>
                    <th>REPORTED</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {visibleBugs.map((bug) => (
                    <tr key={bug.id}>
                      <td className="bug-cell">
                        <div className="bug-title">{bug.title}</div>
                        <div className="bug-meta"><span className="bug-id">{bug.id}</span><span className="meta-separator">·</span><span>{bug.component}</span></div>
                      </td>
                      <td><SeverityBadge severity={bug.severity} /></td>
                      <td>
                        <label className={`status-select status-${bug.status.toLowerCase().replace(" ", "-")}`}>
                          <span className="status-dot" />
                          <select aria-label={`Status for ${bug.id}`} value={bug.status} onChange={(event) => updateStatus(bug.id, event.target.value as Status)}>
                            <option>Open</option><option>In Progress</option><option>Resolved</option>
                          </select>
                          <ChevronDown size={12} />
                        </label>
                      </td>
                      <td>
                        <label className="assignee-select">
                          <Avatar name={bug.assignee} small />
                          <select aria-label={`Assignee for ${bug.id}`} value={bug.assignee} onChange={(event) => updateAssignment(bug.id, event.target.value)}>
                            {!assignableNames.includes(bug.assignee) && <option value={bug.assignee}>{bug.assignee} (inactive)</option>}
                            {assignableNames.map((person) => <option key={person}>{person}</option>)}
                          </select>
                          <ChevronDown size={12} className="assignee-chevron" />
                        </label>
                      </td>
                      <td className="reported-cell">{formatRelativeTime(bug.createdAt)}</td>
                      <td><button className="row-more" aria-label={`View ${bug.id}`} onClick={() => setDetailBug(bug)}><ChevronRight size={16} /></button></td>
                    </tr>
                  ))}
                  {visibleBugs.length === 0 && (
                    <tr><td className="empty-state" colSpan={6}><Search size={22} /><strong>No bugs found</strong><span>Try changing your search or filters.</span></td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <span>Showing <strong>{filteredBugs.length === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredBugs.length)}</strong> of <strong>{filteredBugs.length}</strong> bugs</span>
              <div className="pagination">
                <button aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}><ChevronLeft size={16} /></button>
                <span>Page {page} of {pageCount}</span>
                <button aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)}><ChevronRight size={16} /></button>
              </div>
            </div>
          </section>

          <footer className="page-footnote">
            <span><span className="privacy-dot" /> Your workspace data is saved in this browser.</span>
            <span>Bug Base <span className="footer-divider">·</span> v1.0</span>
          </footer>
          </>
          )}
        </div>
      </main>

      {showCreate && <CreateBugModal assignees={assignableNames} onClose={() => setShowCreate(false)} onCreate={createBug} />}
      {detailBug && <BugDetailsModal bug={detailBug} onClose={() => setDetailBug(null)} />}
      {toast && (
        <div className="toast" role="status">
          <span className="toast-check"><Check size={15} /></span>
          <span>{toast}</span>
          <button aria-label="Dismiss" onClick={() => setToast("")}><X size={15} /></button>
        </div>
      )}
    </div>
  );
}

function ProfilePage({
  user,
  bugs,
  onViewWork,
}: {
  user: TeamMember;
  bugs: Bug[];
  onViewWork: () => void;
}) {
  const assignedBugs = bugs.filter((bug) => bug.assignee === user.name);
  const openCount = assignedBugs.filter((bug) => bug.status === "Open").length;
  const inProgressCount = assignedBugs.filter((bug) => bug.status === "In Progress").length;
  const resolvedCount = assignedBugs.filter((bug) => bug.status === "Resolved").length;

  return (
    <>
      <section className="page-heading">
        <div>
          <div className="overline"><span className="live-dot" /> ACCOUNT PROFILE</div>
          <h1>Your profile</h1>
          <p>Your account details and the work assigned to you.</p>
        </div>
        <button className="secondary-button" onClick={onViewWork}>View my work</button>
      </section>

      <section className="profile-card" aria-label="Account details">
        <Avatar name={user.name} />
        <div className="profile-card-copy">
          <h2>{user.name}</h2>
          <span>{user.role} · Acme, Inc.</span>
        </div>
        <div className="profile-account-details">
          <span>EMAIL ADDRESS</span>
          <strong>{user.email}</strong>
        </div>
      </section>

      <section className="profile-work" aria-label="Assigned work">
        <div className="profile-work-heading">
          <div>
            <h2>Work overview</h2>
            <p>Bugs currently assigned to you</p>
          </div>
          <span>{assignedBugs.length} {assignedBugs.length === 1 ? "issue" : "issues"}</span>
        </div>
        <div className="profile-work-stats">
          <article><span>Open</span><strong>{openCount}</strong></article>
          <article><span>In progress</span><strong>{inProgressCount}</strong></article>
          <article><span>Resolved</span><strong>{resolvedCount}</strong></article>
        </div>
        {assignedBugs.length > 0 ? (
          <ul className="profile-bug-list">
            {assignedBugs.map((bug) => (
              <li key={bug.id}>
                <div>
                  <strong>{bug.title}</strong>
                  <span>{bug.id} <span className="meta-separator">·</span> {bug.component}</span>
                </div>
                <span className={`details-status status-${bug.status.toLowerCase().replace(" ", "-")}`}>
                  <span className="status-dot" />{bug.status}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="profile-empty-state">No bugs are assigned to you right now.</div>
        )}
      </section>
    </>
  );
}

function BugDetailsModal({ bug, onClose }: { bug: Bug; onClose: () => void }) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal details-modal" role="dialog" aria-modal="true" aria-labelledby="details-title">
        <div className="modal-header">
          <div>
            <div className="modal-kicker">{bug.id} · {bug.component}</div>
            <h2 id="details-title">{bug.title}</h2>
            <p>Reported by {bug.reporter} · {formatRelativeTime(bug.createdAt)}</p>
          </div>
          <button className="icon-button modal-close" aria-label="Close dialog" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="details-description">{bug.description}</div>
        <div className="details-fields">
          <div><span>Severity</span><SeverityBadge severity={bug.severity} /></div>
          <div><span>Status</span><strong className={`details-status status-${bug.status.toLowerCase().replace(" ", "-")}`}><span className="status-dot" />{bug.status}</strong></div>
          <div><span>Assignee</span><strong className="details-assignee"><Avatar name={bug.assignee} small />{bug.assignee}</strong></div>
        </div>
        <div className="modal-footer details-footer">
          <span><Bell size={14} /> Assignment and status changes create in-app alerts</span>
          <button className="secondary-button" onClick={onClose}>Close</button>
        </div>
      </section>
    </div>
  );
}

function LoginPage({ onLogin }: { onLogin: (email: string, password: string) => string | null }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = onLogin(email, password);
    setError(message ?? "");
  }

  function fillDemoAccount(accountEmail: string) {
    setEmail(accountEmail);
    setPassword(DEMO_PASSWORD);
    setError("");
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <a className="login-brand" href="#" onClick={(event) => event.preventDefault()}>
          <span className="brand-mark"><ShieldAlert size={20} /></span>
          <span>bug<span className="brand-light">base</span></span>
        </a>
        <div className="login-heading">
          <span className="login-kicker">WELCOME BACK</span>
          <h1>Sign in to your workspace</h1>
          <p>Pick up where your team left off.</p>
        </div>
        <form className="login-form" onSubmit={submit}>
          <label className="form-field"><span>Email address</span><input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" /></label>
          <label className="form-field"><span>Password</span><input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" /></label>
          {error && <div className="form-error" role="alert"><AlertCircle size={14} />{error}</div>}
          <button className="primary-button login-submit" type="submit">Sign in <ChevronRight size={16} /></button>
        </form>
        <div className="demo-access">
          <div className="demo-heading"><span>DEMO ACCOUNTS</span><span>Frontend preview</span></div>
          <div className="demo-account">
            <div><strong>Workspace admin</strong><span>jordanne@bugbase.demo</span></div>
            <button type="button" onClick={() => fillDemoAccount("jordanne@bugbase.demo")}>Use account</button>
          </div>
          <div className="demo-account">
            <div><strong>Team member</strong><span>mavoya@bugbase.demo</span></div>
            <button type="button" onClick={() => fillDemoAccount("mavoya@bugbase.demo")}>Use account</button>
          </div>
          <p>Both demo accounts use password <code>{DEMO_PASSWORD}</code>.</p>
        </div>
        <div className="login-disclaimer"><ShieldAlert size={14} /> Demo sign-in only. Authentication is not connected to a server and does not secure production data.</div>
      </section>
      <div className="login-footer">Bug Base <span>·</span> Track it. Fix it. Ship it.</div>
    </main>
  );
}

function AdminConsole({
  members,
  bugs,
  currentUserId,
  onAddMember,
  onUpdateMember,
  onRemoveMember,
}: {
  members: TeamMember[];
  bugs: Bug[];
  currentUserId: string;
  onAddMember: (name: string, email: string) => string | null;
  onUpdateMember: (memberId: string, changes: Partial<Pick<TeamMember, "role" | "active">>) => void;
  onRemoveMember: (memberId: string) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const activeCount = members.filter((member) => member.active).length;
  const adminCount = members.filter((member) => member.active && member.role === "Admin").length;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError("Enter a name with at least 2 characters.");
      return;
    }
    const result = onAddMember(name, email);
    if (result) {
      setError(result);
      return;
    }
    setName("");
    setEmail("");
    setError("");
  }

  return (
    <>
      <section className="page-heading admin-page-heading">
        <div>
          <div className="overline"><span className="live-dot" /> TEAM SETTINGS</div>
          <h1>Admin console</h1>
          <p>Manage workspace access and who can be assigned bugs.</p>
        </div>
        <div className="admin-access-tag"><ShieldAlert size={15} /> Admin access</div>
      </section>

      <div className="admin-notice"><ShieldAlert size={17} /><span><strong>Frontend demo:</strong> sign-in and team data are stored in this browser only. Role controls here are for preview and are not server-enforced.</span></div>

      <section className="admin-summary">
        <article className="admin-stat"><span className="admin-stat-icon"><Users size={17} /></span><div><span>TEAM MEMBERS</span><strong>{members.length}</strong></div></article>
        <article className="admin-stat"><span className="admin-stat-icon admin-green"><UserRound size={17} /></span><div><span>ACTIVE</span><strong>{activeCount}</strong></div></article>
        <article className="admin-stat"><span className="admin-stat-icon admin-purple"><ShieldAlert size={17} /></span><div><span>ADMINS</span><strong>{adminCount}</strong></div></article>
      </section>

      <section className="admin-card invite-card">
        <div className="admin-card-heading">
          <div><h2>Add a team member</h2><p>Add an assignee to the workspace roster.</p></div>
          <span className="invite-icon"><UserPlus size={18} /></span>
        </div>
        <form className="invite-form" onSubmit={submit}>
          <label className="form-field"><span>Full name</span><input required value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Taylor Kim" maxLength={70} /></label>
          <label className="form-field"><span>Work email</span><input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="taylor@company.com" maxLength={120} /></label>
          <button className="primary-button invite-submit" type="submit"><Plus size={16} /> Add member</button>
        </form>
        {error && <div className="form-error admin-form-error" role="alert"><AlertCircle size={14} />{error}</div>}
      </section>

      <section className="admin-card roster-card">
        <div className="admin-card-heading">
          <div><h2>Team roster</h2><p>Set roles and availability for bug assignments.</p></div>
          <span className="roster-count">{members.length} {members.length === 1 ? "person" : "people"}</span>
        </div>
        <div className="roster-table-wrap">
          <table className="roster-table">
            <thead><tr><th>MEMBER</th><th>ROLE</th><th>ASSIGNED BUGS</th><th>ACCESS</th><th /></tr></thead>
            <tbody>
              {members.map((member) => {
                const assignedCount = bugs.filter((bug) => bug.assignee === member.name).length;
                const isCurrentUser = member.id === currentUserId;
                return (
                  <tr key={member.id}>
                    <td><div className="roster-identity"><Avatar name={member.name} /><span><strong>{member.name}{isCurrentUser ? " (you)" : ""}</strong><small>{member.email}</small></span></div></td>
                    <td>
                      <select className="role-select" aria-label={`Role for ${member.name}`} value={member.role} disabled={isCurrentUser} onChange={(event) => onUpdateMember(member.id, { role: event.target.value as Role })}>
                        <option>Member</option><option>Admin</option>
                      </select>
                    </td>
                    <td><span className="assigned-count">{assignedCount}</span></td>
                    <td>
                      <button className={`access-toggle${member.active ? " access-on" : ""}`} type="button" disabled={isCurrentUser} aria-label={`${member.active ? "Deactivate" : "Activate"} ${member.name}`} onClick={() => onUpdateMember(member.id, { active: !member.active })}>
                        <span className="toggle-track"><span /></span>{member.active ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td><button className="remove-member" type="button" aria-label={`Remove ${member.name}`} disabled={isCurrentUser} onClick={() => {
                      if (window.confirm(`Remove ${member.name} from this workspace? Any assigned bugs will become unassigned.`)) {
                        onRemoveMember(member.id);
                      }
                    }}>Remove</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="roster-footnote"><Bell size={13} /> Removing an assignee moves their bugs to Unassigned and creates an in-app alert.</p>
      </section>
    </>
  );
}

function StatCard({ label, value, icon, tone, trend }: {
  label: string;
  value: number;
  icon: ReactNode;
  tone: string;
  trend: string;
}) {
  return (
    <article className="stat-card">
      <div className={`stat-icon tone-${tone}`}>{icon}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value.toString().padStart(2, "0")}</div>
      <div className="stat-trend"><span className={`trend-dot tone-${tone}`} />{trend}</div>
    </article>
  );
}

function SeverityBadge({ severity }: { severity: Severity }) {
  const icons = {
    Critical: <AlertCircle size={13} />,
    High: <ArrowUp size={13} />,
    Medium: <ArrowUp size={13} />,
    Low: <ArrowDown size={13} />,
  };
  return <span className={`severity-badge severity-${severity.toLowerCase()}`}>{icons[severity]}{severity}</span>;
}

function CreateBugModal({ assignees, onClose, onCreate }: {
  assignees: string[];
  onClose: () => void;
  onCreate: (input: Omit<Bug, "id" | "createdAt" | "reporter">) => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState<Severity>("Medium");
  const [assignee, setAssignee] = useState("Unassigned");
  const [component, setComponent] = useState("");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (title.trim().length < 4) {
      setError("Enter a clear title with at least 4 characters.");
      return;
    }
    if (description.trim().length < 8) {
      setError("Add a short description so the team can reproduce the issue.");
      return;
    }
    if (!component.trim()) {
      setError("Enter the affected component.");
      return;
    }
    onCreate({
      title: title.trim(),
      description: description.trim(),
      severity,
      status: "Open",
      assignee,
      component: component.trim(),
    });
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-header">
          <div><div className="modal-kicker">ISSUE TRACKING</div><h2 id="modal-title">Create a bug</h2><p>Capture the details so your team can jump right in.</p></div>
          <button className="icon-button modal-close" aria-label="Close dialog" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={submit}>
          <label className="form-field"><span>Bug title <b>*</b></span><input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What went wrong?" maxLength={100} /></label>
          <label className="form-field"><span>Description <b>*</b></span><textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Steps to reproduce, expected result, and what happened instead..." rows={4} maxLength={800} /></label>
          <div className="form-two-col">
            <label className="form-field"><span>Severity</span><select value={severity} onChange={(event) => setSeverity(event.target.value as Severity)}><option>Critical</option><option>High</option><option>Medium</option><option>Low</option></select></label>
            <label className="form-field"><span>Assign to</span><select value={assignee} onChange={(event) => setAssignee(event.target.value)}>{assignees.map((person) => <option key={person}>{person}</option>)}</select></label>
          </div>
          <label className="form-field"><span>Affected component <b>*</b></span><input value={component} onChange={(event) => setComponent(event.target.value)} placeholder="e.g. Checkout, Search, User profile" maxLength={40} /></label>
          {error && <div className="form-error"><AlertCircle size={14} />{error}</div>}
          <div className="modal-footer"><span><Bell size={14} /> Assignee gets an in-app alert</span><div><button className="secondary-button" type="button" onClick={onClose}>Cancel</button><button className="primary-button" type="submit"><Plus size={16} /> Create bug</button></div></div>
        </form>
      </section>
    </div>
  );
}

export default App;
