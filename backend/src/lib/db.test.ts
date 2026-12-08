import { buildUpdate } from './db';

describe('buildUpdate', () => {
  it('builds a SET expression and skips undefined values', () => {
    const update = buildUpdate({
      name: 'Coffee',
      price: 10,
      description: undefined,
    });

    expect(update.UpdateExpression).toBe('SET #f0 = :v0, #f1 = :v1');
    expect(update.ExpressionAttributeNames).toEqual({
      '#f0': 'name',
      '#f1': 'price',
    });
    expect(update.ExpressionAttributeValues).toEqual({
      ':v0': 'Coffee',
      ':v1': 10,
    });
  });

  it('throws instead of producing an invalid empty SET clause', () => {
    expect(() => buildUpdate({ name: undefined })).toThrow('No fields to update');
  });
});
