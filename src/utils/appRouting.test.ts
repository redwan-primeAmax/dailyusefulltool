import assert from 'node:assert/strict';
import test from 'node:test';
import {
  APP_ROUTE_DIRECTORY,
  buildAppUrl,
  formatAppHash,
  parseAppHash,
  resolveAppId,
} from './appRouting';

test('parseAppHash resolves home for empty, bare hash, slash, and home aliases', () => {
  for (const input of ['', '#', '#/', '#/home', '#launcher', '#/app']) {
    assert.deepEqual(parseAppHash(input), { status: 'home' }, `Expected home for "${input}"`);
  }
});

test('every app in APP_ROUTE_DIRECTORY resolves via canonical id, bare hash, /app/ prefix, and aliases', () => {
  for (const meta of APP_ROUTE_DIRECTORY) {
    const canonical = `#/${meta.id}`;
    assert.deepEqual(parseAppHash(canonical), {
      status: 'app',
      appId: meta.id,
      screen: 'main',
      canonicalHash: canonical,
    });
    assert.deepEqual(parseAppHash(`#${meta.id}`), {
      status: 'app',
      appId: meta.id,
      screen: 'main',
      canonicalHash: canonical,
    });
    assert.deepEqual(parseAppHash(`#/app/${meta.id}`), {
      status: 'app',
      appId: meta.id,
      screen: 'main',
      canonicalHash: canonical,
    });
    for (const alias of meta.aliases) {
      assert.equal(resolveAppId(alias), meta.id, `Alias "${alias}" should resolve to "${meta.id}"`);
    }
  }
});

test('parseAppHash handles friendly slugs, uppercase, URL encoding, query strings, and settings subroutes', () => {
  assert.deepEqual(parseAppHash('#/Dual-N-Back?source=share'), {
    status: 'app',
    appId: 'dualnback',
    screen: 'main',
    canonicalHash: '#/dualnback',
  });
  assert.deepEqual(parseAppHash('#/Math%20Practice/'), {
    status: 'app',
    appId: 'mathpractice',
    screen: 'main',
    canonicalHash: '#/mathpractice',
  });
  assert.deepEqual(parseAppHash('#/water/settings'), {
    status: 'app',
    appId: 'water',
    screen: 'settings',
    canonicalHash: '#/water/settings',
  });
  // Apps without a dedicated settings screen fall back cleanly to main
  assert.deepEqual(parseAppHash('#/dualnback/settings'), {
    status: 'app',
    appId: 'dualnback',
    screen: 'main',
    canonicalHash: '#/dualnback',
  });
});

test('parseAppHash reports unknown app slugs cleanly', () => {
  assert.deepEqual(parseAppHash('#/does-not-exist'), {
    status: 'unknown',
    raw: 'does-not-exist',
  });
});

test('buildAppUrl preserves GitHub Pages repository subpaths', () => {
  assert.equal(
    buildAppUrl('dualnback', 'main', 'https://username.github.io/my-webos/'),
    'https://username.github.io/my-webos/#/dualnback',
  );
  assert.equal(
    buildAppUrl('water', 'settings', 'https://username.github.io/my-webos/#/store'),
    'https://username.github.io/my-webos/#/water/settings',
  );
  assert.equal(formatAppHash('mathpractice'), '#/mathpractice');
});
