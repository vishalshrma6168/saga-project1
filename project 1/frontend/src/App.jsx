import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

async function request(path, { token, ...options } = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Something went wrong. Please try again.");
  return data;
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("user")); } catch { return null; }
  });
  const [todos, setTodos] = useState([]);
  const [filter, setFilter] = useState("all");
  const [authMode, setAuthMode] = useState("login");
  const [auth, setAuth] = useState({ name: "", email: "", password: "" });
  const [draft, setDraft] = useState({ title: "", description: "" });
  const [busy, setBusy] = useState(false);
  const [loadingTodos, setLoadingTodos] = useState(false);
  const [notice, setNotice] = useState(null);
  const [activeView, setActiveView] = useState("tasks");
  const [users, setUsers] = useState([]);
  const [editingUser, setEditingUser] = useState(null);
  const [userDraft, setUserDraft] = useState({ name: "", email: "", password: "" });

  const announce = (text, kind = "success") => {
    setNotice({ text, kind });
    window.setTimeout(() => setNotice(null), 3500);
  };

  const loadTodos = useCallback(async (activeToken = token) => {
    if (!activeToken) return;
    setLoadingTodos(true);
    try {
      const data = await request("/todo/get", { token: activeToken });
      setTodos(data.Todos || []);
    } catch (error) {
      if (/token|access denied|expired/i.test(error.message)) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setToken(null);
        setUser(null);
      }
      announce(error.message, "error");
    } finally { setLoadingTodos(false); }
  }, [token]);

  useEffect(() => { if (token) loadTodos(token); }, [token, loadTodos]);

  const filteredTodos = useMemo(() => todos.filter((todo) => {
    if (filter === "active") return !todo.completed;
    if (filter === "completed") return todo.completed;
    return true;
  }), [todos, filter]);
  const remaining = todos.filter((todo) => !todo.completed).length;

  const loadUsers = async () => {
    try {
      const data = await request("/admin/users", { token });
      setUsers(data.users || []);
    } catch (error) { announce(error.message, "error"); }
  };

  const beginEditUser = (account) => {
    setEditingUser(account.id);
    setUserDraft({ name: account.name, email: account.email, password: "" });
  };

  const saveUser = async (event) => {
    event.preventDefault();
    try {
      const updates = { name: userDraft.name, email: userDraft.email };
      if (userDraft.password) updates.password = userDraft.password;
      await request(`/admin/users/${editingUser}`, { token, method: "PATCH", body: JSON.stringify(updates) });
      setEditingUser(null); setUserDraft({ name: "", email: "", password: "" });
      await loadUsers(); announce("User updated successfully.");
    } catch (error) { announce(error.message, "error"); }
  };

  const removeUser = async (account) => {
    if (!window.confirm(`Delete ${account.name} and all of their todos? This cannot be undone.`)) return;
    try {
      await request(`/admin/users/${account.id}`, { token, method: "DELETE" });
      setUsers((items) => items.filter((item) => item.id !== account.id));
      announce("User and their todos deleted.");
    } catch (error) { announce(error.message, "error"); }
  };

  const handleAuth = async (event) => {
    event.preventDefault(); setBusy(true);
    try {
      const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
      const payload = authMode === "login"
        ? { email: auth.email, password: auth.password }
        : auth;
      const data = await request(endpoint, { method: "POST", body: JSON.stringify(payload) });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setToken(data.token); setUser(data.user); setAuth({ name: "", email: "", password: "" });
      announce(authMode === "login" ? "Welcome back!" : "Your account is ready.");
    } catch (error) { announce(error.message, "error"); }
    finally { setBusy(false); }
  };

  const addTodo = async (event) => {
    event.preventDefault();
    if (!draft.title.trim()) return;
    setBusy(true);
    try {
      const data = await request("/todo/create", { token, method: "POST", body: JSON.stringify({ title: draft.title.trim(), description: draft.description.trim() }) });
      setTodos((items) => [data.todo, ...items]); setDraft({ title: "", description: "" });
      announce("Task added to your list.");
    } catch (error) { announce(error.message, "error"); }
    finally { setBusy(false); }
  };

  const toggleTodo = async (todo) => {
    try {
      const data = await request(`/todo/${todo._id}`, { token, method: "POST", body: JSON.stringify({ completed: !todo.completed }) });
      setTodos((items) => items.map((item) => item._id === todo._id ? data.todo : item));
    } catch (error) { announce(error.message, "error"); }
  };

  const deleteTodo = async (id) => {
    try {
      await request(`/todo/${id}`, { token, method: "DELETE" });
      setTodos((items) => items.filter((item) => item._id !== id));
      announce("Task removed.");
    } catch (error) { announce(error.message, "error"); }
  };

  const logout = () => {
    localStorage.removeItem("token"); localStorage.removeItem("user");
    setToken(null); setUser(null); setTodos([]); setNotice(null);
  };

  if (!token) return (
    <main className="auth-page">
      <section className="auth-card">
        <a className="brand" href="#top" aria-label="Daymark home"><span className="brand-mark">d</span> daymark</a>
        <div className="auth-art" aria-hidden="true"><span className="sun">✳</span><span className="art-note note-one">one thing at a time</span><span className="art-note note-two">make space for what matters</span><div className="art-line" /></div>
        <div className="auth-copy"><p className="eyebrow">A calmer kind of productivity</p><h1>Make today<br /><em>count.</em></h1><p className="muted">A little clarity goes a long way. Gather your tasks, find your focus, and move through the day at your own pace.</p></div>
        <form className="auth-form" onSubmit={handleAuth}>
          {authMode === "register" && <label>Your name<input autoComplete="name" value={auth.name} onChange={(e) => setAuth({ ...auth, name: e.target.value })} placeholder="Alex Morgan" required /></label>}
          <label>Email address<input type="email" autoComplete="email" value={auth.email} onChange={(e) => setAuth({ ...auth, email: e.target.value })} placeholder="you@example.com" required /></label>
          <label>Password<input type="password" autoComplete={authMode === "login" ? "current-password" : "new-password"} minLength="6" value={auth.password} onChange={(e) => setAuth({ ...auth, password: e.target.value })} placeholder="At least 6 characters" required /></label>
          <button className="button button-primary auth-submit" disabled={busy}>{busy ? "One moment…" : authMode === "login" ? "Sign in" : "Create your account"}<span>↗</span></button>
        </form>
        <p className="auth-switch">{authMode === "login" ? "New around here?" : "Already have an account?"} <button onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}>{authMode === "login" ? "Create an account" : "Sign in"}</button></p>
        <p className="auth-foot">A fresh start, whenever you need one.</p>
      </section>
      <aside className="auth-side"><div className="side-orbit orbit-a"/><div className="side-orbit orbit-b"/><div className="side-content"><p className="eyebrow">Your day, with intention</p><h2>Progress isn’t<br />always loud.</h2><p>Sometimes it’s just showing up, checking one thing off, and giving yourself credit for it.</p><div className="side-stamp">✳ <span>TAKE IT<br />ONE DAY AT A TIME</span></div></div><span className="side-caption">DESIGNED FOR YOUR EVERYDAY</span></aside>
      {notice && <div className={`toast ${notice.kind}`} role="status">{notice.text}</div>}
    </main>
  );

  return (
    <main className="app-shell" id="top">
      <header className="topbar"><a className="brand" href="#top"><span className="brand-mark">d</span> daymark</a><div className="topbar-right"><span className="today-label">YOUR PERSONAL SPACE</span>{user?.role === "admin" && <button className="text-button admin-nav" onClick={() => { const view = activeView === "users" ? "tasks" : "users"; setActiveView(view); if (view === "users") loadUsers(); }}>{activeView === "users" ? "My tasks" : "Manage users"}</button>}<div className="user-chip"><span className="avatar">{(user?.name || user?.email || "Y").charAt(0).toUpperCase()}</span><span className="user-name">{user?.name || user?.email}{user?.role === "admin" ? " · Admin" : ""}</span></div><button className="text-button" onClick={logout}>Sign out <span>↗</span></button></div></header>
      {user?.role === "admin" && activeView === "users" ? <section className="workspace admin-workspace">
        <div className="admin-heading"><div><p className="eyebrow">ADMINISTRATION</p><h1>Manage <em>users.</em></h1><p className="welcome-sub">Update account details or remove accounts and their task data.</p></div><button className="refresh-button" onClick={loadUsers} aria-label="Refresh users">↻</button></div>
        <section className="users-panel"><div className="users-panel-title"><h2>Registered users</h2><span className="count-badge">{users.length}</span></div>
          {users.length ? <div className="user-list">{users.map((account) => <article className="managed-user" key={account.id}><span className="avatar">{account.name.charAt(0).toUpperCase()}</span>{editingUser === account.id ? <form className="edit-user-form" onSubmit={saveUser}><input aria-label="Name" value={userDraft.name} onChange={(e) => setUserDraft({ ...userDraft, name: e.target.value })} required /><input aria-label="Email" type="email" value={userDraft.email} onChange={(e) => setUserDraft({ ...userDraft, email: e.target.value })} required /><input aria-label="New password (optional)" type="password" minLength="6" placeholder="New password (optional)" value={userDraft.password} onChange={(e) => setUserDraft({ ...userDraft, password: e.target.value })} /><button className="small-action save-action">Save</button><button type="button" className="small-action" onClick={() => setEditingUser(null)}>Cancel</button></form> : <><div className="managed-user-info"><strong>{account.name}</strong><span>{account.email}</span></div><div className="managed-actions"><button className="small-action" onClick={() => beginEditUser(account)}>Edit</button><button className="small-action delete-action" onClick={() => removeUser(account)}>Delete</button></div></>}</article>)}</div> : <div className="admin-empty"><span>✳</span><h3>No regular users yet</h3><p>Accounts created through sign up will appear here.</p></div>}
        </section>
      </section> : <section className="workspace">
        <div className="welcome-row"><div><p className="eyebrow">YOUR DAILY SPACE <span className="sparkle">✳</span></p><h1>A good day starts<br className="mobile-break" /> with <em>one thing.</em></h1><p className="welcome-sub">Keep your focus close. You’ve got this.</p></div><div className="date-card"><span className="date-icon">✳</span><span>SHOW UP FOR TODAY</span></div></div>
        <div className="dashboard-grid">
          <section className="task-panel">
            <div className="section-heading"><div><p className="eyebrow">YOUR LIST</p><h2>Today’s tasks <span className="count-badge">{todos.length}</span></h2></div><button className="refresh-button" onClick={() => loadTodos()} disabled={loadingTodos} aria-label="Refresh tasks">↻</button></div>
            <form className="task-form" onSubmit={addTodo}><label className="sr-only" htmlFor="task-title">Task name</label><input id="task-title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="What would you like to get done?" required /><label className="sr-only" htmlFor="task-description">Details (optional)</label><input id="task-description" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="Add a little detail (optional)" /><button className="button button-primary add-button" disabled={busy || !draft.title.trim()}><span>＋</span> Add task</button></form>
            <div className="filter-row" role="tablist" aria-label="Filter tasks">{[["all", "All tasks"], ["active", "To do"], ["completed", "Completed"]].map(([value, label]) => <button key={value} role="tab" aria-selected={filter === value} className={filter === value ? "filter active" : "filter"} onClick={() => setFilter(value)}>{label}{value === "active" && remaining > 0 && <span>{remaining}</span>}</button>)}</div>
            <div className="task-list" aria-live="polite">{loadingTodos ? <div className="empty-state"><span className="loading-dot">✳</span><p>Gathering your tasks…</p></div> : filteredTodos.length ? filteredTodos.map((todo) => <article className={`task-item ${todo.completed ? "is-complete" : ""}`} key={todo._id}><button className="check-button" onClick={() => toggleTodo(todo)} aria-label={todo.completed ? `Mark ${todo.title} as incomplete` : `Complete ${todo.title}`} aria-pressed={todo.completed}>{todo.completed && "✓"}</button><div className="task-content"><h3>{todo.title}</h3>{todo.description && <p>{todo.description}</p>}</div><button className="delete-button" onClick={() => deleteTodo(todo._id)} aria-label={`Delete ${todo.title}`}>×</button></article>) : <div className="empty-state"><span className="empty-sun">✳</span><h3>{filter === "completed" ? "Nothing checked off yet." : filter === "active" ? "You’re all caught up." : "A little room to begin."}</h3><p>{filter === "all" ? "Add a task above and make your next step feel simple." : "There’s nothing here right now. Enjoy the breathing room."}</p></div>}</div>
            <div className="list-footer"><span><span className="status-dot"/> {remaining === 0 && todos.length ? "Everything is done" : `${remaining} ${remaining === 1 ? "task" : "tasks"} left to focus on`}</span><span>ONE STEP AT A TIME</span></div>
          </section>
          <aside className="focus-card"><div className="focus-top"><span className="focus-flower">✳</span><span className="focus-label">A NOTE FOR TODAY</span></div><div className="focus-message"><span className="quote-mark">“</span><h2>You don’t have to do it all. Just the next thing.</h2><div className="quote-rule"/><p>Give your attention to what’s in front of you. The rest can wait its turn.</p></div><div className="focus-bottom"><span>KEEP GOING, GENTLY</span><span>✳</span></div><div className="focus-decoration">d</div></aside>
        </div>
        <footer className="page-footer"><span>Made for the days that make up a life.</span><span>DAYMARK <i>✳</i> YOUR OWN PACE</span></footer>
      </section>}
      {notice && <div className={`toast ${notice.kind}`} role="status">{notice.text}</div>}
    </main>
  );
}

export default App;
