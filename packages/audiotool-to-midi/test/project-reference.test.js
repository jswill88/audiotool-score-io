import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  AudiotoolProjectError,
  audiotoolProjectReferenceToName,
  getAudiotoolProjectDetails,
  inspectAudiotoolProjectReference,
  openAudiotoolProject,
  parseAudiotoolProjectReference
} from '../dist/index.js';

const projectId = '12345678-1234-1234-1234-123456789abc';

function failingSessionClient(message) {
  const cause = new Error(message);
  const rpcError = new Error('audiotool.project.v1.ProjectService.openSession threw error', { cause });
  return {
    async open() {
      throw new Error("Couldn't open session", { cause: rpcError });
    }
  };
}

describe('Audiotool project references', () => {
  it('parses beta studio project URLs', () => {
    const reference = parseAudiotoolProjectReference(
      `https://beta.audiotool.com/studio?project=${projectId}`
    );

    assert.equal(reference.type, 'url');
    assert.equal(reference.projectId, projectId);
    assert.equal(reference.projectName, `projects/${projectId}`);
    assert.equal(reference.projectUrl, `https://beta.audiotool.com/studio?project=${projectId}`);
    assert.equal(reference.openReference, `https://beta.audiotool.com/studio?project=${projectId}`);
  });

  it('parses UUIDs and resource names', () => {
    assert.deepEqual(
      parseAudiotoolProjectReference(projectId),
      {
        input: projectId,
        type: 'project',
        projectId,
        projectName: `projects/${projectId}`,
        projectUrl: `https://beta.audiotool.com/studio?project=${projectId}`,
        openReference: projectId
      }
    );
    assert.equal(
      audiotoolProjectReferenceToName(`projects/${projectId}`),
      `projects/${projectId}`
    );
  });

  it('throws when project details cannot be addressed as projects/{id}', () => {
    assert.throws(
      () => audiotoolProjectReferenceToName('draft-without-uuid'),
      AudiotoolProjectError
    );
  });

  it('fetches project details from a project URL using getProject', async () => {
    const calls = [];
    const client = {
      projects: {
        async getProject(request) {
          calls.push(request);
          return {
            project: {
              name: request.name,
              displayName: 'My Audiotool Project'
            }
          };
        }
      }
    };
    const result = await getAudiotoolProjectDetails(
      client,
      `https://beta.audiotool.com/studio?project=${projectId}`
    );

    assert.deepEqual(calls, [{ name: `projects/${projectId}` }]);
    assert.equal(result.reference.projectId, projectId);
    assert.equal(result.project.displayName, 'My Audiotool Project');
  });

  it('opens a project URL through the normalized open reference', async () => {
    const calls = [];
    const client = {
      async open(project) {
        calls.push(project);
        return {
          async start() {
            calls.push('start');
          }
        };
      }
    };

    await openAudiotoolProject(client, `https://beta.audiotool.com/studio?project=${projectId}`);

    assert.deepEqual(calls, [
      `https://beta.audiotool.com/studio?project=${projectId}`,
      'start'
    ]);
  });

  for (const reason of [
    'the current terms have not been accepted',
    'You must accept the latest Terms of Service',
    'Please review and agree to our Terms of Use',
    'Updated terms must be accepted before opening a project',
    'You haven’t yet accepted the new TOS',
    'Terms and conditions acceptance required',
    'Acceptance of the latest terms is required'
  ]) {
    it(`explains how to resolve an Audiotool terms requirement: ${reason}`, async () => {
      const client = failingSessionClient(`[failed_precondition] ${reason}`);
      await assert.rejects(inspectAudiotoolProjectReference(client, projectId, { includeDetails: false }), {
        name: 'AudiotoolTermsRequiredError',
        statusCode: 403,
        rpcCode: 'failed_precondition',
        message: /Terms of Use.*same account.*Studio.*try again/
      });
    });
  }

  for (const reason of ['Terms service unavailable', 'Invitation has not been accepted', 'Terms already accepted']) {
    it(`does not misidentify other preconditions: ${reason}`, async () => {
      const client = failingSessionClient(`[failed_precondition] ${reason}`);
      await assert.rejects(openAudiotoolProject(client, projectId), {
        name: 'AudiotoolProjectError',
        statusCode: 502
      });
    });
  }

  for (const [code, statusCode] of [
    ['failed_precondition', 502],
    ['permission_denied', 403],
    ['unauthenticated', 401],
    ['internal', 502]
  ]) {
    it(`reports nested openSession failures safely for ${code}`, async () => {
      const client = failingSessionClient(`[${code}] private upstream details`);
      await assert.rejects(openAudiotoolProject(client, projectId), (error) => {
        assert.ok(error instanceof AudiotoolProjectError);
        assert.equal(error.statusCode, statusCode);
        assert.equal(error.rpcCode, code);
        assert.ok(error.message.includes(code));
        assert.doesNotMatch(error.message, /private upstream details|threw error/);
        return true;
      });
    });
  }

  it('hides the SDK wrapper when a session fails without a Connect status', async () => {
    const cause = new Error('audiotool.project.v1.ProjectService.openSession threw error');
    const client = { async open() { throw new Error("Couldn't open session", { cause }); } };
    await assert.rejects(openAudiotoolProject(client, projectId), {
      message: 'Audiotool could not open the project session.',
      statusCode: 502
    });
  });

  it('can fetch details and inspect a project reference with one helper', async () => {
    const { createOfflineDocument } = await import('@audiotool/nexus');
    const opened = await createOfflineDocument({ validated: false });

    await opened.modify((t) => {
      const player = t.create('heisenberg', { displayName: 'Reference Synth' });
      t.create('noteTrack', {
        orderAmongTracks: 0,
        player: player.location,
        isEnabled: true
      });
    });

    const client = {
      projects: {
        async getProject(request) {
          return {
            project: {
              name: request.name,
              displayName: 'Reference Project'
            }
          };
        }
      },
      async open() {
        return opened;
      }
    };
    const result = await inspectAudiotoolProjectReference(
      client,
      `https://beta.audiotool.com/studio?project=${projectId}`,
      {
        start: false,
        stop: false
      }
    );

    assert.equal(result.details.project.displayName, 'Reference Project');
    assert.equal(result.manifest.tracks[0].label, 'Track 1 - Reference Synth');
  });
});
