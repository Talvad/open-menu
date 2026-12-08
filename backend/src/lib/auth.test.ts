import { requiredScope } from './auth';
import { SCOPES } from './constants';

describe('requiredScope', () => {
  it('requires the admin scope for admin routes, regardless of method', () => {
    expect(requiredScope('GET /admin/shops')).toBe(SCOPES.admin);
    expect(requiredScope('POST /admin/shops/{shopId}/status')).toBe(SCOPES.admin);
  });

  it('requires the read scope for GET routes', () => {
    expect(requiredScope('GET /me')).toBe(SCOPES.shopRead);
    expect(requiredScope('GET /shops/{shopId}/menu')).toBe(SCOPES.shopRead);
  });

  it('requires the write scope for mutations', () => {
    expect(requiredScope('POST /shops')).toBe(SCOPES.shopWrite);
    expect(requiredScope('PUT /shops/{shopId}')).toBe(SCOPES.shopWrite);
    expect(requiredScope('DELETE /shops/{shopId}/items/{itemId}')).toBe(
      SCOPES.shopWrite,
    );
  });
});
