// M2 (K2) helpers for create-item.html, edit-item.html and my-items.html.
// Uses api(), getToken() and escapeHtml() from shared.js (K1).

const ITEM_LIMITS = { title: 120, description: 1000, photoBytes: 5 * 1024 * 1024 };
const PHOTO_TYPES = ['image/jpeg', 'image/png'];

const TYPE_LABELS = { LOST: 'Lost', FOUND: 'Found' };
const STATUS_LABELS = {
  OPEN: 'Open',
  CLAIM_PENDING: 'Claim pending',
  CLAIMED: 'Claimed',
  RETURNED: 'Returned',
  CLOSED: 'Closed',
};

function requireLogin() {
  if (!getToken()) {
    window.location.href = '/login.html';
    return false;
  }
  return true;
}

// api() keeps only the message, so the page explains the error code in Turkish.
function friendlyError(err, context) {
  switch (err.status) {
    case 400: return 'Some details are invalid. Check the required fields and their lengths.';
    case 401: return 'Your session has expired. Please log in again.';
    case 403: return 'You are not allowed to do this.';
    case 404: return 'Listing not found.';
    case 409:
      if (context === 'delete') return 'This listing has ownership claims, so it cannot be deleted.';
      if (context === 'close') return 'Only Open listings can be closed.';
      return 'Only Open listings can be edited.';
    case 413: return 'The photo must be 5 MB or smaller.';
    case 415: return 'Only JPEG or PNG photos can be uploaded.';
    default: return err.message || 'An unexpected error occurred.';
  }
}

// Same rules as the API (docs/srs/m2-listings.md, section 6a), checked before sending.
function validateItemForm(values, { isFound }) {
  const errors = [];
  const len = (s) => Array.from(s).length;
  if (!values.title) errors.push('Title is required.');
  else if (len(values.title) > ITEM_LIMITS.title) errors.push('Title can be at most 120 characters.');
  if (!values.description) errors.push('Description is required.');
  else if (len(values.description) > ITEM_LIMITS.description) errors.push('Description can be at most 1000 characters.');
  if (!values.location) errors.push('Location is required.');
  if (!Number.isInteger(values.categoryId) || values.categoryId < 1) errors.push('Choose a category.');
  if (isFound && !values.handoverPoint) errors.push('A handover point is required for found items.');
  return errors;
}

function validatePhoto(file) {
  if (!file) return null;
  if (!PHOTO_TYPES.includes(file.type)) return 'Only JPEG or PNG photos can be uploaded.';
  if (file.size > ITEM_LIMITS.photoBytes) return 'The photo must be 5 MB or smaller.';
  return null;
}

async function uploadPhoto(itemId, file) {
  const form = new FormData();
  form.append('file', file);
  return api(`/items/${itemId}/photo`, { method: 'POST', body: form });
}

// Fills a <select> from GET /categories (K3). If that endpoint is not
// available yet, a number box is shown instead so the form still works.
async function fillCategories(select, fallbackInput, selectedId) {
  try {
    const categories = await api('/categories');
    select.innerHTML = '<option value="">Choose a category</option>' + categories
      .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
      .join('');
    if (selectedId && !categories.some((c) => c.id === selectedId)) {
      // The listing's category may have been deactivated; keep it selectable.
      select.insertAdjacentHTML('beforeend', `<option value="${selectedId}">Current category (#${selectedId})</option>`);
    }
    if (selectedId) select.value = String(selectedId);
    return () => Number(select.value);
  } catch {
    select.hidden = true;
    fallbackInput.hidden = false;
    if (selectedId) fallbackInput.value = selectedId;
    return () => Number(fallbackInput.value);
  }
}

// Today's date (YYYY-MM-DD) in the browser's time zone, used as the date
// picker's maximum: a listing cannot have a future date (server returns 400).
function todayForDateInput() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function showMessages(box, messages, kind = 'error') {
  box.className = `msg ${kind}`;
  box.innerHTML = messages.length > 1
    ? `<ul>${messages.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}</ul>`
    : escapeHtml(messages[0] || '');
}
