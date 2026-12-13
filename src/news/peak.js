// Peak viewing windows per audience (Thai short-video audiences, local channel time).
// These are starting heuristics, not measured truth: commute (07–08), lunch (12), after work (17–19) and prime time (20–22)
// shifted per audience. A channel can choose its own posting slots instead (news settings → timing: "channel").
import { postingProfile } from '../social/matching.js';

export const PEAK = {
 kids: { slots: ['07:00', '12:00', '17:30', '19:00'], weekend: ['09:00', '11:30', '16:00', '19:00'] },
 horror: { slots: ['19:30', '21:30', '23:00'] },
 finance: { slots: ['07:30', '12:15', '18:30', '20:30'] },
 business: { slots: ['07:30', '12:15', '18:30', '20:30'] },
 automotive: { slots: ['12:00', '18:30', '21:00'], weekend: ['10:00', '14:00', '20:00'] },
 food: { slots: ['11:00', '17:00', '19:30'] },
 travel: { slots: ['12:00', '19:30', '21:30'], weekend: ['09:30', '14:00', '20:00'] },
 technology: { slots: ['08:00', '12:30', '19:00', '21:30'] },
 health: { slots: ['06:30', '12:00', '19:00', '21:00'] },
 gaming: { slots: ['17:00', '20:00', '22:30'], weekend: ['13:00', '17:00', '20:00', '22:30'] },
 education: { slots: ['07:00', '12:00', '19:30', '21:00'] },
 english: { slots: ['07:00', '12:00', '19:30', '21:00'] },
 music: { slots: ['18:00', '21:00', '23:00'] },
 default: { slots: ['07:30', '12:00', '18:30', '21:00'], weekend: ['10:00', '13:00', '19:00', '21:00'] },
};

/** The posting profile news clips for this channel use. Same validation as every other profile. */
export function newsPosting(channel, timing = 'peak') {
 const tz = channel.posting?.timezone || 'Asia/Bangkok';
 if (timing === 'channel' && channel.posting) return postingProfile({ ...channel.posting, timezone: tz });
 const p = PEAK[channel.category] || PEAK.default;
 return postingProfile({ timezone: tz, slots: p.slots, daily_limit: p.slots.length, gap_minutes: 90, ...(p.weekend ? { weekend: { slots: p.weekend, daily_limit: p.weekend.length } } : {}) });
}
