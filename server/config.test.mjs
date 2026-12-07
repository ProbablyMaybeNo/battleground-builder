// @ts-check
/**
 * Regression tests for the access gate.
 *
 * The defect: a missing username OR a missing password opened the site to
 * everyone. A staging deployment whose secret failed to reach the dashboard
 * would therefore come up public, silently.
 */
import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {MIN_PASSWORD_LENGTH, loadConfig} from './config.mjs';

const PASSWORD = 'a-long-enough-staging-password';

describe('access mode', () => {
  it('is protected when both credentials are supplied', () => {
    const config = loadConfig({BASIC_AUTH_USER: 'tester', BASIC_AUTH_PASSWORD: PASSWORD});
    assert.equal(config.accessMode, 'protected');
    assert.equal(config.accessWarning, '');
  });

  it('refuses to start when only the username is set', () => {
    assert.throws(() => loadConfig({BASIC_AUTH_USER: 'tester'}), /must be set together/);
  });

  it('refuses to start when only the password is set', () => {
    assert.throws(() => loadConfig({BASIC_AUTH_PASSWORD: PASSWORD}), /must be set together/);
  });

  it('refuses to start in protected mode with no credentials', () => {
    assert.throws(() => loadConfig({ACCESS_MODE: 'protected'}), /requires BASIC_AUTH_USER/);
  });

  it('refuses to start in protected mode with an empty password', () => {
    assert.throws(() => loadConfig({ACCESS_MODE: 'protected', BASIC_AUTH_USER: 'tester', BASIC_AUTH_PASSWORD: ''}), /must be set together|requires BASIC_AUTH/);
  });

  it('refuses a password that is too short to be one', () => {
    assert.throws(
      () => loadConfig({ACCESS_MODE: 'protected', BASIC_AUTH_USER: 'tester', BASIC_AUTH_PASSWORD: 'short'}),
      new RegExp(`at least ${MIN_PASSWORD_LENGTH} characters`),
    );
  });

  it('accepts protected mode with valid credentials', () => {
    const config = loadConfig({ACCESS_MODE: 'protected', BASIC_AUTH_USER: 'tester', BASIC_AUTH_PASSWORD: PASSWORD});
    assert.equal(config.accessMode, 'protected');
    assert.equal(config.basicAuthUser, 'tester');
  });

  it('requires public access to be declared, not inferred', () => {
    const config = loadConfig({ACCESS_MODE: 'public'});
    assert.equal(config.accessMode, 'public');
    assert.equal(config.accessWarning, '');
  });

  it('warns loudly when nothing is configured at all', () => {
    const config = loadConfig({});
    assert.equal(config.accessMode, 'public');
    assert.match(config.accessWarning, /without authentication/);
  });

  it('rejects an unrecognised mode rather than guessing', () => {
    assert.throws(() => loadConfig({ACCESS_MODE: 'private'}), /must be "protected" or "public"/);
  });

  it('says so when public mode ignores supplied credentials', () => {
    const config = loadConfig({ACCESS_MODE: 'public', BASIC_AUTH_USER: 'tester', BASIC_AUTH_PASSWORD: PASSWORD});
    assert.equal(config.accessMode, 'public');
    assert.equal(config.basicAuthPassword, '', 'public mode must not retain a credential it does not enforce');
    assert.match(config.accessWarning, /ignored/);
  });
});

describe('numeric configuration', () => {
  it('rejects a value outside its range rather than clamping silently', () => {
    assert.throws(() => loadConfig({SIMULATION_CONCURRENCY: '0'}), /between 1 and 64/);
    assert.throws(() => loadConfig({PORT: 'not-a-number'}), /must be an integer/);
  });

  it('rejects a non-boolean switch value', () => {
    assert.throws(() => loadConfig({SIMULATION_ENABLED: 'maybe'}), /must be a boolean/);
  });

  it('starts with safe defaults when nothing is set', () => {
    const config = loadConfig({});
    assert.equal(config.simulationEnabled, true);
    assert.ok(config.concurrency >= 1);
    assert.ok(config.queueLimit > 0);
    assert.equal(config.hsts, false);
  });
});

describe('TRUST_PROXY', () => {
  it('defaults to no trusted proxy hops', () => {
    assert.equal(loadConfig({}).trustedProxyHops, 0);
  });

  it('parses false/0, true (one hop) and integer hop counts', () => {
    assert.equal(loadConfig({TRUST_PROXY: 'false'}).trustedProxyHops, 0);
    assert.equal(loadConfig({TRUST_PROXY: '0'}).trustedProxyHops, 0);
    assert.equal(loadConfig({TRUST_PROXY: 'true'}).trustedProxyHops, 1);
    assert.equal(loadConfig({TRUST_PROXY: '2'}).trustedProxyHops, 2);
  });

  it('rejects anything else', () => {
    assert.throws(() => loadConfig({TRUST_PROXY: 'maybe'}), /TRUST_PROXY/);
    assert.throws(() => loadConfig({TRUST_PROXY: '-1'}), /TRUST_PROXY/);
    assert.throws(() => loadConfig({TRUST_PROXY: '1.5'}), /TRUST_PROXY/);
  });
});
