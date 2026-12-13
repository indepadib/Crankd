import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { verifiedCarBatch } from '../lib/new-car-verified-batch.ts';

const expected = {
    'dacia-sandero': ['Sandero', 133000, 690],
    'dacia-sandero-stepway': ['Sandero Stepway', 158000, 539],
    'dacia-logan': ['Logan', 140500, 720],
    'dacia-duster': ['Duster', 232000, 642],
    'renault-kardian': ['Kardian', 178000, 540],
};

function jpegSize(bytes) {
    assert.equal(bytes.readUInt16BE(0), 0xffd8);
    for (let i = 2; i + 8 < bytes.length;) {
        assert.equal(bytes[i], 0xff);
        const marker = bytes[i + 1];
        if (marker === 0xc0 || marker === 0xc2) return [bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)];
        const size = bytes.readUInt16BE(i + 2);
        assert.ok(size >= 2);
        i += size + 2;
    }
    assert.fail('JPEG dimensions absent');
}

test('five distinct MA vehicles have exact dated prices tied to a first-party configuration', () => {
    assert.deepEqual(Object.fromEntries(verifiedCarBatch.map(car => [car.slug, [car.dbName, car.priceMad, car.photo.height]])), expected);
    assert.equal(verifiedCarBatch.length, Object.keys(expected).length);
    for (const car of verifiedCarBatch) {
        const source = new URL(car.priceSource);
        assert.equal(source.protocol, 'https:');
        assert.equal(source.hostname, car.brand === 'Dacia' ? 'www.dacia.ma' : 'www.renault.ma');
        assert.ok(source.pathname.endsWith('/configurateur.html'));
        assert.equal(car.priceKind, 'default-configurator-vehicle-total');
        assert.equal(car.market, 'MA');
        assert.equal(car.currency, 'MAD');
        assert.equal(car.fees, 'unknown');
        assert.equal(car.stock, 'unknown');
        assert.equal(car.verifiedAt, '2026-12-13');
        assert.ok(car.sourceVersion);
    }
});

test('every illustration has an actual lightweight JPEG and complete open-license attribution', () => {
    const licenses = {
        'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
        'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
        'CC BY-SA 3.0 DE': 'https://creativecommons.org/licenses/by-sa/3.0/de/',
    };
    for (const {slug, photo} of verifiedCarBatch) {
        assert.equal(photo.file, '/voitures/' + slug + '.jpg');
        assert.equal(photo.licenseUrl, licenses[photo.license]);
        assert.match(photo.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
        assert.ok(photo.author && photo.generation && photo.changes && photo.useNote);
        const file = readFileSync(new URL('../public' + photo.file, import.meta.url));
        assert.ok(file.length < 250000);
        assert.deepEqual(jpegSize(file), [photo.width, photo.height]);
    }
});
