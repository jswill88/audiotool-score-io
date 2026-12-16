import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { tsImport } from 'tsx/esm/api';

const { ProjectError } = await tsImport('../src/components/ProjectError.tsx', import.meta.url);

test('only a terms requirement links users back to Audiotool in a new tab', () => {
  const status = { phase: 'error', area: 'projects', message: 'Review the terms' };
  const render = (termsRequired) => renderToStaticMarkup(
    createElement(ProjectError, { status: { ...status, termsRequired } })
  );

  assert.doesNotMatch(render(false), /<a /);
  const markup = render(true);
  assert.match(markup, /href="https:\/\/www\.audiotool\.com\/"/);
  assert.match(markup, /target="_blank"/);
  assert.match(markup, /Open Audiotool/);
  assert.match(markup, /opens in a new tab/);
});
