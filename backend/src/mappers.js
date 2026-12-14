// Veritabani snake_case, API (OpenAPI) camelCase. Cevaplar bu fonksiyonlardan gecer.
const iso = (v) => (v ? String(v).replace(' ', 'T') + 'Z' : undefined);

function compact(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== null && v !== undefined));
}

const toUser = (r) =>
  compact({ id: r.id, fullName: r.full_name, email: r.email, role: r.role, createdAt: iso(r.created_at) });

const toCategory = (r) => ({ id: r.id, name: r.name });

const toItem = (r) =>
  compact({
    id: r.id,
    type: r.type,
    title: r.title,
    description: r.description,
    categoryId: r.category_id,
    location: r.location,
    handoverPoint: r.handover_point,
    eventDate: r.event_date,
    photoUrl: r.photo_url,
    status: r.status,
    ownerId: r.owner_id,
    createdAt: iso(r.created_at),
  });

const toClaim = (r) =>
  compact({
    id: r.id,
    itemId: r.item_id,
    claimantId: r.claimant_id,
    message: r.message,
    proof: r.proof,
    status: r.status,
    decisionNote: r.decision_note,
    createdAt: iso(r.created_at),
    decidedAt: iso(r.decided_at),
  });

module.exports = { toUser, toCategory, toItem, toClaim };
