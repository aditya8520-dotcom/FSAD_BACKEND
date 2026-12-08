const app = document.querySelector("#app");

const state = {
  view: "login",
  username: "",
  userId: "",
  currentUser: null,
  notice: null,
  users: [],
  usersLoading: false,
};

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Could not reach the server. Check that the backend is running and try again.");
  }

  const body = await response.text();
  let data = null;
  if (body) {
    try {
      data = JSON.parse(body);
    } catch {
      data = body;
    }
  }

  if (!response.ok) {
    const detail =
      typeof data === "string"
        ? data
        : data?.message || data?.error || `Request failed (${response.status}).`;
    throw new Error(detail);
  }
  return data;
}

function noticeMarkup() {
  if (!state.notice) return "";
  const kind = state.notice.kind === "error" ? "notice-error" : "notice-success";
  return `<div class="notice ${kind}" role="${state.notice.kind === "error" ? "alert" : "status"}">${escapeHtml(state.notice.message)}</div>`;
}

function authLayout(content) {
  app.innerHTML = `
    <section class="auth-layout">
      <div class="auth-panel">
        <div class="eyebrow"><span class="eyebrow-line"></span> A calmer way to care for you</div>
        <h1>Small steps.<br /><span>Stronger you.</span></h1>
        <p class="auth-intro">Sign in to your FitWell account and keep your wellness journey moving.</p>
        <div class="auth-art" aria-hidden="true">
          <div class="art-sun"></div>
          <div class="art-circle art-circle-one"></div>
          <div class="art-circle art-circle-two"></div>
          <div class="art-leaf leaf-one"></div>
          <div class="art-leaf leaf-two"></div>
          <div class="art-label"><span>01</span> make room for better</div>
        </div>
        <div class="panel-caption"><span class="caption-icon">✳</span><span>Care that meets you where you are.</span></div>
      </div>
      <div class="form-panel">
        <div class="form-panel-inner">
          ${noticeMarkup()}
          ${content}
        </div>
      </div>
    </section>
  `;
}

function renderLogin() {
  state.view = "login";
  authLayout(`
    <div class="form-heading">
      <div class="step-tag">WELCOME BACK</div>
      <h2>Good to see you</h2>
      <p>Enter your details to continue to your account.</p>
    </div>
    <form id="login-form" class="form-stack">
      <label class="field">
        <span>Username</span>
        <input name="username" autocomplete="username" placeholder="e.g. alexm" required value="${escapeHtml(state.username)}" />
      </label>
      <label class="field">
        <span>Password</span>
        <input name="password" type="password" autocomplete="current-password" placeholder="Enter your password" required />
      </label>
      <button class="button button-primary" type="submit">Continue <span aria-hidden="true">→</span></button>
    </form>
    <p class="form-switch">New to FitWell? <button class="text-button" type="button" data-action="register">Create an account</button></p>
    <div class="form-footnote"><span class="mini-lock" aria-hidden="true">⌑</span> Multi-step sign-in keeps your account one step safer.</div>
  `);
  document.querySelector("#login-form").addEventListener("submit", handleLogin);
}

function renderRegister() {
  state.view = "register";
  authLayout(`
    <div class="form-heading">
      <div class="step-tag">YOUR JOURNEY STARTS HERE</div>
      <h2>Create your account</h2>
      <p>A few details and you’re ready to take your next step.</p>
    </div>
    <form id="register-form" class="form-stack">
      <label class="field">
        <span>Username</span>
        <input name="username" autocomplete="username" placeholder="Choose a username" required minlength="3" />
      </label>
      <label class="field">
        <span>Email address</span>
        <input name="email" type="email" autocomplete="email" placeholder="you@example.com" required />
      </label>
      <label class="field">
        <span>Password</span>
        <input name="password" type="password" autocomplete="new-password" placeholder="Create a password" required minlength="8" />
        <small>Use at least 8 characters.</small>
      </label>
      <button class="button button-primary" type="submit">Create account <span aria-hidden="true">→</span></button>
    </form>
    <p class="form-switch">Already have an account? <button class="text-button" type="button" data-action="login">Sign in</button></p>
    <div class="form-footnote"><span class="mini-lock" aria-hidden="true">⌑</span> Registration details are sent to the FitWell API.</div>
  `);
  document.querySelector("#register-form").addEventListener("submit", handleRegister);
}

function renderMfa() {
  state.view = "mfa";
  authLayout(`
    <button class="back-button" type="button" data-action="login">← <span>Back to sign in</span></button>
    <div class="form-heading mfa-heading">
      <div class="mfa-icon" aria-hidden="true"><span>✳</span></div>
      <div class="step-tag">ONE MORE STEP</div>
      <h2>Verify it’s you</h2>
      <p>Open your authenticator app and enter the 6-digit verification code.</p>
    </div>
    <form id="mfa-form" class="form-stack">
      <label class="field">
        <span>Verification code</span>
        <input class="otp-input" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="000000" required />
      </label>
      <button class="button button-primary" type="submit">Verify and sign in <span aria-hidden="true">→</span></button>
    </form>
    <div class="demo-note"><strong>Demo backend</strong><br />The current API accepts any 6-digit code. Replace its placeholder verification logic before using this flow in production.</div>
  `);
  document.querySelector("#mfa-form").addEventListener("submit", handleMfa);
}

function dashboardShell(content, active = "overview") {
  const user = state.currentUser ?? {};
  const username = escapeHtml(user.username || "Member");
  const initial = escapeHtml((user.username || "M").slice(0, 1).toUpperCase());
  app.innerHTML = `
    <section class="dashboard">
      <aside class="sidebar">
        <a class="brand sidebar-brand" href="./" aria-label="FitWell home">
          <span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M16 26s-9-5.8-9-12.4a5 5 0 0 1 9-3 5 5 0 0 1 9 3C25 20.2 16 26 16 26Z" /><path d="M7 16h5l2-4 3.5 9 2.2-5H25" /></svg></span>
          <span>fitwell<span class="brand-period">.</span></span>
        </a>
        <div class="sidebar-label">YOUR SPACE</div>
        <nav class="side-nav" aria-label="Main navigation">
          <button class="nav-item ${active === "overview" ? "active" : ""}" type="button" data-action="overview"><span class="nav-icon">⌂</span> Overview</button>
          <button class="nav-item ${active === "users" ? "active" : ""}" type="button" data-action="users"><span class="nav-icon">◎</span> User directory</button>
        </nav>
        <div class="sidebar-bottom">
          <div class="sidebar-tip"><span class="tip-mark">✳</span><p>Every good change begins with showing up.</p><span>KEEP GOING</span></div>
          <button class="nav-item signout-button" type="button" data-action="signout"><span class="nav-icon">↪</span> Sign out</button>
        </div>
      </aside>
      <div class="dashboard-main">
        <header class="dashboard-topbar">
          <div><span class="breadcrumb">MY ACCOUNT</span><span class="breadcrumb-separator">/</span><span>${active === "users" ? "Directory" : "Overview"}</span></div>
          <div class="profile-chip"><span class="avatar">${initial}</span><span>${username}</span><span class="profile-chevron">⌄</span></div>
        </header>
        <div class="dashboard-content">
          ${noticeMarkup()}
          ${content}
        </div>
        <footer class="dashboard-footer"><span>FITWELL ACCOUNT PORTAL</span><span>Small steps count.</span></footer>
      </div>
    </section>
  `;
}

function renderDashboard() {
  state.view = "dashboard";
  const user = state.currentUser ?? {};
  dashboardShell(`
    <div class="welcome-row">
      <div>
        <div class="eyebrow"><span class="eyebrow-line"></span> YOUR ACCOUNT</div>
        <h1>Welcome in, ${escapeHtml(user.username || "Member")}<span class="welcome-period">.</span></h1>
        <p class="welcome-copy">Your FitWell space is ready. Keep taking it one step at a time.</p>
      </div>
      <div class="welcome-symbol" aria-hidden="true">✳</div>
    </div>
    <div class="demo-banner"><span class="demo-banner-icon">i</span><span><strong>Demo mode</strong> — the backend currently returns placeholder sign-in and MFA responses. Do not use this authentication flow to protect real accounts.</span></div>
    <div class="overview-grid">
      <article class="card account-card">
        <div class="card-kicker"><span class="card-kicker-icon">◎</span> ACCOUNT DETAILS</div>
        <h2>Your profile</h2>
        <div class="profile-detail"><span class="detail-label">Username</span><span class="detail-value">${escapeHtml(user.username || "—")}</span></div>
        <div class="profile-detail"><span class="detail-label">User ID</span><span class="detail-value">#${escapeHtml(user.userId || "—")}</span></div>
        <div class="profile-detail"><span class="detail-label">Role</span><span class="role-pill">${escapeHtml(user.role || "member")}</span></div>
      </article>
      <article class="card security-card">
        <div class="security-decoration" aria-hidden="true">✳</div>
        <div class="card-kicker"><span class="card-kicker-icon">⌑</span> ACCOUNT ACCESS</div>
        <h2>A little extra care.</h2>
        <p>Your sign-in flow includes a separate verification step. For real protection, connect this screen to server-side credential and authenticator validation.</p>
        <button class="button button-secondary" type="button" data-action="users">Explore user directory <span aria-hidden="true">→</span></button>
      </article>
    </div>
    <div class="bottom-note"><span class="bottom-note-star">✳</span><span>Make today a little better than yesterday.</span><span class="bottom-note-rule"></span></div>
  `);
}

function renderUsers() {
  state.view = "users";
  const rows = state.users
    .map(
      (user) => `
        <tr>
          <td><span class="table-avatar">${escapeHtml((user.username || "?").slice(0, 1).toUpperCase())}</span><span class="table-name">${escapeHtml(user.username || "—")}</span></td>
          <td>${escapeHtml(user.email || "—")}</td>
          <td><span class="role-pill">${escapeHtml(user.role || "member")}</span></td>
          <td class="table-actions"><button class="delete-button" type="button" data-delete-user="${escapeHtml(user.id)}" aria-label="Delete ${escapeHtml(user.username || "user")}">Remove</button></td>
        </tr>
      `,
    )
    .join("");

  dashboardShell(
    `
      <div class="page-heading-row">
        <div>
          <div class="eyebrow"><span class="eyebrow-line"></span> PEOPLE</div>
          <h1>User directory<span class="welcome-period">.</span></h1>
          <p class="welcome-copy">View and manage the accounts available through your FitWell service.</p>
        </div>
        <button class="button button-secondary refresh-button" type="button" data-action="refresh-users" ${state.usersLoading ? "disabled" : ""}>${state.usersLoading ? "Loading…" : "↻ Refresh"}</button>
      </div>
      <div class="demo-banner"><span class="demo-banner-icon">i</span><span>User records are served by <code>GET /api/users</code>. If the database is not configured, the backend may return an error instead of a directory.</span></div>
      <section class="card directory-card">
        <div class="directory-heading"><div><h2>All users</h2><p>${state.usersLoading ? "Fetching the latest records…" : `${state.users.length} ${state.users.length === 1 ? "account" : "accounts"} returned by the service`}</p></div><span class="directory-count">${state.users.length.toString().padStart(2, "0")}</span></div>
        ${
          state.usersLoading
            ? `<div class="loading-state"><span class="spinner"></span>Loading users…</div>`
            : state.users.length
              ? `<div class="table-wrap"><table><thead><tr><th>NAME</th><th>EMAIL</th><th>ROLE</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`
              : `<div class="empty-state"><div class="empty-icon">◎</div><h3>No user records to show</h3><p>Refresh to check the API, or configure the database before creating user records.</p><button class="text-button" type="button" data-action="refresh-users">Try again →</button></div>`
        }
      </section>
    `,
    "users",
  );
}

function setNotice(kind, message) {
  state.notice = { kind, message };
}

function clearNotice() {
  state.notice = null;
}

function setSubmitting(form, submitting, label) {
  const button = form.querySelector('button[type="submit"]');
  if (!button) return;
  button.disabled = submitting;
  button.innerHTML = submitting ? `${label}…` : button.dataset.originalLabel;
}

async function submitForm(form, label, action) {
  const button = form.querySelector('button[type="submit"]');
  button.dataset.originalLabel = button.innerHTML;
  setSubmitting(form, true, label);
  try {
    await action(new FormData(form));
  } catch (error) {
    setNotice("error", error.message);
    const currentView = state.view;
    if (currentView === "login") renderLogin();
    else if (currentView === "register") renderRegister();
    else if (currentView === "mfa") renderMfa();
    const currentForm = document.querySelector("form");
    if (currentForm) {
      for (const [key, value] of new FormData(form)) {
        const input = currentForm.elements.namedItem(key);
        if (input && key !== "password" && key !== "code") input.value = String(value);
      }
    }
  }
}

async function handleLogin(event) {
  event.preventDefault();
  clearNotice();
  const form = event.currentTarget;
  await submitForm(form, "Checking", async (values) => {
    const username = String(values.get("username") || "").trim();
    const password = String(values.get("password") || "");
    const result = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
    if (result?.status !== "MFA_VERIFY" || result.userId == null) {
      throw new Error("The server did not start the verification step. Please try again.");
    }
    state.username = username;
    state.userId = String(result.userId);
    clearNotice();
    renderMfa();
    document.querySelector('[name="code"]').focus();
  });
}

async function handleRegister(event) {
  event.preventDefault();
  clearNotice();
  const form = event.currentTarget;
  await submitForm(form, "Creating account", async (values) => {
    const username = String(values.get("username") || "").trim();
    await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        username,
        email: String(values.get("email") || "").trim(),
        password: String(values.get("password") || ""),
      }),
    });
    state.username = username;
    setNotice("success", "The registration request was accepted. This backend currently does not save accounts, so registration will not create a persistent login.");
    renderLogin();
  });
}

async function handleMfa(event) {
  event.preventDefault();
  clearNotice();
  const form = event.currentTarget;
  await submitForm(form, "Verifying", async (values) => {
    const result = await request("/api/auth/verify-mfa", {
      method: "POST",
      body: JSON.stringify({
        userId: state.userId,
        code: String(values.get("code") || ""),
      }),
    });
    if (result?.status !== "SUCCESS") {
      throw new Error("The code could not be verified. Check it and try again.");
    }
    state.currentUser = {
      userId: result.userId,
      username: result.username,
      role: result.role,
    };
    clearNotice();
    renderDashboard();
  });
}

async function loadUsers() {
  state.usersLoading = true;
  clearNotice();
  renderUsers();
  try {
    const users = await request("/api/users");
    if (!Array.isArray(users)) {
      throw new Error("The user directory returned an unexpected response.");
    }
    state.users = users;
  } catch (error) {
    state.users = [];
    setNotice("error", error.message);
  } finally {
    state.usersLoading = false;
    renderUsers();
  }
}

async function deleteUser(id) {
  if (!id || !window.confirm("Remove this user account? This cannot be undone.")) return;
  clearNotice();
  try {
    await request(`/api/users/${encodeURIComponent(id)}`, { method: "DELETE" });
    state.users = state.users.filter((user) => String(user.id) !== String(id));
    setNotice("success", "The user was removed.");
    renderUsers();
  } catch (error) {
    setNotice("error", error.message);
    renderUsers();
  }
}

app.addEventListener("click", (event) => {
  const deleteButton = event.target.closest("[data-delete-user]");
  if (deleteButton) {
    deleteUser(deleteButton.dataset.deleteUser);
    return;
  }
  const button = event.target.closest("[data-action]");
  if (!button) return;

  clearNotice();
  switch (button.dataset.action) {
    case "login":
      renderLogin();
      break;
    case "register":
      renderRegister();
      break;
    case "overview":
      renderDashboard();
      break;
    case "users":
    case "refresh-users":
      loadUsers();
      break;
    case "signout":
      state.currentUser = null;
      state.userId = "";
      renderLogin();
      break;
  }
});

renderLogin();
