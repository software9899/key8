import test from 'node:test';
import assert from 'node:assert/strict';
import { secMsGec, edgeRate, isEdgeVoice } from '../src/tts/edge.js';
process.env.DATA_DIR ||= (await import('node:fs')).mkdtempSync((await import('node:path')).join((await import('node:os')).tmpdir(), 'kang-tts-'));
const { edgeVoiceFor } = await import('../src/tts/index.js');

// produced by the Python edge-tts 7.3.1 package (edge_tts.drm.generate_sec_ms_gec_v2) for these unix times
const VECTORS = [
 [0,'52BC7A17B50DFEC9-28C4394775C8751CD2F6859C030C06DB1489ACAB3B3A7651831FC26895177ED6'],
 [1700000000,'2CD23A2CA0B2595A-F3C846C370E05F9CC83ACC5F995C5F5D87A4D0F14CE8936A0F902E64099E38A2'],
 [1795631572.047,'294A51295AEE4F37-6C19B2E769DEF6B9095D26EE3F4E8C8574C304D8AB6AACB87AE2A8140F80C53E'],
 [1800806285,'51F40A3E5051C8DA-3E0F925BE7C89ECB8268E64D4724BF80D23CF8DD8A06440D7A589EB5CEE3363E'],
 [2000000000.9,'2D62557F1142BC5D-FD9C30C68FF194A5EE6B45FEFC5E2BA1D1239F88A90569AB55CFFFAA7799F40E'],
 [1764108887.8,'9094C87D4FF53E8D-AEE18529F1C2025FA962B1F127D6FC8DEB9A9353B93CBC3B13069D1FE8243F2A']
];
test('Sec-MS-GEC token matches the Python edge-tts package', () => {
 for (const [t, want] of VECTORS) assert.equal(secMsGec(t), want, String(t));
});
test('voice choice maps to Niwat / Premwadee, edge names pass through', () => {
 assert.equal(edgeVoiceFor('th', 'male'), 'th-TH-NiwatNeural');
 assert.equal(edgeVoiceFor('th', 'female'), 'th-TH-PremwadeeNeural');
 assert.equal(edgeVoiceFor('th', undefined), 'th-TH-NiwatNeural');
 assert.equal(edgeVoiceFor('th', 'th-TH-Standard-A'), 'th-TH-NiwatNeural');
 assert.equal(edgeVoiceFor('th', 'th-TH-PremwadeeNeural'), 'th-TH-PremwadeeNeural');
 assert.equal(edgeVoiceFor('en', 'female'), 'en-US-AvaNeural');
 assert.equal(edgeVoiceFor('en', 'th-TH-NiwatNeural'), 'en-US-AndrewNeural');
 assert.ok(isEdgeVoice('th-TH-NiwatNeural') && !isEdgeVoice('Kanya'));
 assert.equal(edgeRate(1), '+0%'); assert.equal(edgeRate(1.1), '+10%'); assert.equal(edgeRate(0.9), '-10%');
});
