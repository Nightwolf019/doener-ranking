import test from 'node:test';
import assert from 'node:assert/strict';
import { ortsvorschlag, suchUrl, kartenLink, eigeneTreffer } from '../js/orte.js';

const f = (properties, coordinates = [13.4, 52.5]) => ({ properties, geometry: { type: 'Point', coordinates } });
test('Vorschlag enthält Name, volle Adresse und Koordinaten', () => {
  assert.deepEqual(ortsvorschlag(f({ name: 'Ali Grill', street: 'Hauptstraße', housenumber: '3a', postcode: '10115', city: 'Berlin' })),
    { name: 'Ali Grill', ort: 'Hauptstraße 3a, 10115 Berlin', lat: 52.5, lon: 13.4 });
});
test('lückenhafte Angaben ergeben keine Reste, ohne Namen kein Vorschlag', () => {
  assert.equal(ortsvorschlag(f({ name: 'A', city: 'Ulm' })).ort, 'Ulm');
  assert.equal(ortsvorschlag(f({ name: 'A', street: 'Weg' })).ort, 'Weg');
  assert.equal(ortsvorschlag(f({ name: 'A' })).ort, '');
  assert.equal(ortsvorschlag(f({ street: 'Weg' })), null);
  const lang = ortsvorschlag(f({ name: 'n'.repeat(90), street: 's'.repeat(200) }));
  assert.equal(lang.name.length, 60); assert.equal(lang.ort.length, 120);
});
test('Suche nur nach Lokalen, mit Nähe wenn bekannt', () => {
  const u = new URL(suchUrl('Öz & Co', { lat: 52.5, lon: 13.4 }));
  assert.equal(u.searchParams.get('q'), 'Öz & Co'); assert.equal(u.searchParams.get('lat'), '52.5');
  assert.ok(u.searchParams.getAll('osm_tag').includes('amenity:fast_food'));
  assert.equal(new URL(suchUrl('Öz')).searchParams.has('lat'), false);
});
test('Google-Maps-Link sucht Name und Adresse', () => {
  assert.equal(new URL(kartenLink({ name: 'Öz', ort: 'Weg 1' })).searchParams.get('query'), 'Öz, Weg 1');
});
test('eigene Läden zuerst, ohne Groß/Klein', () => {
  assert.deepEqual(eigeneTreffer([{ id: '1', name: 'Goldener Spieß' }, { id: '2', name: 'X' }], 'spieß').map(l => l.id), ['1']);
});
