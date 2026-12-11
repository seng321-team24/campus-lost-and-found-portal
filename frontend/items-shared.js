// M2 (K2) helpers for create-item.html, edit-item.html and my-items.html.
// Uses api(), getToken() and escapeHtml() from shared.js (K1).

const ITEM_LIMITS = { title: 120, description: 1000, photoBytes: 5 * 1024 * 1024 };
const PHOTO_TYPES = ['image/jpeg', 'image/png'];

const TYPE_LABELS = { LOST: 'Kayıp', FOUND: 'Bulundu' };
const STATUS_LABELS = {
  OPEN: 'Açık',
  CLAIM_PENDING: 'Talep bekliyor',
  CLAIMED: 'Talep onaylandı',
  RETURNED: 'Teslim edildi',
  CLOSED: 'Kapatıldı',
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
    case 400: return 'Bilgiler geçersiz. Zorunlu alanları ve uzunlukları kontrol edin.';
    case 401: return 'Oturumunuz sona erdi. Lütfen tekrar giriş yapın.';
    case 403: return 'Bu işlem için yetkiniz yok.';
    case 404: return 'İlan bulunamadı.';
    case 409:
      return context === 'delete'
        ? 'Bu ilan için sahiplik talebi olduğu için silinemiyor.'
        : 'Sadece "Açık" durumundaki ilanlar kapatılabilir.';
    case 413: return 'Fotoğraf 5 MB\'tan büyük olamaz.';
    case 415: return 'Sadece JPEG veya PNG fotoğraf yüklenebilir.';
    default: return err.message || 'Beklenmeyen bir hata oluştu.';
  }
}

// Same rules as the API (docs/srs/m2-listings.md, section 6a), checked before sending.
function validateItemForm(values, { isFound }) {
  const errors = [];
  const len = (s) => Array.from(s).length;
  if (!values.title) errors.push('Başlık zorunludur.');
  else if (len(values.title) > ITEM_LIMITS.title) errors.push('Başlık en fazla 120 karakter olabilir.');
  if (!values.description) errors.push('Açıklama zorunludur.');
  else if (len(values.description) > ITEM_LIMITS.description) errors.push('Açıklama en fazla 1000 karakter olabilir.');
  if (!values.location) errors.push('Konum zorunludur.');
  if (!Number.isInteger(values.categoryId) || values.categoryId < 1) errors.push('Kategori seçin.');
  if (isFound && !values.handoverPoint) errors.push('Bulunan eşyalar için teslim noktası zorunludur.');
  return errors;
}

function validatePhoto(file) {
  if (!file) return null;
  if (!PHOTO_TYPES.includes(file.type)) return 'Sadece JPEG veya PNG fotoğraf yüklenebilir.';
  if (file.size > ITEM_LIMITS.photoBytes) return 'Fotoğraf 5 MB\'tan büyük olamaz.';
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
    select.innerHTML = '<option value="">Kategori seçin</option>' + categories
      .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
      .join('');
    if (selectedId && !categories.some((c) => c.id === selectedId)) {
      // The listing's category may have been deactivated; keep it selectable.
      select.insertAdjacentHTML('beforeend', `<option value="${selectedId}">Mevcut kategori (#${selectedId})</option>`);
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

function showMessages(box, messages, kind = 'error') {
  box.className = `msg ${kind}`;
  box.innerHTML = messages.length > 1
    ? `<ul>${messages.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}</ul>`
    : escapeHtml(messages[0] || '');
}
