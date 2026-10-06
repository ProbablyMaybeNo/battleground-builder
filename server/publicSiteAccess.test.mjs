import assert from 'node:assert/strict';
import test from 'node:test';
import {isPublicSiteRequest, publicSitePage} from './publicSiteAccess.mjs';

test('public marketing hosts expose only page routes and isolated static assets', () => {
  for (const host of ['battlegroundbuilder.com', 'www.battlegroundbuilder.com', 'BATTLEGROUNDBUILDER.COM:443']) {
    assert.equal(isPublicSiteRequest(host, '/'), true);
    assert.equal(isPublicSiteRequest(host, '/privacy'), true);
    assert.equal(isPublicSiteRequest(host, '/terms/'), true);
    assert.equal(isPublicSiteRequest(host, '/landing/site.css'), true);
    assert.equal(isPublicSiteRequest(host, '/landing/../index.html'), false);
    assert.equal(isPublicSiteRequest(host, '/landing/private.json'), false);
    assert.equal(isPublicSiteRequest(host, '/api/billing/checkout'), false);
    assert.equal(isPublicSiteRequest(host, '/assets/app.js'), false);
    assert.equal(isPublicSiteRequest(host, '/privacy', 'POST'), false);
  }
});

test('app, Render, and unrelated hosts stay behind the access gate', () => {
  for (const host of ['app.battlegroundbuilder.com', 'battleground-builder.onrender.com', 'example.com']) {
    assert.equal(isPublicSiteRequest(host, '/'), false);
    assert.equal(isPublicSiteRequest(host, '/landing/site.css'), false);
  }
});

test('public page mapping is an explicit allowlist', () => {
  assert.equal(publicSitePage('/'), 'index.html');
  assert.equal(publicSitePage('/welcome/'), 'index.html');
  assert.equal(publicSitePage('/privacy'), 'privacy.html');
  assert.equal(publicSitePage('/terms'), 'terms.html');
  assert.equal(publicSitePage('/api/billing/webhook'), null);
  assert.equal(publicSitePage('/anything-else'), null);
});
