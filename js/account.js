import { bindForm, showStatus } from "./account-ui.js";
import { connectSupabase } from "./supabase.js";

const status = document.querySelector("#account-status");
const signIn = document.querySelector("#account-sign-in");
const signOut = document.querySelector("#sign-out");
const profile = document.querySelector("#profile-form");
const profileStatus = document.querySelector("#profile-status");
const accountUnavailable = "Account access is unavailable. Try again later.";

const statusText = {
  unverified: "Confirm your email address before using your beta account.",
  pending: "Your beta access request is waiting for approval.",
  suspended: "This account’s beta access is suspended.",
};

async function initAccount() {
  const supabase = await connectSupabase();
  if (!supabase) {
    showStatus(status, "Beta account access will open after setup is complete.");
    return;
  }
  const { auth } = supabase;
  const session = await auth.getSession();
  if (session.error) throw session.error;
  if (!session.data.session) {
    showStatus(status, "Sign in to view your account.");
    signIn.hidden = false;
    return;
  }
  const { data: { user }, error: userError } = await auth.getUser();
  if (userError || !user) {
    showStatus(status, "Your session could not be verified. Sign in again or try later.", { error: true });
    signIn.hidden = false;
    return;
  }

  auth.onAuthStateChange((event, nextSession) => {
    if (event === "SIGNED_OUT" || (nextSession && nextSession.user.id !== user.id)) {
      location.replace("./login.html");
    }
  });
  signOut.hidden = false;
  signOut.addEventListener("click", async () => {
    signOut.disabled = true;
    try {
      const { error } = await auth.signOut({ scope: "local" });
      if (error) throw error;
      location.replace("./login.html");
    } catch {
      showStatus(status, "Could not sign out. Try again.", { error: true, focus: true });
      signOut.disabled = false;
    }
  });

  const access = await supabase.rpc("current_beta_status");
  if (access.error) throw access.error;
  if (access.data !== "approved") {
    showStatus(status, Object.hasOwn(statusText, access.data) ? statusText[access.data] : accountUnavailable);
    return;
  }

  const query = () => supabase.from("profiles");
  const { data, error } = await query().select("display_name,bio").eq("id", user.id).single();
  if (error) throw error;
  status.hidden = true;
  profile.elements.displayName.value = data.display_name ?? "";
  profile.elements.bio.value = data.bio ?? "";
  profile.hidden = false;

  bindForm(profile, profileStatus, async (fields) => {
    const displayName = fields.get("displayName").trim();
    const bio = fields.get("bio").trim();
    const saved = await query()
      .update({ display_name: displayName || null, bio: bio || null })
      .eq("id", user.id).select("id").maybeSingle();

    if (saved.error || !saved.data) {
      const access = await supabase.rpc("current_beta_status");
      if (!access.error && access.data !== "approved") {
        profile.reset();
        profile.hidden = true;
        showStatus(status, Object.hasOwn(statusText, access.data) ? statusText[access.data] : accountUnavailable,
          { error: true, focus: true });
        return;
      }
      showStatus(profileStatus, "Could not save your profile. Try again.", { error: true, focus: true });
      return;
    }
    showStatus(profileStatus, "Profile saved.", { focus: true });
  });
}

initAccount().catch(() => showStatus(status, accountUnavailable, { error: true }));
