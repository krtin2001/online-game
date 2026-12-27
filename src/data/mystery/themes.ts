import type { Rng } from '@/engines/rng';
import type { PlaceTag } from '@/games/mystery-room/types';

export interface Incident {
  title: string;
  /** Verb phrase: "{n} <deed>". */
  deed: string;
  intro: string;
  how: string[];
}

export interface MysteryTheme {
  id: string;
  label: string;
  tag: PlaceTag;
  venue: (r: Rng) => string;
  scenes: { id: string; name: string }[];
  ownerRole: string;
  roles: string[];
  incidents: ((r: Rng) => Incident)[];
}

const HOUSES = ['Hollowmere', 'Larkspur', 'Thornfield', 'Wisteria', 'Ravenscourt', 'Pennywhistle', 'Marlowe', 'Fallowdene', 'Silverbirch', 'Candlewick', 'Merrow', 'Ambleside'];
const house = (r: Rng) => `${r.pick(HOUSES)} ${r.pick(['Hall', 'Manor', 'House', 'Grange', 'Court'])}`;
const hotel = (r: Rng) => `the ${r.pick(['Grand', 'Hotel', 'Royal', 'Old', 'Imperial'])} ${r.pick(['Belvedere', 'Marguerite', 'Aurelia', 'Splendide', 'Mirabelle', 'Celestine', 'Pavilion', 'Lavinia'])}`;
const firm = (r: Rng) => `${r.pick(['Halcyon', 'Northlight', 'Vermilion', 'Bluebell', 'Quicksilver', 'Papillon', 'Juniper', 'Tangerine'])} ${r.pick(['Robotics', 'Confectionery', 'Perfumes', 'Aerospace', 'Toys', 'Pharmaceuticals', 'Watchmakers'])}`;
const museum = (r: Rng) => `the ${r.pick(['Pemberley', 'Lindqvist', 'Harbour', 'Old Observatory', 'Merriman', 'Seven Bridges', 'Alabaster'])} Museum of ${r.pick(['Curiosities', 'Antiquities', 'the Sea', 'Clocks', 'Lost Things', 'Natural Wonders'])}`;
const college = (r: Rng) => `${r.pick(['St Orsola’s', 'Wrenbridge', 'Ashcombe', 'Kingsmere', 'St Alder’s', 'Foxglove'])} ${r.pick(['College', 'Academy', 'Institute'])}`;

export const THEMES: MysteryTheme[] = [
  { id: 'jewellery', label: 'Missing jewellery', tag: 'house', venue: house, ownerRole: 'host of the evening',
    scenes: [{ id: 'dressing', name: 'the dressing room' }, { id: 'morning', name: 'the morning room' }, { id: 'strongroom', name: 'the strongroom' }],
    roles: ['Society photographer', 'Retired jeweller', 'Opera singer', 'Family solicitor', 'Governess', 'Portrait painter', 'Racing driver', 'Fortune teller', 'Butler', 'Visiting countess'],
    incidents: [
      (r) => { const g = `the ${r.pick(['Halcyon', 'Moonrise', 'Weeping', 'Seventh', 'Midnight', 'Swallowtail'])} ${r.pick(['Sapphire', 'Ruby', 'Opal', 'Emerald', 'Diamond'])}`; return { title: `The Affair of ${g}`, deed: `stole ${g}`, intro: `Forty guests came to {venue} to see ${g}. They were shown an empty velvet cushion instead. {o}, {ownerRole}, has locked the front gates and sent for you.`, how: ['swapped the stone for a paste copy, which cracked when it was dropped', 'hid the jewel inside a hollowed-out candle and planned to carry it out in plain sight', 'lowered it out of the window on a length of ribbon, to be collected later'] }; },
      (r) => { const g = `the ${r.pick(['Fontaine', 'Ashworth', 'Bellamy', 'Orlova', 'Calloway'])} ${r.pick(['pearls', 'tiara', 'choker', 'signet ring', 'moth brooch'])}`; return { title: `The Vanishing of ${g}`, deed: `took ${g}`, intro: `The lights flickered at {venue}, somebody screamed, and ${g} vanished from {scene}. {o}, {ownerRole}, insists nobody has left the house. One of these guests is a thief.`, how: ['cut the lights at the fuse box and used the darkness as cover', 'wore it out of the room, tucked beneath a scarf', 'dropped it into a flower vase and simply walked away'] }; },
    ] },
  { id: 'hotel', label: 'Suspicious hotel', tag: 'hotel', venue: hotel, ownerRole: 'the manager',
    scenes: [{ id: 'suite', name: 'Suite 412' }, { id: 'office', name: 'the manager’s office' }, { id: 'ballroom', name: 'the ballroom' }],
    roles: ['Travelling magician', 'Night receptionist', 'Food critic', 'Honeymooner', 'Lift attendant', 'Retired spy', 'Violinist', 'Salesperson of rare teas', 'Head housekeeper', 'Chess champion'],
    incidents: [
      (r) => { const g = r.pick(['the master keys', 'the guest register', 'the sealed envelope from the safe', 'the only copy of the secret soup recipe']); return { title: r.pick(['No Vacancy for the Truth', 'Trouble on the Fourth Floor', 'Do Not Disturb']), deed: `stole ${g}`, intro: `Rain has flooded the road to {venue}, so nobody can leave. Then ${g} disappeared from {scene}. {o}, {ownerRole}, would like this solved before breakfast.`, how: ['wheeled it out on a room-service trolley, under a silver dome', 'used the dumb waiter to reach the room unseen', 'posed as a cleaner and walked straight past the desk'] }; },
      (r) => { const g = r.pick(['the great chandelier', 'the anniversary cake', 'the hotel’s famous singing fountain', 'the grand piano']); return { title: r.pick(['A Sabotage with Room Service', 'The Uninvited Accident', 'Checkout Is at Midnight']), deed: `sabotaged ${g}`, intro: `An hour before the hundredth-anniversary ball at {venue}, ${g} was ruined. It was no accident. The tools were found in {scene}, and {o}, {ownerRole}, has five hundred guests on the way.`, how: ['loosened the fixings a quarter turn at a time, so it would fail later', 'swapped two labelled bottles in the maintenance cupboard', 'followed an old floor plan to a forgotten service passage'] }; },
    ] },
  { id: 'corporate', label: 'Corporate espionage', tag: 'office', venue: firm, ownerRole: 'the founder',
    scenes: [{ id: 'vault', name: 'the prototype vault' }, { id: 'server', name: 'the server room' }, { id: 'design', name: 'the design studio' }],
    roles: ['Lead engineer', 'Head of marketing', 'Company lawyer', 'Night cleaner', 'Star intern', 'Chief accountant', 'Visiting investor', 'Head of security', 'Product tester', 'Office gardener'],
    incidents: [
      (r) => { const g = `Project ${r.pick(['Nightingale', 'Marzipan', 'Lighthouse', 'Paper Moon', 'Honeycomb', 'Tin Soldier'])}`; return { title: `The ${g.replace('Project ', '')} Leak`, deed: `stole the plans for ${g}`, intro: `Tomorrow {venue} was going to unveil ${g}. Tonight a rival announced the very same thing. {o}, {ownerRole}, traced the leak to {scene} and to a handful of people still in the building.`, how: ['photographed every page with a camera hidden in a stapler', 'sewed the plans into the lining of a coat', 'sent the files out disguised as holiday photographs'] }; },
      (r) => { const g = r.pick(['the only working prototype', 'the secret formula', 'the master blueprint', 'the launch-day countdown key']); return { title: r.pick(['An Inside Job', 'Trade Secrets', 'After Hours']), deed: `removed ${g}`, intro: `At {venue}, ${g} has never left {scene}. Tonight it did. {o}, {ownerRole}, has frozen the lifts and called you instead of the press.`, how: ['borrowed a colleague’s pass and returned it before it was missed', 'packed it in a lunchbox, under a sandwich', 'jammed the door so that it only looked shut'] }; },
    ] },
  { id: 'museum', label: 'Museum theft', tag: 'museum', venue: museum, ownerRole: 'the director',
    scenes: [{ id: 'rotunda', name: 'the rotunda' }, { id: 'egypt', name: 'the Egyptian room' }, { id: 'vaults', name: 'the lower vault' }],
    roles: ['Assistant curator', 'Night guard', 'Art restorer', 'Tour guide', 'Wealthy patron', 'Visiting professor', 'Taxidermist', 'Auctioneer', 'Archaeologist', 'Museum illustrator'],
    incidents: [
      (r) => { const g = `the ${r.pick(['Jade', 'Golden', 'Obsidian', 'Ivory', 'Laughing', 'Clockwork'])} ${r.pick(['Falcon', 'Mask', 'Hare', 'Compass', 'Idol', 'Tortoise'])}`; return { title: `The Theft of ${g}`, deed: `stole ${g}`, intro: `${g[0].toUpperCase() + g.slice(1)} has survived two shipwrecks and a war. It didn’t survive last night’s fundraiser at {venue}. {o}, {ownerRole}, shows you the bare plinth in {scene}.`, how: ['replaced it with a painted plaster copy for just long enough', 'hid inside a sarcophagus until the crowd moved on', 'swapped the exhibit labels to confuse the guards'] }; },
      (r) => { const g = r.pick(['the last map of Atlantis', 'a letter in a dead queen’s hand', 'the dinosaur’s smallest bone', 'the astronomer’s star chart']); return { title: r.pick(['The Empty Case', 'Please Do Not Touch', 'A Gap in the Collection']), deed: `stole ${g}`, intro: `A schoolchild noticed first: a neat rectangle in the dust where ${g} should have been. {o}, {ownerRole} of {venue}, has kept back everyone who was near {scene}.`, how: ['lifted the glass with two suction cups and put it back without a scratch', 'slid it into a rolled-up poster', 'walked out with it behind a clipboard and a confident expression'] }; },
    ] },
  { id: 'documents', label: 'Missing documents', tag: 'campus', venue: college, ownerRole: 'the head of the college',
    scenes: [{ id: 'study', name: 'the principal’s study' }, { id: 'registry', name: 'the registry' }, { id: 'bell', name: 'the bell tower office' }],
    roles: ['Professor of Greek', 'Doctoral student', 'College porter', 'Bursar', 'Visiting diplomat', 'Rowing captain', 'Poet in residence', 'Rare-books dealer', 'Botany lecturer', 'College cook'],
    incidents: [
      (r) => { const g = r.pick(['the final examination papers', 'the founder’s lost will', 'the signed treaty', 'the last chapter of a famous manuscript', 'the college’s royal charter']); return { title: r.pick(['The Missing Pages', 'A Matter of Record', 'Signed, Sealed, Stolen']), deed: `stole ${g}`, intro: `At {venue}, ${g} should have been safe in {scene}. The drawer is still locked. It’s also empty. {o}, {ownerRole}, has until morning before the world finds out.`, how: ['folded the papers into a hymn book', 'copied the key in a bar of soap days before', 'swapped the folder for one full of blank paper'] }; },
      (r) => { const g = r.pick(['the scholarship list', 'the secret ballot', 'the peace accord', 'the medical research records']); return { title: r.pick(['The Forged Page', 'Ink and Lies', 'Tampering at Midnight']), deed: `altered ${g}`, intro: `One page in ${g} has been changed. It’s beautifully done, and it would have ruined someone. {o}, {ownerRole} of {venue}, knows only that it happened in {scene}.`, how: ['steamed the seal open over a teapot', 'practised the signature for weeks on napkins', 'aged the new page with cold tea'] }; },
    ] },
  { id: 'mansion', label: 'Mansion mystery', tag: 'house', venue: house, ownerRole: 'head of the family',
    scenes: [{ id: 'observatory', name: 'the observatory' }, { id: 'glasshouse', name: 'the glasshouse' }, { id: 'nursery', name: 'the old nursery' }],
    roles: ['Estranged nephew’s tutor', 'Family doctor', 'Head gardener', 'Ghost hunter', 'Second cousin', 'Biographer', 'Housekeeper', 'Clock mender', 'Beekeeper', 'Stage actor'],
    incidents: [
      (r) => { const g = r.pick(['the family portrait', 'the prize black orchid', 'the hundred-year-old wedding dress', 'the music box that never stops']); return { title: r.pick(['Spite at the Manor', 'A Most Deliberate Ruin', 'The House Remembers']), deed: `destroyed ${g}`, intro: `Nobody at {venue} heard a thing, but ${g} lies in ruins in {scene}. {o}, {ownerRole}, says it was worth nothing. The shaking hands suggest otherwise.`, how: ['staged it to look like the work of the family ghost', 'used garden shears wrapped in a towel to muffle the sound', 'set a slow drip of acid and left before it took hold'] }; },
      (r) => { const g = r.pick(['the real will', 'the diary of the first owner', 'the key to the sealed wing', 'the deed to the estate']); return { title: r.pick(['The Sealed Wing', 'Where There’s a Will', 'Under the Floorboards']), deed: `hid ${g}`, intro: `The family gathered at {venue} for a reading. But ${g} had gone from {scene}. {o}, {ownerRole}, looks round the table and says, “One of you is lying to me.”`, how: ['pushed it behind a loose brick in the chimney', 'sewed it into the stuffing of a toy bear', 'slipped it into a stranger’s suitcase'] }; },
    ] },
  { id: 'disappearance', label: 'Strange disappearance', tag: 'hotel', venue: hotel, ownerRole: 'organiser of the event',
    scenes: [{ id: 'backstage', name: 'the backstage corridor' }, { id: 'tower', name: 'the tower room' }, { id: 'winter', name: 'the winter garden' }],
    roles: ['Understudy', 'Stage manager', 'Hypnotist', 'Rival contestant', 'Theatre critic', 'Costume maker', 'Personal assistant', 'Ventriloquist', 'Biographer', 'Old flame'],
    incidents: [
      (r) => { const g = r.pick(['Admiral Biscuit, the talking parrot', 'Duchess, the prize-winning poodle', 'Marzipan, the fortune-telling cat', 'Lord Nibbles, the world’s cleverest rabbit']); const short = g.split(',')[0]; return { title: `Where Is ${short}?`, deed: `smuggled ${short} away`, intro: `${g}, was due on stage at {venue} tonight. The travelling case in {scene} is open and still warm. {o}, {ownerRole}, wants ${short} back safe, and wants to know who did this.`, how: ['laid a trail of ginger biscuits to a waiting hatbox', 'used a wind-up decoy to buy ten minutes', 'carried the case out under a pile of costumes'] }; },
      (r) => { const g = r.pick(['the celebrated pianist', 'the reigning chess grandmaster', 'the Great Valentini, illusionist', 'the famous novelist']); return { title: r.pick(['The Empty Chair', 'Gone Before the Curtain', 'Last Seen Smiling']), deed: `lured ${g} into a locked storeroom`, intro: `Ten minutes before the show at {venue}, ${g} vanished from {scene}. You found the missing star an hour later, unharmed and furious in a locked storeroom. {o}, {ownerRole}, wants to know who turned the key.`, how: ['forged a note from an old friend', 'swapped the signs on two doors', 'faked an urgent telephone call'] }; },
    ] },
  { id: 'identity', label: 'Secret identity', tag: 'museum', venue: museum, ownerRole: 'the host',
    scenes: [{ id: 'maproom', name: 'the map room' }, { id: 'sculpture', name: 'the sculpture hall' }, { id: 'print', name: 'the print room' }],
    roles: ['Newly found heir', 'Antiques expert', 'Foreign correspondent', 'Explorer', 'Celebrated chef', 'War hero', 'Philanthropist', 'Celebrity pianist', 'Mountaineer', 'Handwriting expert'],
    incidents: [
      (r) => { const g = r.pick(['the Magpie', 'the Grey Fox', 'the Paper Prince', 'Madame Nobody', 'the Chameleon']); return { title: `Unmasking ${g}`, deed: `is ${g}, and left the calling card`, intro: `${g[0].toUpperCase() + g.slice(1)} is a legendary forger whose face nobody knows. Tonight a calling card appeared in {scene} at {venue}, still warm. {o}, {ownerRole}, has realised that one of these guests isn’t who they say they are.`, how: ['had been living under a borrowed name for eleven years', 'learned an entire life story by heart from a stolen diary', 'wore the same disguise so long that it became a habit'] }; },
      (r) => { const g = r.pick(['the anonymous critic “Vinegar”', 'the ghostwriter known as “Echo”', 'the undercover agent “Teacup”']); return { title: r.pick(['One of Us Is Someone Else', 'The Name on the Envelope', 'A Face in the Crowd']), deed: `is ${g}, and planted the coded message`, intro: `A coded message was planted in {scene} during tonight’s party at {venue}. It’s signed by ${g}. {o}, {ownerRole}, has kept every guest who could have done it. Someone has been pretending all night.`, how: ['wrote the message in lemon juice between the lines of a menu', 'practised a false accent for months', 'kept a second wallet with a second name'] }; },
    ] },
];
