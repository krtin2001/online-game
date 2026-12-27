/** {o} = owner/victim, {n} = the suspect, {item} = what it was all about. */
export interface MotiveTemplate {
  id: string;
  gossip: string;
  because: string;
  docTitle: string;
  doc: string;
}

export const MOTIVES: MotiveTemplate[] = [
  { id: 'debt', gossip: '{n} owes money all over town. Large sums, to impatient people.', because: 'was drowning in debt and had run out of time to pay', docTitle: 'Final demand', doc: 'A crumpled letter addressed to {n}: pay the full sum by Friday, “or we shall visit in person”.' },
  { id: 'revenge', gossip: '{o} ruined {n}’s family years ago. Everybody knows it. Nobody mentions it.', because: 'had waited years to settle a family score with {o}', docTitle: 'Old newspaper cutting', doc: 'A yellowed story about how {o} bankrupted a small family firm. The firm’s name was {n}’s surname, and it’s been underlined twice.' },
  { id: 'credit', gossip: '{o} took all the credit for something {n} spent ten years on.', because: 'could not stand to see {o} take the credit for ten years of someone else’s work', docTitle: 'Unsent letter', doc: 'A furious letter from {n} to {o}, never posted: “Ten years of my work, and your name on the door.”' },
  { id: 'blackmail', gossip: '{n} has been getting letters. The sort without a return address.', because: 'was being blackmailed and had been told exactly what to do', docTitle: 'Cut-out message', doc: 'A note in cut-out newsprint, tucked in {n}’s coat: “DO AS WE ASK OR EVERYONE LEARNS THE TRUTH.”' },
  { id: 'rightful', gossip: '{n} says it all belongs to {n}’s side of the family, by rights.', because: 'truly believed it was a rightful inheritance, stolen generations ago', docTitle: 'Family tree', doc: 'A hand-drawn family tree. A thick line runs from {o}’s great-grandfather to {n}, with the words “OURS FIRST” beside it.' },
  { id: 'rival', gossip: '{n} was offered a very handsome job by {o}’s biggest rival. There must have been a condition.', because: 'had been promised a fortune by {o}’s greatest rival', docTitle: 'Job offer', doc: 'A contract from {o}’s chief rival, made out to {n}. The start date is tomorrow. The signing bonus is absurd.' },
  { id: 'dismissed', gossip: '{o} was going to let {n} go at the end of the month. {n} had just found out.', because: 'had just discovered that {o} planned a very public dismissal', docTitle: 'Dismissal draft', doc: 'A draft letter from {o}, dismissing {n} “with regret, and without references”. It has been read many times.' },
  { id: 'love', gossip: '{n} and {o} were engaged once. It ended with a thrown cake.', because: 'never forgave {o} for calling off their engagement', docTitle: 'Returned ring', doc: 'A small box holding an engagement ring and a card: “{n}, please stop writing. {o}.”' },
  { id: 'insurance', gossip: '{n} asked me last week how insurance pays out. Out of nowhere!', because: 'stood to collect a secret insurance payout', docTitle: 'Insurance policy', doc: 'A policy taken out last month. If anything goes wrong tonight, the payout goes to {n}.' },
  { id: 'exposure', gossip: '{o} had found something out about {n}. They were going to announce it tonight.', because: 'needed to stop {o} from revealing an old secret that same night', docTitle: 'Speech notes', doc: 'Notes for {o}’s speech. One line is circled: “And now, the truth about {n}.”' },
  { id: 'obsession', gossip: '{n} has scrapbooks about it. Plural. It’s a bit much.', because: 'had been obsessed for years and could not bear for it to be out of reach', docTitle: 'A scrapbook', doc: 'Page after page of clippings and sketches, all of the same subject. The name inside the cover is {n}.' },
  { id: 'wager', gossip: '{n} made some ridiculous bet at the club, and the stakes were not small.', because: 'had staked everything on a reckless wager', docTitle: 'Betting slip', doc: 'A page from a club betting book. {n} wagers “everything, against {o}’s pride, by midnight tonight”.' },
];

export const RELATIONSHIPS = [
  'Has known {o} since school',
  'Was hired by {o} two years ago',
  'Is a cousin of {o}, by marriage',
  'Met {o} for the first time this week',
  'Was {o}’s business partner until spring',
  'Shares a garden wall with {o}',
  'Used to be taught by {o}',
  'Has beaten {o} at chess for twenty years',
  'Is {o}’s oldest correspondent',
  'Once saved {o} from drowning',
  'Owes {o} a favour nobody will explain',
  'Was invited by {o} at the last minute',
];

/** Voices. {did}, {place}, {t} and {x} (another suspect) are filled in. */
export interface Personality {
  id: string;
  trait: string;
  alibi: string;
  relation: string;
  gossip: string;
  nothing: string;
  deflect: string;
  confess: string;
}

export const PERSONALITIES: Personality[] = [
  { id: 'theatrical', trait: 'Theatrical', alibi: 'Where was I at {t}? Darling, the question of the evening! I was {did}. Applause is optional.', relation: 'Our story is a tragedy in three acts. The short version: ', gossip: 'I adore {x}. I do. But, since you force it out of me: ', nothing: 'You hold that up as if I should faint. I shan’t. It has nothing to do with me.', deflect: 'A twist! Well. Perhaps I… misplaced myself in the retelling. I decline to rehearse it again.', confess: 'Very well, the mask is off! I lied, but not about *that*. ' },
  { id: 'clipped', trait: 'Clipped', alibi: '{t}. I was {did}. Next question.', relation: 'Professional answer: ', gossip: 'Not one for talk. But look at {x}. ', nothing: 'Not mine. Not relevant.', deflect: 'Then I misremembered. People do.', confess: 'Fine. I lied. Private matter. ' },
  { id: 'nervous', trait: 'Nervous', alibi: 'Oh. Oh dear. At {t}? I was {did}. I think. No, I was. Definitely.', relation: 'We get on! Mostly! I mean: ', gossip: 'I really shouldn’t say. It’s about {x}. ', nothing: 'Is that bad? It looks bad. I’ve never seen it before, I promise.', deflect: 'I… well, maybe it was a different time. Or a different day? Could we open a window?', confess: 'I’m sorry! I’m so sorry, I panicked. ' },
  { id: 'charming', trait: 'Charming', alibi: 'For you, detective, anything. At {t} I was {did}. I wish I’d had better company.', relation: 'I’m fond of nearly everyone. In this case: ', gossip: 'I’d hate to be indiscreet about {x}. So lean closer. ', nothing: 'Lovely find. Sadly, not one of mine.', deflect: 'Ah. You’ve caught me polishing the truth. Shall we call it a figure of speech?', confess: 'You’re good. You’re very good. All right, the truth. ' },
  { id: 'pedantic', trait: 'Pedantic', alibi: 'At {t} precisely, and I do mean precisely, I was {did}.', relation: 'Let us be accurate about this: ', gossip: 'I deal in facts, and here is one about {x}. ', nothing: 'I fail to see any relevance. Do write that down correctly.', deflect: 'Your evidence is… irregular. I should like to see its paperwork.', confess: 'I must issue a correction to my earlier statement. ' },
  { id: 'grumpy', trait: 'Grumpy', alibi: 'I was {did} at {t}, minding my own business. You should try it.', relation: 'If you must know: ', gossip: 'You’re bothering the wrong person. Bother {x}. ', nothing: 'Never seen it. Are we done?', deflect: 'Bah. Who keeps track of where they were? Nobody honest, that’s who.', confess: 'Oh, for heaven’s sake. Yes, I lied. ' },
  { id: 'dreamy', trait: 'Dreamy', alibi: 'Time is such a soft thing. But at {t}… I was {did}. The light was beautiful.', relation: 'People are like weather, aren’t they. With us: ', gossip: '{x} has a very unsettled aura tonight. ', nothing: 'What a sad little object. It doesn’t know me.', deflect: 'Perhaps I only dreamed I was there. It felt very real.', confess: 'You see right through me, like glass. ' },
  { id: 'competitive', trait: 'Competitive', alibi: 'I was {did} at {t}. Faster than anyone else could have, by the way.', relation: 'Is there a prize for this answer? ', gossip: 'I’d win at being innocent. {x}, on the other hand… ', nothing: 'Nope. Wrong. Zero points for that one.', deflect: 'Lucky shot. That proves nothing. Best of three?', confess: 'All right, you win that round. ' },
  { id: 'gossipy', trait: 'Gossipy', alibi: 'At {t}? I was {did}, which is a shame, because I heard I missed everything!', relation: 'Well, sit down, because: ', gossip: 'You didn’t hear this from me, but {x}! ', nothing: 'Ooh, whose is it? Not mine. But do tell me when you know.', deflect: 'Oh! Well! Who told you that? I mean… it’s complicated. Let’s talk about someone else.', confess: 'Promise it goes no further. Promise? ' },
  { id: 'weary', trait: 'World-weary', alibi: 'Another evening, another question. I was {did} at {t}. It passed, as things do.', relation: 'It hardly matters now, but: ', gossip: 'We all have our reasons. {x} has more than most. ', nothing: 'I have owned many regrets, detective. That isn’t one of them.', deflect: 'So the story has a hole in it. Most of mine do.', confess: 'I’m too tired to keep it up. ' },
];

/** Why an innocent person lied ({where} is where they really were), and the proof. */
export const SECRETS = [
  { admission: 'I was {where}, meeting a matchmaker. I’d rather face a trial than have my family know.', proof: 'Matchmaker’s card', text: 'A matchmaker’s appointment card: “{t}, {where}, {n}. Client extremely shy.” She confirms the whole meeting.' },
  { admission: 'I was {where}, eating the cake meant for tomorrow’s ceremony. All of it. I’m not proud.', proof: 'Trail of crumbs', text: 'Crumbs and an empty cake box {where}. A cleaner walked in on {n} at {t}, mid-slice, and promised to say nothing.' },
  { admission: 'I was {where}, taking a secret dancing lesson. If anyone finds out, the surprise is ruined.', proof: 'Dance teacher’s bill', text: 'A dance teacher’s bill for one lesson, {where}, at {t}. The pupil was {n}, and the teacher has the bruised toes to prove it.' },
  { admission: 'I was {where}, on the phone to a rival employer. I’m leaving, and {o} doesn’t know yet.', proof: 'Operator’s note', text: 'The telephone operator’s note: a long call from {n}, taken {where}, connected at {t}. The operator heard every word about notice periods.' },
  { admission: 'I was {where}, hiding the kitten I’ve been feeding. Pets are strictly forbidden here.', proof: 'Saucer of milk', text: 'A saucer of milk and a very small kitten, {where}. The night cook brought the milk at {t} and found {n} there, whispering to it.' },
  { admission: 'I was {where}, crying over a letter from home. I didn’t want anybody to see.', proof: 'Borrowed handkerchief', text: 'A damp handkerchief belonging to the verger. The verger lent it to {n} {where} at {t} and stayed until the tears stopped.' },
  { admission: 'I was {where}, writing the anonymous poems everyone’s been laughing at. Please don’t tell them.', proof: 'Half a sonnet', text: 'Half a dreadful sonnet, found {where}. The postman witnessed {n} writing it at {t} and was asked for a rhyme for “orange”.' },
];

export const HERRINGS = [
  { title: 'A dropped cufflink', object: 'an engraved cufflink' },
  { title: 'Reading glasses', object: 'a folded pair of reading glasses' },
  { title: 'A silver lighter', object: 'a silver lighter with initials' },
  { title: 'A monogrammed handkerchief', object: 'a monogrammed handkerchief' },
  { title: 'A fountain pen cap', object: 'the cap of a fountain pen' },
  { title: 'A pocket diary', object: 'a slim pocket diary' },
  { title: 'A lost earring', object: 'a single silver earring' },
  { title: 'A calling card', object: 'a personal calling card' },
];

export const TIMING = [
  { title: 'A stopped clock', text: 'A carriage clock in {scene} was knocked to the floor and stopped dead at {t}. That fixes the moment it happened.' },
  { title: 'The alarm log', text: 'The alarm for {scene} records a single interruption, at {t}. It lasted under four minutes.' },
  { title: 'The watchman’s round', text: 'The watchman passed {scene} at {tp} and all was well. A crash at {t} sent him running back, too late.' },
  { title: 'A burnt-down candle', text: 'The candle in {scene} was lit at {tp} and is marked by the hour. It was snuffed out at {t}, just as the deed was done.' },
];
