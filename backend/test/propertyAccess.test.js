const test = require('node:test');
const assert = require('node:assert/strict');
const { canManageProperty, getManagedPropertyFilter } = require('../utils/propertyAccess');

const property = { owner: 'owner-1', agent: 'agent-1' };

test('owners can manage only properties they own', () => {
  assert.equal(canManageProperty({ id: 'owner-1', role: 'owner' }, property), true);
  assert.equal(canManageProperty({ id: 'owner-2', role: 'owner' }, property), false);
  assert.deepEqual(getManagedPropertyFilter({ id: 'owner-1', role: 'owner' }), { owner: 'owner-1' });
});

test('agents can manage only properties assigned to them', () => {
  assert.equal(canManageProperty({ id: 'agent-1', role: 'agent' }, property), true);
  assert.equal(canManageProperty({ id: 'owner-1', role: 'agent' }, property), false);
  assert.deepEqual(getManagedPropertyFilter({ id: 'agent-1', role: 'agent' }), { agent: 'agent-1' });
});

test('admins can manage all properties while tenants cannot manage listings', () => {
  assert.equal(canManageProperty({ id: 'admin-1', role: 'admin' }, property), true);
  assert.equal(canManageProperty({ id: 'tenant-1', role: 'tenant' }, property), false);
  assert.deepEqual(getManagedPropertyFilter({ id: 'admin-1', role: 'admin' }), {});
  assert.equal(getManagedPropertyFilter({ id: 'tenant-1', role: 'tenant' }), null);
});
