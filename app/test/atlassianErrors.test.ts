import { beforeEach, describe, expect, it, vi } from 'vitest';

const requestConfluence = vi.fn();
const requestJira = vi.fn();
vi.mock('@forge/api', () => ({
  default: { asUser: () => ({ requestConfluence, requestJira }) },
  route: (s: TemplateStringsArray, ...v: unknown[]) => String.raw(s, ...v),
}));

const { forgeAtlassian } = await import('../src/forge/atlassian');

const reply = (status: number, body: unknown) => ({
  ok: status < 400,
  status,
  json: async () => body,
  text: async () => JSON.stringify(body),
});

describe('Atlassian error messages', () => {
  beforeEach(() => vi.resetAllMocks());

  it('says the page already exists when Confluence v2 rejects a duplicate title', async () => {
    requestConfluence.mockResolvedValueOnce(reply(200, { results: [{ id: '1' }] })).mockResolvedValueOnce(
      reply(400, {
        errors: [{ status: 400, code: 'INVALID_REQUEST_PARAMETER', title: 'A page with this title already exists in this space', detail: null }],
      }),
    );
    await expect(forgeAtlassian.createPage('NWP', 'Handover: Meera', '')).rejects.toMatchObject({
      code: 'conflict',
      message: expect.stringContaining('"Handover: Meera" already exists in NWP'),
    });
  });

  it('still reads Jira field errors', async () => {
    requestJira.mockResolvedValueOnce(reply(400, { errorMessages: [], errors: { assignee: 'Cannot be assigned' } }));
    await expect(forgeAtlassian.assignIssue('PAY-1', 'x')).rejects.toThrow('Cannot be assigned');
  });
});
