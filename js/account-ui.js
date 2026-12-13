export function showStatus(element, message, { error = false, focus = false } = {}) {
  element.hidden = false;
  element.textContent = message;
  element.dataset.error = String(error);
  if (focus) element.focus();
}

export function bindForm(form, status, submit) {
  const button = form.querySelector('button[type="submit"]');

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;

    try {
      await submit(new FormData(form));
    } catch {
      showStatus(status, "Something went wrong. Try again.", { error: true, focus: true });
    } finally {
      button.disabled = false;
    }
  });
}
