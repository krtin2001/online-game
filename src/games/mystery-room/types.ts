import type { Person } from '@/data/people';

export type PlaceTag = 'house' | 'hotel' | 'office' | 'museum' | 'campus';
export type TraitDim = 'hand' | 'shoe' | 'height' | 'scent' | 'cloth' | 'ink' | 'knack';

/** Something a suspect can claim to have been doing, with proof and disproof. */
export interface Activity {
  did: string; // completes "I was …"
  spot: string; // the object that holds the evidence
  verify: string; // {n} was really here at {t}
  refute: string; // nobody can have been doing this at {t}
}

export interface Place {
  id: string;
  name: string; // with article: "the library"
  tags: PlaceTag[];
  acts: Activity[];
}

export interface Suspect extends Person {
  id: string;
  role: string;
  personality: string;
  relationship: string;
  motive: { id: string; gossip: string; because: string; docTitle: string; doc: string };
  traits: Partial<Record<TraitDim, string>>;
  /** True whereabouts per time slot. */
  path: string[];
  /** Whereabouts claimed for the crime slot. */
  claim: { placeId: string; did: string };
  /** Only for the innocent liar: what they were really doing. */
  secret?: { placeId: string; did: string; admission: string };
}

export type ClueKind = 'timing' | 'refute' | 'trait' | 'verify' | 'resolve' | 'herring' | 'motive';

export interface Clue {
  id: string;
  kind: ClueKind;
  title: string;
  text: string;
  /** Where it is found, or whose testimony it is. */
  source: { type: 'place'; place: string } | { type: 'testimony'; suspectId: string };
  about?: string; // suspect id
  placeId?: string;
  trait?: { dim: TraitDim; value: string };
}

export interface Mystery {
  themeId: string;
  themeLabel: string;
  title: string;
  venue: string;
  intro: string[];
  deed: string;
  how: string;
  owner: string;
  scene: { id: string; name: string };
  places: { id: string; name: string }[];
  slots: string[];
  crimeSlot: number;
  suspects: Suspect[];
  culpritId: string;
  clues: Clue[];
  witness: Record<string, string>; // suspectId → answer to "what did you notice?"
  hints: string[];
  explanation: { title: string; text: string }[];
}
