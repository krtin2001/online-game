import type { Place } from '@/games/mystery-room/types';

/**
 * Each activity comes with its own proof ({n} really was here at {t}) and its
 * own disproof (nobody can have been doing this at {t}). Generated alibis are
 * therefore always checkable, never just flavour.
 */
export const PLACES: Place[] = [
  { id: 'library', name: 'the library', tags: ['house', 'hotel', 'campus'], acts: [
    { did: 'reading by the lamp in the library', spot: 'Library lamp', verify: 'The night porter changed the reading lamp’s bulb at {t} and noted that {n} held the ladder.', refute: 'The library’s only lamp blew its fuse an hour before {t}. The room was pitch black, and nobody could have read a word.' },
    { did: 'in the library hunting for a book on sea birds', spot: 'Borrowing card', verify: 'A borrowing card is stamped {t}, signed by {n} and countersigned by the librarian who fetched the steps.', refute: 'A notice on the library door: closed for fumigation all evening. The seal across the lock was still unbroken at {t}.' },
  ] },
  { id: 'kitchen', name: 'the kitchen', tags: ['house', 'hotel'], acts: [
    { did: 'in the kitchen, begging the cook for a sandwich', spot: 'Cook’s order pad', verify: 'The cook’s pad reads: “{t}, cheese and pickle for {n}, who would not stop talking.”', refute: 'The cook had locked the kitchen and taken the key to a card game. The door wasn’t opened again until long after {t}.' },
    { did: 'in the kitchen, warming milk on the stove', spot: 'Stove tag', verify: 'The scullery maid remembers {n} at the stove at {t}, because the milk boiled over and they both had to mop.', refute: 'A repair tag hangs from the stove: gas disconnected since noon. Nothing could have been warmed on it at {t}.' },
  ] },
  { id: 'conservatory', name: 'the conservatory', tags: ['house', 'hotel', 'museum'], acts: [
    { did: 'in the conservatory, listening to the rain on the glass', spot: 'Misted pane', verify: 'The gardener was sealing a leak in the conservatory at {t} and chatted to {n} the whole time.', refute: 'The weather station shows a bone-dry evening. There was no rain at {t} for anyone to listen to.' },
    { did: 'sketching the orchids in the conservatory', spot: 'Sketchbook page', verify: 'A sketch of the orchids, signed by {n}, shows the conservatory clock’s hands at {t}. The gardener watched it being drawn.', refute: 'The orchids had been moved out to a flower show that morning. There was nothing in the conservatory to sketch at {t}.' },
  ] },
  { id: 'billiard', name: 'the billiard room', tags: ['house', 'hotel'], acts: [
    { did: 'practising trick shots in the billiard room', spot: 'Billiard table', verify: 'The chalk scoreboard has a frame dated {t} between {n} and the butler, who lost and is still sulking.', refute: 'The billiard table has been stripped to bare slate for re-covering since yesterday. No one played a shot at {t}.' },
    { did: 'smoking a quiet pipe in the billiard room', spot: 'Ashtray', verify: 'The footman lit the billiard room fire at {t} and shared a pipe with {n} while it caught.', refute: 'The billiard room ashtrays are spotless, and the dust sheet across the doorway was undisturbed at {t}.' },
  ] },
  { id: 'terrace', name: 'the terrace', tags: ['house', 'hotel', 'museum', 'campus'], acts: [
    { did: 'out on the terrace, looking at the stars', spot: 'Terrace telescope', verify: 'The neighbour’s telescope club logged a visitor on the terrace at {t}: {n}, who asked very good questions about Saturn.', refute: 'Thick fog rolled over the terrace well before {t}. You couldn’t see your own hand, let alone a star.' },
    { did: 'taking a phone call on the terrace', spot: 'Terrace doors', verify: 'A waiter delivered a coat to {n} on the terrace at {t} and had to wait for the call to finish.', refute: 'The terrace doors were bolted from the inside at dusk, and the bolt was still thick with fresh paint at {t}.' },
  ] },
  { id: 'musicroom', name: 'the music room', tags: ['house', 'hotel', 'campus'], acts: [
    { did: 'playing the piano in the music room', spot: 'Piano lid', verify: 'The piano teacher’s lesson book has {n} down for {t}, with the remark “still rushing the slow movement”.', refute: 'The tuner had taken the piano’s hammers away in a box that afternoon. It couldn’t have made a sound at {t}.' },
    { did: 'listening to a record in the music room', spot: 'Gramophone', verify: 'The housekeeper came to complain about the volume at {t} and found {n} conducting with a spoon.', refute: 'The gramophone’s needle was snapped before supper. The housekeeper has the broken half in her apron, and no record played at {t}.' },
  ] },
  { id: 'cellar', name: 'the wine cellar', tags: ['house', 'hotel'], acts: [
    { did: 'choosing a bottle in the wine cellar', spot: 'Cellar ledger', verify: 'The cellar ledger is countersigned by the sommelier: {n}, one bottle, {t}.', refute: 'The cellar flooded to the third step that afternoon. Nobody could have reached the racks at {t} without a boat.' },
    { did: 'counting crates in the wine cellar', spot: 'Cellar key hook', verify: 'The sommelier and {n} finished the crate count together, and both initialled the total at {t}.', refute: 'The only cellar key was on the sommelier’s belt all evening, two miles away. The cellar was locked at {t}.' },
  ] },
  { id: 'garden', name: 'the rose garden', tags: ['house', 'hotel', 'museum'], acts: [
    { did: 'walking the dog in the rose garden', spot: 'Garden gate', verify: 'The gatekeeper held the garden gate for {n} and a very muddy dog at {t}.', refute: 'The dog spent the whole evening asleep under the cook’s chair. It went on no walk at {t}.' },
    { did: 'getting some air in the rose garden', spot: 'Garden path', verify: 'The gardener was rolling the lawn at {t} and lent {n} a lantern.', refute: 'The garden path was raked smooth at dusk. It didn’t have a single footprint on it after {t}.' },
  ] },
  { id: 'gallery', name: 'the long gallery', tags: ['house', 'museum', 'campus'], acts: [
    { did: 'studying the portraits in the long gallery', spot: 'Gallery sign', verify: 'A restorer working late in the long gallery at {t} says {n} asked about every single frame.', refute: 'The portraits were all down for cleaning. At {t} the long gallery was nothing but bare walls and hooks.' },
    { did: 'pacing the long gallery to clear my head', spot: 'Gallery floor', verify: 'The night guard walked two lengths of the long gallery with {n} at {t}, discussing knees.', refute: 'The long gallery floor was freshly varnished and still tacky at {t}. There isn’t a mark on it.' },
  ] },
  { id: 'lobby', name: 'the lobby', tags: ['hotel', 'office', 'museum'], acts: [
    { did: 'waiting for a taxi in the lobby', spot: 'Taxi rank log', verify: 'The doorman wrote down {n}’s taxi request at {t} and stood chatting until it was cancelled.', refute: 'The doorman logged every person who waited in the lobby. The line for {t} reads “empty, blissfully”.' },
    { did: 'reading the papers in the lobby', spot: 'Newspaper stand', verify: 'The lobby camera shows {n} asleep under a newspaper at {t}.', refute: 'The newspaper delivery never arrived that day. The lobby stand was bare at {t}.' },
  ] },
  { id: 'bar', name: 'the bar', tags: ['hotel'], acts: [
    { did: 'nursing a drink at the bar', spot: 'Bar tab', verify: 'A bar tab timed {t}: one ginger fizz, signed by {n}, witnessed by a bartender with an excellent memory.', refute: 'The bar was shut for a private party until midnight. The guest list was checked at the door at {t}, and that name wasn’t on it.' },
    { did: 'playing darts in the bar', spot: 'Dartboard', verify: 'The darts league card has {n} throwing at {t}. Three witnesses, one bruised barman.', refute: 'The dartboard had been taken down after an accident at lunch. No one threw a dart at {t}.' },
  ] },
  { id: 'spa', name: 'the spa', tags: ['hotel'], acts: [
    { did: 'in the steam room at the spa', spot: 'Spa boiler', verify: 'The spa attendant handed {n} a fresh towel at {t} and noted it on the laundry sheet.', refute: 'The boiler log shows the steam room was stone cold from teatime on. There was no steam at {t}.' },
    { did: 'swimming lengths in the spa pool', spot: 'Pool notice', verify: 'The lifeguard timed {n}’s lengths. The stopwatch sheet starts at {t}.', refute: 'The pool was drained for retiling. At {t} it held one ladder and a confused frog.' },
  ] },
  { id: 'laundry', name: 'the laundry room', tags: ['hotel', 'house'], acts: [
    { did: 'getting a stain out of my sleeve in the laundry room', spot: 'Laundry basin', verify: 'The laundress scrubbed the stain herself while {n} waited. Her ticket is stamped {t}.', refute: 'The water to the laundry was cut off for pipe work from supper until morning. Nothing was washed there at {t}.' },
    { did: 'collecting a pressed shirt from the laundry room', spot: 'Laundry tickets', verify: 'Ticket 88, one shirt, collected by {n} at {t}. The laundress remembers the tip.', refute: 'The laundry tickets are numbered, and none was handed in anywhere near {t}. The counter was unstaffed and shuttered.' },
  ] },
  { id: 'boardroom', name: 'the boardroom', tags: ['office'], acts: [
    { did: 'rehearsing my slides in the boardroom', spot: 'Projector', verify: 'The boardroom recorder caught {n} rehearsing at {t}, including the joke, twice.', refute: 'The projector’s bulb had been out for repair for two days. Nobody showed a slide in the boardroom at {t}.' },
    { did: 'on a video call in the boardroom', spot: 'Call log', verify: 'The call log shows {n} on camera in the boardroom at {t} with nine bored witnesses in Oslo.', refute: 'The network log shows the boardroom line was dead from late afternoon. No call was connected at {t}.' },
  ] },
  { id: 'lab', name: 'the lab', tags: ['office', 'campus'], acts: [
    { did: 'checking an experiment in the lab', spot: 'Lab notebook', verify: 'The lab notebook has a reading taken at {t} in {n}’s handwriting, countersigned by the technician.', refute: 'The lab was sealed after a spill. The hazard tape across the door was still intact at {t}.' },
    { did: 'cleaning equipment in the lab', spot: 'Autoclave dial', verify: 'The technician and {n} loaded the autoclave together. Its cycle began at {t}.', refute: 'The equipment was all crated up for a move the day before. There was nothing left in the lab to clean at {t}.' },
  ] },
  { id: 'canteen', name: 'the canteen', tags: ['office', 'campus', 'museum'], acts: [
    { did: 'getting a coffee in the canteen', spot: 'Coffee machine', verify: 'The canteen till has {n}’s card at {t}, and the cashier remembers a long complaint about the foam.', refute: 'The coffee machine’s own counter shows it was switched off, descaling, from before {t} until the next day.' },
    { did: 'eating leftover cake in the canteen', spot: 'Cake stand', verify: 'The cleaner split the last slice of cake with {n} in the canteen at {t}.', refute: 'The cake never arrived. The bakery’s apology note was pinned to the canteen door at {t}.' },
  ] },
  { id: 'carpark', name: 'the car park', tags: ['office', 'campus', 'museum', 'hotel'], acts: [
    { did: 'sitting in my car, listening to the radio', spot: 'Barrier log', verify: 'The parking attendant helped {n} jump-start a flat battery at {t}.', refute: 'The barrier log shows that car left with a cousin at noon. It wasn’t in the car park at {t}.' },
    { did: 'changing a tyre in the car park', spot: 'Tyre jack', verify: 'The parking attendant held the torch while {n} changed the tyre. The log says {t}.', refute: 'All four of the car’s tyres are original and bone dusty. None was changed at {t}.' },
  ] },
  { id: 'archive', name: 'the archive', tags: ['office', 'museum', 'campus'], acts: [
    { did: 'filing papers in the archive', spot: 'Archive register', verify: 'The archivist signed {n} in and out. The register covers {t} without a gap.', refute: 'The archive’s time lock had engaged at five. It couldn’t have been opened by anyone at {t}.' },
    { did: 'looking up old maps in the archive', spot: 'Map drawer', verify: 'The archivist unrolled a map for {n} at {t} and stood guard over it throughout.', refute: 'The maps were on loan to another collection. The map drawers were empty at {t}.' },
  ] },
  { id: 'rooftop', name: 'the rooftop', tags: ['office', 'hotel', 'campus'], acts: [
    { did: 'feeding the pigeons on the rooftop', spot: 'Rooftop hatch', verify: 'The beekeeper was up on the rooftop at {t} and says {n} was being mobbed by pigeons.', refute: 'The rooftop hatch was padlocked for the storm. The padlock’s seal was whole at {t}.' },
    { did: 'watching the fireworks from the rooftop', spot: 'Events poster', verify: 'A photograph of the fireworks, taken from the rooftop at {t}, has {n} grinning in the corner.', refute: 'The fireworks were cancelled for high winds. The sky was empty at {t}.' },
  ] },
  { id: 'workshop', name: 'the workshop', tags: ['museum', 'campus', 'office', 'house'], acts: [
    { did: 'mending a chair in the workshop', spot: 'Glue pot', verify: 'The carpenter clamped the chair while {n} glued. The job sheet is timed {t}.', refute: 'The glue pot is set solid and the chair in question is still in three pieces. Nobody mended it at {t}.' },
    { did: 'sharpening tools in the workshop', spot: 'Grinding wheel', verify: 'The carpenter’s job sheet for {t} lists {n} on the grinding wheel, “sparks everywhere”.', refute: 'The power to the workshop was off all evening. The grinding wheel couldn’t have turned at {t}.' },
  ] },
  { id: 'cloakroom', name: 'the cloakroom', tags: ['museum', 'hotel', 'house', 'campus'], acts: [
    { did: 'arguing over a lost umbrella in the cloakroom', spot: 'Cloakroom book', verify: 'The attendant’s book for {t}: “{n}. Umbrella. Again.”', refute: 'The attendant swears no one came near the counter around {t}. She’d been hoping for a visitor so she could go home.' },
    { did: 'phoning my sister from the cloakroom', spot: 'Cloakroom telephone', verify: 'The switchboard connected {n}’s call from the cloakroom at {t}. The operator listened in, as usual.', refute: 'The cloakroom telephone had been dead since the morning. The switchboard has no call from it at {t}.' },
  ] },
  { id: 'chapel', name: 'the chapel', tags: ['house', 'campus'], acts: [
    { did: 'lighting a candle in the chapel', spot: 'Candle stand', verify: 'The verger lit the candle for {n} at {t} and offered an unasked-for opinion on hymns.', refute: 'The chapel’s candle box hadn’t been opened. Every candle on the stand still had a fresh, unburnt wick after {t}.' },
    { did: 'listening to choir practice in the chapel', spot: 'Choir noticeboard', verify: 'The choirmaster roped {n} into the tenor line at {t}. The rehearsal register agrees.', refute: 'Choir practice was called off: the whole choir had colds. The chapel was silent at {t}.' },
  ] },
  { id: 'boathouse', name: 'the boathouse', tags: ['house', 'campus', 'hotel'], acts: [
    { did: 'oiling the rowlocks in the boathouse', spot: 'Boathouse jetty', verify: 'The ferryman moored at the boathouse at {t} and {n} caught the rope.', refute: 'The jetty to the boathouse had collapsed in the night. No one crossed to it at {t}.' },
    { did: 'fishing off the boathouse steps', spot: 'Fishing rods', verify: 'The ferryman weighed {n}’s one small perch at {t}, and laughed about it.', refute: 'All the fishing rods were away being restrung. The rack in the boathouse was empty at {t}.' },
  ] },
  { id: 'cinema', name: 'the screening room', tags: ['house', 'hotel', 'museum', 'office'], acts: [
    { did: 'watching the film in the screening room', spot: 'Film canister', verify: 'The projectionist sat behind {n} from before {t} and says the crying was audible.', refute: 'The projectionist opened the canister and found the wrong reel. No film was shown at {t}, and the audience went home.' },
    { did: 'fast asleep in the screening room', spot: 'Usher’s torch', verify: 'The usher shone a torch on {n}, snoring in row C, at {t}.', refute: 'The usher checked every row of the screening room at {t} before locking up. All the seats were empty.' },
  ] },
  { id: 'giftshop', name: 'the gift shop', tags: ['museum', 'hotel'], acts: [
    { did: 'buying postcards in the gift shop', spot: 'Shop till', verify: 'The till receipt for {t} lists eleven postcards for {n}, plus one novelty eraser.', refute: 'The gift shop closed early for stocktaking. The till had already been cashed up and sealed by {t}.' },
    { did: 'trying on hats in the gift shop', spot: 'Hat stand', verify: 'The shop assistant talked {n} out of a feathered hat at {t}.', refute: 'The hats were all still boxed in the delivery van at {t}. The hat stand was bare.' },
  ] },
];
