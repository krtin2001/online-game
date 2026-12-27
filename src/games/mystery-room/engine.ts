import type { ChallengeEngine } from '@/engines/challenge';
import type { Rng } from '@/engines/rng';
import { makePeople } from '@/data/people';
import { HERRINGS, MOTIVES, PERSONALITIES, RELATIONSHIPS, SECRETS, TIMING } from '@/data/mystery/cast';
import { PLACES } from '@/data/mystery/places';
import { THEMES } from '@/data/mystery/themes';
import { DIMS, TRAITS } from '@/data/mystery/traits';
import type { Activity, Clue, Mystery, Place, Suspect, TraitDim } from './types';

/** Replace {key} tokens. Unknown tokens are left in place so validation catches them. */
export const fill = (text: string, vars: Record<string, string>) => {
  const out = text.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);
  return out.charAt(0).toUpperCase() + out.slice(1);
};

/** How hard a case is, expressed as structure rather than as vague scaling. */
function shape(difficulty: number, rng: Rng) {
  if (difficulty <= 3) return { suspects: 3, traitClues: 1, verified: 1, liar: false, falseMotive: false };
  if (difficulty <= 6) {
    const liar = rng.chance(difficulty === 4 ? 0.35 : 0.7);
    return { suspects: 4, traitClues: 2, verified: liar ? 0 : 1, liar, falseMotive: rng.chance(0.5) };
  }
  return rng.chance(0.5)
    ? { suspects: 5, traitClues: 3, verified: 0, liar: true, falseMotive: true }
    : { suspects: 5, traitClues: 2, verified: 1, liar: true, falseMotive: true };
}

/** "in the library", but "on the terrace". */
const at = (name: string) => `${/terrace|rooftop/.test(name) ? 'on' : 'in'} ${name}`;

function makeSlots(rng: Rng): string[] {
  const start = rng.pick([19, 20, 21]) * 60 + rng.pick([0, 10, 15, 30]);
  const step = rng.pick([15, 20, 25, 30]);
  return [0, 1, 2, 3].map((i) => {
    const m = start + i * step;
    return `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')}`;
  });
}

/**
 * Solution first. The culprit, time, place, lie and traces are fixed before any
 * other text exists. Innocents are then built *around* that truth so each is
 * cleared by one specific piece of evidence: a verified alibi, an admitted
 * secret, or a physical trace that cannot be theirs.
 */
function generate(rng: Rng, { difficulty }: { difficulty: number }): Mystery {
  const cfg = shape(difficulty, rng);
  const theme = rng.pick(THEMES);
  const incident = rng.pick(theme.incidents)(rng);
  const venue = theme.venue(rng);
  const scene = rng.pick(theme.scenes);
  const slots = makeSlots(rng);
  const crimeSlot = rng.int(1, 3);
  const t = slots[crimeSlot];

  const [ownerPerson, ...people] = makePeople(rng, cfg.suspects + 1);
  const owner = ownerPerson.name;

  // --- Where everyone really was. All distinct, so no two statements collide. ---
  const usable = rng.shuffle(PLACES.filter((p) => p.tags.includes(theme.tag)));
  let cursor = 0;
  const takePlace = (): { place: Place; act: Activity } => {
    const place = usable[cursor++];
    return { place, act: rng.pick(place.acts) };
  };

  const culpritLie = takePlace();
  const liarLie = cfg.liar ? takePlace() : null;
  const roles = rng.sample(theme.roles, cfg.suspects);
  const personalities = rng.sample(PERSONALITIES, cfg.suspects);
  const motives = rng.sample(MOTIVES, cfg.suspects);
  const relations = rng.sample(RELATIONSHIPS, cfg.suspects);

  // Index 0 is the culprit until the final shuffle.
  const liarIdx = cfg.liar ? 1 : -1;
  const verifiedIdx = cfg.verified ? [cfg.liar ? 2 : 1] : [];
  const clearedByTrait = people.map((_, i) => i).filter((i) => i !== 0 && i !== liarIdx && !verifiedIdx.includes(i));

  // --- Traits. Used dimensions carry evidence; the others are honest noise. ---
  const dims = rng.shuffle(DIMS);
  const usedDims = dims.slice(0, cfg.traitClues);
  const shownDims = rng.shuffle([...usedDims, ...dims.slice(cfg.traitClues, cfg.traitClues + (cfg.traitClues === 3 ? 1 : 2))]);
  const culpritTraits = Object.fromEntries(shownDims.map((d) => [d, rng.pick(TRAITS[d].values).value])) as Record<TraitDim, string>;
  const other = (d: TraitDim) => rng.pick(TRAITS[d].values.filter((v) => v.value !== culpritTraits[d])).value;

  const traitsFor = (i: number): Partial<Record<TraitDim, string>> => {
    if (i === 0) return culpritTraits;
    const out = Object.fromEntries(shownDims.map((d) => [d, rng.pick(TRAITS[d].values).value])) as Record<TraitDim, string>;
    // Match the culprit on every evidence trait first, so each suspect is tempting…
    for (const d of usedDims) out[d] = culpritTraits[d];
    // …then break exactly one for those the traces must clear.
    const k = clearedByTrait.indexOf(i);
    if (k >= 0) {
      const d = usedDims[k % usedDims.length];
      out[d] = other(d);
    }
    return out;
  };

  const secret = rng.pick(SECRETS);
  const suspects: Suspect[] = people.map((p, i) => {
    const m = motives[i];
    const truth = i === 0 ? null : takePlace();
    const claimed = i === 0 ? culpritLie : i === liarIdx ? liarLie! : truth!;
    const vars = { n: p.first, o: owner };
    const s: Suspect = {
      ...p,
      id: `s${i}`,
      role: roles[i],
      personality: personalities[i].id,
      relationship: fill(relations[i], vars),
      motive: { id: m.id, gossip: fill(m.gossip, vars), because: fill(m.because, vars).replace(/^./, (c) => c.toLowerCase()), docTitle: m.docTitle, doc: fill(m.doc, { n: p.name, o: owner }) },
      traits: traitsFor(i),
      path: slots.map(() => ''),
      claim: { placeId: claimed.place.id, did: claimed.act.did },
    };
    s.path[crimeSlot] = i === 0 ? scene.id : truth!.place.id;
    if (i === liarIdx) {
      const where = at(truth!.place.name);
      s.secret = { placeId: truth!.place.id, did: where, admission: fill(secret.admission, { where, o: owner }) };
    }
    return s;
  });

  // Other time slots: people cross paths in places no clue says were shut.
  const openPlaces = usable.filter((p) => p.id !== culpritLie.place.id && p.id !== liarLie?.place.id);
  slots.forEach((_, slot) => {
    if (slot === crimeSlot) return;
    const spots = rng.sample(openPlaces, Math.max(2, cfg.suspects - 2));
    suspects.forEach((s) => (s.path[slot] = rng.pick(spots).id));
  });

  const placeName = (id: string) => (id === scene.id ? scene.name : PLACES.find((p) => p.id === id)!.name);

  // --- Evidence, derived from the truth above. ---
  const sceneVars = { scene: scene.name, t, tp: slots[crimeSlot - 1] };
  const clues: Omit<Clue, 'id'>[] = [];
  const timing = rng.pick(TIMING);
  clues.push({ kind: 'timing', title: timing.title, text: fill(timing.text, sceneVars), source: { type: 'place', place: scene.name } });
  clues.push({ kind: 'refute', title: culpritLie.act.spot, text: fill(culpritLie.act.refute, { t }), source: { type: 'place', place: culpritLie.place.name }, about: 's0', placeId: culpritLie.place.id });

  const testimonyDim = usedDims.find((d) => TRAITS[d].values.find((v) => v.value === culpritTraits[d])!.seen);
  const witnessId = testimonyDim && rng.chance(difficulty <= 3 ? 0.4 : 0.75) ? suspects[rng.pick([...verifiedIdx, ...clearedByTrait])].id : null;
  for (const d of usedDims) {
    const v = TRAITS[d].values.find((x) => x.value === culpritTraits[d])!;
    if (witnessId && d === testimonyDim) {
      clues.push({ kind: 'trait', title: `${suspects.find((s) => s.id === witnessId)!.first}’s sighting`, text: fill(v.seen!, sceneVars), source: { type: 'testimony', suspectId: witnessId }, trait: { dim: d, value: v.value } });
    } else {
      const c = rng.pick(v.clue);
      clues.push({ kind: 'trait', title: c.title, text: fill(c.text, sceneVars), source: { type: 'place', place: scene.name }, trait: { dim: d, value: v.value } });
    }
  }
  for (const i of verifiedIdx) {
    const s = suspects[i];
    const act = PLACES.find((p) => p.id === s.claim.placeId)!.acts.find((a) => a.did === s.claim.did)!;
    clues.push({ kind: 'verify', title: act.spot, text: fill(act.verify, { n: s.name, t }), source: { type: 'place', place: placeName(s.claim.placeId) }, about: s.id, placeId: s.claim.placeId });
  }
  if (liarLie) {
    const s = suspects[liarIdx];
    clues.push({ kind: 'refute', title: liarLie.act.spot, text: fill(liarLie.act.refute, { t }), source: { type: 'place', place: liarLie.place.name }, about: s.id, placeId: liarLie.place.id });
    clues.push({ kind: 'resolve', title: secret.proof, text: fill(secret.text, { n: s.name, t, where: s.secret!.did }), source: { type: 'place', place: placeName(s.secret!.placeId) }, about: s.id, placeId: s.secret!.placeId });
  }
  const herring = rng.pick(HERRINGS);
  const herringOwner = suspects[rng.int(1, suspects.length - 1)];
  clues.push({ kind: 'herring', title: herring.title, text: `Under a chair in ${scene.name}: ${herring.object}. It belongs to ${herringOwner.name}.`, source: { type: 'place', place: scene.name }, about: herringOwner.id });
  clues.push({ kind: 'motive', title: suspects[0].motive.docTitle, text: suspects[0].motive.doc, source: { type: 'place', place: 'the coat rack' }, about: 's0' });
  if (cfg.falseMotive) {
    const s = rng.pick(suspects.slice(1).filter((x) => x.id !== herringOwner.id));
    clues.push({ kind: 'motive', title: s.motive.docTitle, text: s.motive.doc, source: { type: 'place', place: 'a writing desk' }, about: s.id });
  }

  // --- What each suspect noticed. True, even from the culprit. ---
  const witness: Record<string, string> = {};
  for (const s of suspects) {
    const clue = clues.find((c) => c.source.type === 'testimony' && c.source.suspectId === s.id);
    if (clue) {
      witness[s.id] = clue.text;
      continue;
    }
    const met = slots.flatMap((time, slot) => slot === crimeSlot ? [] : suspects.filter((o) => o !== s && o.path[slot] === s.path[slot]).map((o) => ({ time, o, where: placeName(s.path[slot]) })));
    witness[s.id] = met.length
      ? (({ time, o, where }) => `I ran into ${o.first} ${at(where)} at ${time}. We didn’t say much. That’s all I noticed.`)(rng.pick(met))
      : `Nothing useful, I’m afraid. I kept to myself, and at ${slots[0]} I was ${at(placeName(s.path[0]))}, alone.`;
  }

  // --- Hints and explanation, written from the same facts. ---
  const c0 = suspects[0];
  const traitText = (d: TraitDim, value: string) => TRAITS[d].values.find((v) => v.value === value)!.profile;
  const clearReason = (s: Suspect): string => {
    const i = Number(s.id.slice(1));
    if (i === liarIdx) return `${s.first} lied, but out of embarrassment. ${s.first} was really ${s.secret!.did} at ${t}, and there’s a witness.`;
    if (verifiedIdx.includes(i)) return `${s.first}’s alibi is solid: a witness places ${s.first} ${at(placeName(s.claim.placeId))} at ${t}.`;
    const d = usedDims.find((x) => s.traits[x] !== culpritTraits[x])!;
    return `The traces rule ${s.first} out. The culprit’s card has to say “${traitText(d, culpritTraits[d])}”, and ${s.first}’s says “${traitText(d, s.traits[d]!)}”.`;
  };

  const orderedForHints = rng.shuffle(suspects.slice(1));
  const hints = [
    `Everything turns on ${t}. Ask each suspect where they were then, and check each place they name.`,
    cfg.liar
      ? `Two people are lying about ${t}. One is guilty; the other is only embarrassed. Show them the evidence and see who has a real explanation.`
      : `One person’s story about ${t} cannot be true. Look for evidence from the place they named.`,
    `The physical evidence describes the culprit: ${usedDims.map((d) => `“${traitText(d, culpritTraits[d])}”`).join(' and ')}. Compare the suspect cards.`,
    ...orderedForHints.slice(0, cfg.suspects - 2).map(clearReason),
  ];

  const explanation = [
    { title: 'What happened', text: `At ${t}, while everyone else was busy, ${c0.name} slipped into ${scene.name}. The ${c0.role.toLowerCase()} ${incident.how.length ? rng.pick(incident.how) : ''}.` },
    { title: 'Why', text: `${c0.first} ${c0.motive.because}.` },
    { title: 'The lie', text: `${c0.first} claimed to be ${c0.claim.did.replace(/\bmy\b/g, 'their')}. ${fill(culpritLie.act.refute, { t })}` },
    { title: 'The traces', text: `${usedDims.map((d) => { const c = clues.find((x) => x.trait?.dim === d)!; return `“${c.title}” fits a card that says “${traitText(d, culpritTraits[d])}”`; }).join(', and ')}. Of the people who fit, only ${c0.first} has no alibi.` },
    ...suspects.slice(1).map((s) => ({ title: `Why not ${s.first}?`, text: clearReason(s) + (s === herringOwner ? ` The ${herring.title.toLowerCase().replace(/^an? /, '')} at the scene was a coincidence: it had been handed to ${owner} for safekeeping days before.` : '') })),
  ];
  const how = explanation[0].text;

  // Shuffle presentation so neither order nor id gives anything away.
  const order = rng.shuffle(suspects);
  const rename = new Map(order.map((s, i) => [s.id, `p${i + 1}`]));
  const id = (x?: string) => (x ? rename.get(x)! : undefined);
  const finalSuspects = order.map((s) => ({ ...s, id: id(s.id)! }));
  const finalClues: Clue[] = rng.shuffle(clues).map((c, i) => ({
    ...c,
    id: `c${i + 1}`,
    about: id(c.about),
    source: c.source.type === 'testimony' ? { type: 'testimony', suspectId: id(c.source.suspectId)! } : c.source,
  }));

  return {
    themeId: theme.id,
    themeLabel: theme.label,
    title: incident.title,
    venue,
    intro: [
      fill(incident.intro, { venue, o: owner, ownerRole: theme.ownerRole, scene: scene.name }),
      `It happened in ${scene.name}. ${cfg.suspects === 3 ? 'Three' : cfg.suspects === 4 ? 'Four' : 'Five'} people had the chance. Only one of them did it.`,
    ],
    deed: incident.deed,
    how,
    owner,
    scene,
    places: [scene, ...usable.map((p) => ({ id: p.id, name: p.name }))],
    slots,
    crimeSlot,
    suspects: finalSuspects,
    culpritId: id('s0')!,
    clues: finalClues,
    witness: Object.fromEntries(Object.entries(witness).map(([k, v]) => [id(k)!, v])),
    hints,
    explanation,
  };
}

/** The deduction a careful player makes, run on clue data alone. */
export function solve(m: Mystery, clues: Clue[] = m.clues): string[] {
  return m.suspects
    .filter((s) => {
      const alibi = clues.some((c) => (c.kind === 'verify' || c.kind === 'resolve') && c.about === s.id);
      const mismatch = clues.some((c) => c.kind === 'trait' && s.traits[c.trait!.dim] !== c.trait!.value);
      return !alibi && !mismatch;
    })
    .map((s) => s.id);
}

/** Evidence that genuinely points at the culprit. */
export const isKeyEvidence = (m: Mystery, c: Clue) => c.kind === 'trait' || ((c.kind === 'refute' || c.kind === 'motive') && c.about === m.culpritId);

function validate(m: Mystery): string[] {
  const problems: string[] = [];
  const need = (ok: unknown, msg: string) => { if (!ok) problems.push(msg); };
  const culprit = m.suspects.find((s) => s.id === m.culpritId);
  need(culprit, 'no culprit');
  if (!culprit) return problems;

  const left = solve(m);
  need(left.length === 1 && left[0] === m.culpritId, `solution not unique: ${left.join(',')}`);
  need(m.suspects.length >= 3 && m.suspects.length <= 5, 'suspect count');
  need(m.clues.length >= 6 && m.clues.length <= 10, `clue count ${m.clues.length}`);
  // Timeline: only the culprit is ever at the scene, and only at the crime.
  for (const s of m.suspects) {
    s.path.forEach((p, slot) => {
      const atScene = p === m.scene.id;
      need(p, 'gap in timeline');
      need(atScene === (s === culprit && slot === m.crimeSlot), `${s.id} misplaced in slot ${slot}`);
    });
    const lied = s.claim.placeId !== s.path[m.crimeSlot];
    const refuted = m.clues.some((c) => c.kind === 'refute' && c.about === s.id && c.placeId === s.claim.placeId);
    need(lied === refuted, `${s.id}: lie and refutation disagree`);
    if (lied && s !== culprit) need(m.clues.some((c) => c.kind === 'resolve' && c.about === s.id && c.placeId === s.path[m.crimeSlot]), `${s.id}: innocent lie unresolved`);
  }
  // No clue may say a place was shut while another clue or path has someone in it.
  for (const r of m.clues.filter((c) => c.kind === 'refute'))
    need(!m.suspects.some((s) => s.path.includes(r.placeId!)), `${r.placeId} is both shut and occupied`);
  // Every trace has to do some work; otherwise it's padding.
  for (const c of m.clues.filter((x) => x.kind === 'trait'))
    need(solve(m, m.clues.filter((x) => x !== c)).length > 1, `trace ${c.id} is redundant`);
  for (const c of m.clues) if (c.source.type === 'testimony') need(c.source.suspectId !== m.culpritId, 'culprit is the witness');
  need(!/\{\w+\}|undefined/.test(JSON.stringify(m)), 'unfilled text');
  need(new Set(m.clues.map((c) => c.title)).size === m.clues.length, 'duplicate clue titles');
  return problems;
}

export const mysteryEngine: ChallengeEngine<Mystery> = {
  id: 'mystery-room',
  generate,
  validate,
  fingerprint: (m) => {
    const c = m.suspects.find((s) => s.id === m.culpritId)!;
    return [m.title, m.scene.id, c.role, c.motive.id, c.claim.placeId, ...m.clues.filter((x) => x.trait).map((x) => x.trait!.dim + x.trait!.value).sort()].join('|');
  },
  tags: (m) => {
    const c = m.suspects.find((s) => s.id === m.culpritId)!;
    return [`theme:${m.themeId}`, `title:${m.title}`, `motive:${c.motive.id}`, `lie:${c.claim.placeId}`, ...m.clues.filter((x) => x.trait).map((x) => `trace:${x.trait!.dim}`)];
  },
};

export type Confrontation = { outcome: 'caught' | 'confessed' | 'explained' | 'nothing'; line: string };

/** Show a suspect a piece of evidence. */
export function confront(m: Mystery, s: Suspect, c: Clue): Confrontation {
  const voice = PERSONALITIES.find((p) => p.id === s.personality)!;
  if (c.about === s.id && c.kind === 'refute')
    return s.secret
      ? { outcome: 'confessed', line: voice.confess + s.secret.admission }
      : { outcome: 'caught', line: voice.deflect };
  if (c.about === s.id && c.kind === 'herring') return { outcome: 'explained', line: `So that’s where it went! I gave it to ${m.owner} for safekeeping days ago. Ask anyone.` };
  if (c.about === s.id && c.kind === 'motive') return { outcome: 'explained', line: 'Yes, that’s real. I had a reason. So did half the people here. A reason isn’t a crime.' };
  if (c.about === s.id && (c.kind === 'verify' || c.kind === 'resolve')) return { outcome: 'explained', line: 'There, you see? Someone was with me. Now will you let me get some sleep?' };
  if (c.kind === 'trait') {
    const { dim, value } = c.trait!;
    const mine = TRAITS[dim].values.find((v) => v.value === s.traits[dim])!.profile.toLowerCase();
    return s.traits[dim] === value
      ? { outcome: 'explained', line: `Yes, that fits me. It must fit other people too, surely?` }
      : { outcome: 'explained', line: `Look at my card, detective: “${mine}”. That can’t have been me.` };
  }
  return { outcome: 'nothing', line: voice.nothing };
}

export type Topic = 'alibi' | 'relation' | 'noticed' | 'gossip';

export function ask(m: Mystery, s: Suspect, topic: Topic): string {
  const voice = PERSONALITIES.find((p) => p.id === s.personality)!;
  const t = m.slots[m.crimeSlot];
  switch (topic) {
    case 'alibi':
      return fill(voice.alibi, { did: s.claim.did, t });
    case 'relation':
      return `${voice.relation}“${s.relationship}.” That’s what the guest book says, and it’s true enough.`;
    case 'noticed':
      return m.witness[s.id];
    case 'gossip': {
      const x = m.suspects[(m.suspects.indexOf(s) + 1) % m.suspects.length];
      return fill(voice.gossip, { x: x.first }) + x.motive.gossip;
    }
  }
}
