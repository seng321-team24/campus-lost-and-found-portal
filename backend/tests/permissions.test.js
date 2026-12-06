const { can, requirePermission, RULES } = require('../src/permissions');

function run(middleware, user) {
  const req = { user };
  const next = jest.fn();
  middleware(req, {}, next);
  return next.mock.calls[0][0];
}

test('every rule lists only known roles', () => {
  const roles = ['STUDENT', 'STAFF', 'MODERATOR'];
  Object.values(RULES).forEach((list) => list.forEach((r) => expect(roles).toContain(r)));
});

test('can() allows and denies by role', () => {
  expect(can('STAFF', 'decideClaim')).toBe(true);
  expect(can('STUDENT', 'decideClaim')).toBe(false);
  expect(can('STAFF', 'viewAuditLog')).toBe(false);
  expect(can('MODERATOR', 'viewAuditLog')).toBe(true);
  expect(can('MODERATOR', 'unknownAction')).toBe(false);
});

test('requirePermission returns 401 without a user', () => {
  expect(run(requirePermission('decideClaim'), undefined).status).toBe(401);
});

test('requirePermission returns 403 for a student', () => {
  expect(run(requirePermission('decideClaim'), { id: 1, role: 'STUDENT' }).status).toBe(403);
});


test('requirePermission calls next() without an error for staff', () => {
  expect(run(requirePermission('decideClaim'), { id: 2, role: 'STAFF' })).toBeUndefined();
});
