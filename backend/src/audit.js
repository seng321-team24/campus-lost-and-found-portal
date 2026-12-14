// Tum moduller bu tek fonksiyonu kullanir (NFR-M5-02: her onemli islem = tam 1 kayit).
function writeAudit(db, { actorId, action, targetType, targetId, before = null, after = null }) {
  return db
    .prepare(
      `INSERT INTO audit_logs (actor_id, action, target_type, target_id, before_value, after_value)
       VALUES (?,?,?,?,?,?)`
    )
    .run(
      actorId,
      action,
      targetType,
      targetId,
      before === null ? null : JSON.stringify(before),
      after === null ? null : JSON.stringify(after)
    );
}

module.exports = { writeAudit };
