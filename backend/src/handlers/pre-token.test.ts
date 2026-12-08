import { handler } from './pre-token';

interface TestEvent {
  triggerSource: string;
  request: {
    userAttributes: Record<string, string>;
    groupConfiguration?: { groupsToOverride?: string[] };
  };
  response: {
    claimsAndScopeOverrideDetails?: {
      accessTokenGeneration?: {
        scopesToAdd?: string[];
        claimsToAddOrOverride?: Record<string, string>;
      };
    };
  };
}

function event(groups: string[], email = 'owner@example.com'): TestEvent {
  return {
    triggerSource: 'TokenGeneration_Authentication',
    request: {
      userAttributes: { email },
      groupConfiguration: { groupsToOverride: groups },
    },
    response: {},
  };
}

function details(result: TestEvent) {
  return result.response.claimsAndScopeOverrideDetails?.accessTokenGeneration;
}

describe('pre-token handler', () => {
  it('grants the owner scopes and custom claims', async () => {
    const result = await handler(event(['owner']));

    expect(details(result)?.scopesToAdd).toEqual([
      'openmenu/shop.read',
      'openmenu/shop.write',
    ]);
    expect(details(result)?.claimsToAddOrOverride).toEqual({
      om_role: 'owner',
      om_email: 'owner@example.com',
    });
  });

  it('grants the admin scope to admins', async () => {
    const result = await handler(event(['owner', 'admin']));

    expect(details(result)?.scopesToAdd).toContain('openmenu/admin');
    expect(details(result)?.claimsToAddOrOverride?.om_role).toBe('admin');
  });

  it('defaults to owner when group configuration is missing', async () => {
    const result = await handler({
      triggerSource: 'TokenGeneration_Authentication',
      request: { userAttributes: { email: 'person@example.com' } },
      response: {},
    });

    expect(details(result)?.scopesToAdd).not.toContain('openmenu/admin');
    expect(details(result)?.claimsToAddOrOverride?.om_role).toBe('owner');
  });
});
