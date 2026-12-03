// Deck progress kept on the device: the helpers are cut out of public/app.js and run against a fake localStorage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const body = source.slice(source.indexOf('// Deck progress:'), source.indexOf('async function practiceDeck'));

function setup() {
  const store = new Map();
  let blocked = false;
  const guard = fn => (...args) => { if (blocked) throw new Error('blocked'); return fn(...args); };
  const localStorage = {
    getItem: guard(key => (store.has(key) ? store.get(key) : null)),
    setItem: guard((key, value) => store.set(key, value)),
    removeItem: guard(key => store.delete(key)),
  };
  const api = new Function('localStorage', `${body}; return { readDeckDone, clearDeckDone, saveDeckSetDone };`)(localStorage);
  return { store, api, block: () => { blocked = true; } };
}
const deckOf = (deckId, sets) => ({ deckId, sets: sets.map(ids => ids.map(id => ({ id }))), index: 0, before: 0 });

test('a finished set is saved once, the last set clears the progress', () => {
  const { api } = setup();
  let deck = deckOf(1, [[1, 2], [3, 4], [5]]);
  api.saveDeckSetDone(deck);
  api.saveDeckSetDone(deck); // «Ще раз» of the same set
  assert.deepEqual(api.readDeckDone(1), { ids: [1, 2], sets: 1 });
  deck = { ...deck, index: 1 };
  api.saveDeckSetDone(deck);
  assert.deepEqual(api.readDeckDone(1), { ids: [1, 2, 3, 4], sets: 2 });
  api.saveDeckSetDone({ ...deck, index: 2 });
  assert.deepEqual(api.readDeckDone(1), { ids: [], sets: 0 });
});

test('decks keep separate progress, and drills that are not decks save nothing', () => {
  const { api, store } = setup();
  api.saveDeckSetDone(deckOf(7, [[9], [8]]));
  assert.equal(api.readDeckDone(1).sets, 0);
  assert.equal(api.readDeckDone(7).sets, 1);
  const size = store.size;
  api.saveDeckSetDone({ sets: [[{ id: 1 }]], index: 0 });
  assert.equal(store.size, size);
});

test('damaged stored progress counts as no progress', () => {
  const { api, store } = setup();
  for (const bad of ['{not json', 'null', '{"ids":"x","sets":1}', '{"ids":[1],"sets":-3}',
    '{"ids":[1],"sets":99999}', '{"ids":["a"],"sets":1}', '{"ids":[1.5],"sets":1}']) {
    store.set('deckDone:5', bad);
    assert.deepEqual(api.readDeckDone(5), { ids: [], sets: 0 }, bad);
  }
});

test('blocked storage never throws', () => {
  const { api, block } = setup();
  block();
  assert.deepEqual(api.readDeckDone(1), { ids: [], sets: 0 });
  api.saveDeckSetDone(deckOf(2, [[1], [2]]));
  api.clearDeckDone(2);
});
