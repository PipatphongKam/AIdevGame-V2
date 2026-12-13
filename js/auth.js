import { bindForm, showStatus } from "./account-ui.js";
import { connectSupabase } from "./supabase.js";
import { supabaseConfig } from "./public-config.js";

const form = document.querySelector("[data-auth]");
const status = document.querySelector("#auth-status");
const verify = document.querySelector("#verify-link");
const emailSent = "If the address qualifies, you’ll receive an email with the next step.";
const submitError = { error: true, focus: true };

function cleanEmailLink() {
  const url = new URL(location.href);
  const params = new URLSearchParams(url.hash.slice(1));
  if (url.hash || url.search) history.replaceState(null, "", url.pathname);
  return { type: params.get("type"), token: params.get("token_hash") };
}

function authError(error, fallback) {
  if (error.code === "email_not_confirmed") {
    return supabaseConfig.selfServiceEnabled
      ? "Confirm your email before signing in."
      : "Ask the project administrator to verify your beta account before signing in.";
  }
  if (error.status === 429) return "Too many requests. Wait a few minutes before trying again.";
  if (error.code === "weak_password") return "Choose a stronger password and try again.";
  return fallback;
}

function validNewPassword(password) {
  if ([...password].length >= 12 && new TextEncoder().encode(password).length <= 72) return true;
  showStatus(status, "Use at least 12 characters. If your password contains many accented letters or emojis, try a shorter one.", submitError);
  return false;
}

function bindEmailLink(auth, { type, token }) {
  const invalidLink = "This email link is invalid or expired. Request a new link and try again.";
  if (!["signup", "recovery"].includes(type) || !token || !/^[a-zA-Z0-9_-]{1,256}$/.test(token)) {
    showStatus(status, invalidLink, { error: true });
    return;
  }
  verify.hidden = false;

  verify.addEventListener("click", async () => {
    if (verify.disabled) return;
    verify.disabled = true;
    try {
      const { data, error } = await auth.verifyOtp({ type, token_hash: token });
      if (error || !data.session) {
        showStatus(status, authError(error ?? {}, invalidLink), submitError);
        verify.disabled = false;
        return;
      }
      if (type === "signup") {
        location.replace("./account.html");
        return;
      }

      const recoveryUser = data.session.user.id;
      verify.hidden = true;
      form.hidden = false;
      form.elements.password.focus();
      bindForm(form, status, async (fields) => {
        const password = fields.get("password");
        if (!validNewPassword(password)) return;

        const { data: { user }, error: sessionError } = await auth.getUser();
        if (sessionError || user?.id !== recoveryUser) {
          showStatus(status, invalidLink, submitError);
          return;
        }
        const { error: updateError } = await auth.updateUser({ password });
        if (updateError) {
          showStatus(status, authError(updateError, "The password could not be updated. Try again."), submitError);
          return;
        }
        const { error: logoutError } = await auth.signOut({ scope: "global" });
        form.reset();
        form.hidden = true;
        showStatus(status, logoutError
          ? "Password updated. Sign out from Your account before signing in again."
          : "Password updated. You can now sign in with your new password.", { focus: true });
      });
    } catch {
      showStatus(status, "Could not verify this link. Try again.", submitError);
      verify.disabled = false;
    }
  });
}

function initPasswordToggles() {
  for (const toggle of document.querySelectorAll("[data-password-toggle]")) {
    const input = toggle.closest(".auth-input-wrap")?.querySelector("input");
    if (!input) continue;
    toggle.hidden = false;
    const sync = (visible) => {
      input.type = visible ? "text" : "password";
      toggle.setAttribute("aria-pressed", String(visible));
      toggle.setAttribute("aria-label", visible ? "Hide password" : "Show password");
    };
    toggle.addEventListener("click", () => {
      sync(input.type === "password");
      input.focus({ preventScroll: true });
    });
    input.form?.addEventListener("reset", () => sync(false));
  }
}

async function initAuth() {
  initPasswordToggles();
  const link = verify ? cleanEmailLink() : null;
  const isLogin = form.dataset.auth === "login";
  if (!isLogin && !supabaseConfig.selfServiceEnabled) {
    showStatus(status, "The project administrator manages Closed Beta accounts. Use the sign-in page with your assigned account.");
    return;
  }

  const selfServiceLinks = document.querySelector("[data-self-service-links]");
  if (selfServiceLinks && supabaseConfig.selfServiceEnabled) {
    selfServiceLinks.hidden = false;
  }

  const supabase = await connectSupabase();
  if (!supabase) {
    showStatus(status, "Beta account access will open after setup is complete.");
    return;
  }
  const { auth } = supabase;
  if (link) {
    bindEmailLink(auth, link);
    return;
  }

  const callback = new URL("./auth-confirm.html", location.href).href;
  form.hidden = false;
  bindForm(form, status, async (fields) => {
    const email = fields.get("email").trim();
    const password = fields.get("password");

    if (isLogin) {
      const { error } = await auth.signInWithPassword({ email, password });
      if (!error) location.replace("./account.html");
      else showStatus(status, authError(error, "Could not sign in. Check your email address and password."), submitError);
      return;
    }

    if (form.dataset.auth === "register" && !validNewPassword(password)) return;
    const { error } = form.dataset.auth === "register"
      ? await auth.signUp({ email, password, options: { emailRedirectTo: callback } })
      : await auth.resetPasswordForEmail(email, { redirectTo: callback });

    if (error && !["user_already_exists", "email_exists", "user_not_found", "email_address_not_authorized"].includes(error.code)) {
      showStatus(status, authError(error, "The request could not be sent. Try again later."), submitError);
      return;
    }
    form.reset();
    showStatus(status, emailSent, { focus: true });
  });
}

initAuth().catch(() => showStatus(status, "Account service is unavailable. Try again later.", { error: true }));
