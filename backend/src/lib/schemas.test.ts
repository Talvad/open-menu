import { itemCreateSchema, shopUpdateSchema, slugSchema } from './schemas';

describe('slugSchema', () => {
  it('accepts lowercase, hyphenated slugs', () => {
    expect(slugSchema.safeParse('corner-cafe-2').success).toBe(true);
  });

  it('rejects reserved slugs', () => {
    expect(slugSchema.safeParse('admin').success).toBe(false);
    expect(slugSchema.safeParse('dashboard').success).toBe(false);
  });

  it('rejects uppercase letters, spaces, and leading hyphens', () => {
    expect(slugSchema.safeParse('Corner Cafe').success).toBe(false);
    expect(slugSchema.safeParse('-corner').success).toBe(false);
  });
});

describe('shopUpdateSchema', () => {
  it('does not allow the slug to be changed through an update', () => {
    expect(shopUpdateSchema.parse({ slug: 'new-slug' })).not.toHaveProperty(
      'slug',
    );
  });
});

describe('itemCreateSchema', () => {
  const base = { groupId: 'group-1', name: 'Filter coffee', price: 60 };

  it('applies the menu defaults', () => {
    const parsed = itemCreateSchema.parse(base);

    expect(parsed.available).toBe(true);
    expect(parsed.visible).toBe(true);
    expect(parsed.sortOrder).toBe(0);
    expect(parsed.tags).toEqual([]);
    expect(parsed.attributes).toEqual({});
    expect(parsed.extras).toEqual([]);
  });

  it('rejects a special price above the regular price', () => {
    const result = itemCreateSchema.safeParse({
      ...base,
      schedule: {
        startsAt: '2026-01-01T10:00:00.000Z',
        endsAt: '2026-01-01T12:00:00.000Z',
        specialPrice: 90,
      },
    });

    expect(result.success).toBe(false);
  });

  it('rejects a schedule that ends before it starts', () => {
    const result = itemCreateSchema.safeParse({
      ...base,
      schedule: {
        startsAt: '2026-01-01T12:00:00.000Z',
        endsAt: '2026-01-01T10:00:00.000Z',
        label: 'Lunch',
      },
    });

    expect(result.success).toBe(false);
  });

  it('accepts a valid special', () => {
    const result = itemCreateSchema.safeParse({
      ...base,
      schedule: {
        startsAt: '2026-01-01T10:00:00.000Z',
        endsAt: '2026-01-01T12:00:00.000Z',
        label: 'Happy hour',
        specialPrice: 40,
      },
    });

    expect(result.success).toBe(true);
  });
});
