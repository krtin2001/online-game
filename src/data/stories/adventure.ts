import type { World } from '@/games/endless-story/types';

export const adventure: World = {
  genre: 'adventure',
  titles: ['The Drowned City of Ys', 'Below the Ninth Wave', 'The Last Voyage of the Turnip', 'Salt and Brass'],
  cast: {
    A: { jobs: ['ship’s engineer', 'retired smuggler', 'disgraced archaeologist', 'sponge diver'], quirks: ['a spanner used mainly for pointing', 'a lucky tin of sardines', 'a sunburn in the shape of goggles'] },
    B: { jobs: ['millionaire', 'rival explorer', 'museum director', 'admiral of a very small navy'], quirks: ['a white suit that never gets wet', 'a cane with a compass in it', 'a camera crew of one'] },
    X: { jobs: ['old fisherman', 'radio operator', 'stowaway', 'ship’s cook'], quirks: ['a bottle with something moving in it', 'a chart tattooed on one arm', 'songs that nobody else knows'] },
  },
  truths: ['sponsor', 'living', 'lostexplorer'],
  openings: [
    { id: 'a-boat', text: (c) => `The boat’s called the *Turnip*. It leaks, it lists, and it’s the only one you could afford. Your captain’s hat is second-hand. So’s your map.\n\nBut the map shows the drowned city of Ys, and at four this morning your homemade sonar went *ping*, and then *ping ping ping*, like a cash register.\n\n“That’s either a city,” says ${c.A.name}, your ${c.A.job}, holding ${c.A.quirk}, “or a very organised whale.”`,
      choices: [
        ['Dive now, before anyone else comes', 'The light goes green, then blue, then something without a name. And out of the dark comes a tower, a street, an *avenue*, with stone lamps along it as if somebody might still be walking home.', { nerve: 1, set: ['firstdive'] }],
        ['Send down the camera first', (c) => `The picture’s grainy: weed, a wall, an arch. Then something that isn’t a fish looks into the lens, reaches out and *gently turns the camera round*. “Right,” says ${c.A.first}, after some time. “Not a whale.”`, { wit: 1, set: ['camera'] }],
        ['Radio for backup', (c) => `It’s answered at once, by the wrong person. “How *thrilling*,” says a voice like cold soup. “Stay exactly where you are. This is ${c.B.name}. I’m so glad you’ve found my city.”`, { heart: 1, set: ['radioed'] }],
      ] },
    { id: 'a-letter', text: () => `The parcel’s forty years late. Inside it there’s a brass diving helmet, a tin of peppermints and a letter from your grandmother, who vanished at sea before you were born.\n\n*“Dear whoever you turned out to be,”* it says. *“I’ve found it. I shan’t be coming home, but it’s not for the reason they’ll tell you. Bring the helmet. Bring peppermints. Don’t bring a man in a white suit.”*\n\nThere’s a knock on the door. Through the glass you can see a white sleeve.`,
      choices: [
        ['Out of the back window', (c) => `You land in a skip. You’re helped out of it by ${c.A.name}, a ${c.A.job} with ${c.A.quirk}, who looks from the helmet to you and sighs. “You’ve got her chin,” ${c.A.sub} ${c.A.v('says', 'say')}. “I’ve got a boat.”`, { nerve: 1, A: 1, set: ['helmet'] }],
        ['Answer the door, hide the helmet', (c) => `${c.B.name}, a ${c.B.job}, admires your curtains and offers you a preposterous amount of money for “any old family junk”. You say you’ll look. You pack in nine minutes.`, { wit: 1, set: ['helmet', 'offer'] }],
        ['Put the helmet on', 'It smells of peppermint and rust. When you breathe in, you hear waves, and then, very faintly, someone humming the song your mother used to hum when she was washing up.', { heart: 1, set: ['helmet', 'humming'] }],
      ] },
  ],
  events: [
    { id: 'a-gate', text: (c) => `The city gate is forty feet of bronze, and it isn’t rusted. That’s the first wrong thing. The second is that it’s been *polished*.\n\nThere are three handles, shaped like a fish, a hand and a flame.${c.has('helmet') ? ' Scratched on the inside of your helmet, just at eye level, you notice a tiny drawing of a hand.' : ''}`,
      choices: [
        ['Pull the hand', 'It’s warm. The gate swings open without a sound, and all along the avenue the stone lamps come on, one after another, as if you’d been expected for supper.', { heart: 1, set: ['lamps'] }],
        ['Pull the flame', (c) => `Something roars. A jet of boiling water takes the paint off the *Turnip*’s only good side. “I *liked* that side,” says ${c.A.first} over the radio. But the gate’s open.`, { nerve: 1, set: ['scalded'] }],
        ['Study it for an hour first', 'It’s a greeting, not a lock. The fish says *who are you?* The flame says *go away*. The hand says *come in*. You’d have felt such an idiot.', { wit: 1, set: ['lamps', 'reads'] }],
      ] },
    { id: 'a-rival', text: (c) => `A shadow slides over the water: a yacht the size of a cathedral. ${c.B.name} is standing at the rail with ${c.B.quirk}, waving.\n\n“You found it with a *turnip*,” calls ${c.B.first}. “I’ve got four submarines and a chef. Shall we be civilised? Join me. Half the credit, half the gold and a hot shower.”`,
      choices: [
        ['Accept (and keep your eyes open)', (c) => `The shower’s magnificent. Behind the towels there’s a locked door marked DEMOLITION. ${c.truth === 'sponsor' ? 'You count two hundred red sticks through the keyhole.' : 'It’s empty, but it hasn’t been empty for long.'} The soap smells of lies.`, { wit: 1, set: ['aboard', 'demolition'] }],
        ['Refuse, rudely', (c) => `What you say about the white suit can’t be repeated. ${c.A.first} repeats it, with great joy, for the rest of the week.`, { nerve: 1, A: 1, set: ['rude'] }],
        ['Challenge them to a race', (c) => `${c.B.first}’s eyes light up. For one second you’re looking at a ten-year-old. “First one to the great dome,” ${c.B.sub} ${c.B.v('says', 'say')}. “*No submarines*.” Oh, you think. That one’s only bored.`, { heart: 1, B: 2, set: ['race'] }],
      ] },
    { id: 'a-song', text: (c) => `Night watch. ${c.X.name} is awake too, with ${c.X.quirk}. The sea’s as flat as a plate. Then, from underneath, comes singing. Hundreds of voices, very slow.\n\n“My gran told me about that,” says ${c.X.first}. “She said: if they sing, sing back. If they *stop*, row.”`,
      choices: [
        ['Sing back', (c) => c.has('humming') ? 'You hum the only thing you can think of, your mother’s washing-up song. There’s a silence. Then all the voices together, joyfully, pick up the second verse.' : 'You know all of one shanty, and it’s filthy. You sing it anyway. There’s a silence. Then a sound comes up through the hull that can only be called giggling.', { heart: 1, X: 1, set: ['sang'] }],
        ['Record it', 'Played back at double speed, it’s not a song. It’s a list of names. You listen to it three times before you hear your own.', { wit: 1, set: ['names'] }],
        ['Row', (c) => `You row until your hands bleed. In the morning you’re in the very same place. “Told you they’d stop,” says ${c.X.first}, and hands you some tea.`, { nerve: 1, X: 1 }],
      ] },
    { id: 'a-squid', text: (c) => `The squid isn’t in any book. It’s wrapped itself round the *Turnip* with what you can only describe as affection, and the hull’s starting to complain.\n\n“I’ve got a harpoon,” calls ${c.A.first}, “a tin of sardines and an accordion. *Choose*.”`,
      choices: [
        ['Harpoon', (c) => `It lets go. It also takes the propeller, the anchor and ${c.A.first}’s left boot. You drift for a day. You feel worse about it than you’d expected to.`, { nerve: 1, set: ['harpooned'] }],
        ['Sardines', 'One eye the size of a dustbin lid looks at the tin, then at you. It eats them singly, like chocolates. After that it follows you about. You name it Gladys.', { heart: 1, set: ['gladys'] }],
        ['Accordion', (c) => `It listens to four bars of “The Drunken Sailor”, changes colour nine times and leaves. ${c.A.first} is hurt. “Everyone’s a critic,” ${c.A.sub} ${c.A.v('says', 'say')}.`, { wit: 1, A: 1, set: ['accordion'] }],
      ] },
    { id: 'a-library', text: (c) => `Beneath the great dome there’s air. Stale, sweet, impossible air. You take off your helmet in a library with a fountain in the middle, and the books are dry.\n\nOne of them is lying open on a table. ${c.truth === 'lostexplorer' ? 'Next to it there’s a pair of reading glasses, and a peppermint, half sucked.' : c.truth === 'living' ? 'The ink on the page is still wet.' : 'Next to it there’s a modern surveyor’s mark in red paint, and an arrow, and the word HERE.'}`,
      choices: [
        ['Read the open page', 'It’s a history of the city. The last line says: *“They came down in a vessel named for a vegetable, and we didn’t know what to make of them.”*', { wit: 1, set: ['history'] }],
        ['Take one book for proof', 'You choose a small one. The moment that it leaves the shelf, every lamp in the library dims, very slightly, like a face falling. You put it in your bag. It’s heavier than it ought to be.', { nerve: 1, set: ['tookbook'] }],
        ['Take nothing. Leave a peppermint', 'You put it on the table, next to the book. You feel silly. When you glance back from the door, it’s gone.', { heart: 1, set: ['peppermint'] }],
      ] },
    { id: 'a-air', text: (c) => `Forty metres down, your air line snags. ${c.A.first}’s snags with it. There’s one good tank between you, and it’s reading four minutes. The surface is six away.\n\n${c.A.first} looks at the gauge, looks at you, and starts to unbuckle ${c.A.pos} own mask. “Don’t argue,” ${c.A.sub} ${c.A.v('signals', 'signal')}. “I’m older.”`,
      choices: [
        ['Argue', (c) => `You share: one breath each, eyes locked, all the way up. It’s impossible by about a minute. You do it anyway. On deck neither of you can speak, so ${c.A.first} just holds on to your collar for a while.`, { heart: 1, A: 2, set: ['shared'] }],
        ['Look for another way', 'There’s a stone archway with bubbles trickling out of the top. A pocket. Somebody’s carved a bench in it. Somebody’s carved, above the bench, in nine languages: *REST A MOMENT.*', { wit: 1, A: 1, set: ['pocket'] }],
        ['Cut the line and kick', (c) => `You grab ${c.A.first} by the harness and swim like something chased. Everything goes red, then black, then *air*. “Never,” croaks ${c.A.first}, “do that again. Thank you. *Never*.”`, { nerve: 2, A: 1, set: ['kicked'] }],
      ] },
  ],
  twists: {
    sponsor: { id: 'a-t-sponsor', text: (c) => `The charges are everywhere: under the dome, along the avenue, taped to the lamps.\n\n${c.B.first} doesn’t even pretend. “There’s a gas field under it worth nine billion,” ${c.B.sub} ${c.B.v('says', 'say')}. “An undiscovered city isn’t protected by any law. A *discovered* one is. You see my difficulty.” A glance at the watch. “You were never meant to actually *find* it. I only funded you because you had the worst boat in the harbour.”`,
      choices: [
        ['“How long have we got?”', 'Two hours, it turns out. You’ve planned birthday parties in less. You start counting charges, and lamps, and friends.', { wit: 1, set: ['counted'] }],
        ['Hit them', (c) => `It’s a very good punch. It ruins the suit. ${c.B.first} sits down in a puddle for what may be the first time in ${c.B.pos} life. It solves absolutely nothing, and you’d do it again.`, { nerve: 2, set: ['punched'] }],
        ['Get it all on camera', (c) => c.has('camera') ? 'Your little camera, the one that got turned round, has been blinking away on your belt the whole time. Its red light’s on. *Oh*, you think. *Good.*' : `The radio at your belt’s been switched to broadcast since breakfast. You know this, because ${c.X.first} now says, over it, “Did you all get that?” and nine other boats say yes.`, { wit: 2, set: ['evidence'] }],
      ] },
    living: { id: 'a-t-living', text: () => `They come out when the lamps are at their brightest: shy, tall, silver-skinned, in clothes that move like weed. A child hides behind somebody’s knees. The city was never lost. It moved out.\n\n“We went below because the world above was getting loud,” says one of them, choosing each word as if it were breakable. “We always said we’d go back up when it was quieter.” A hopeful pause. “*Is* it quieter?”`,
      choices: [
        ['Tell them the truth', 'You think about cars. You think about phones. “No,” you say. “It’s so much louder. But some of the noise is music.” They talk about that among themselves for a long time.', { heart: 1, set: ['truthful'] }],
        ['Ask how they’ve stayed hidden', 'They show you. It’s mostly the squid. There’s a rota.', { wit: 1, set: ['rota'] }],
        ['Kneel down and say hello to the child', 'The child looks at you with eyes like two moons, holds out a closed fist and drops something into your hand: a button, blue plastic, off somebody’s cardigan. It’s clearly a great treasure.', { heart: 2, set: ['button'] }],
      ] },
    lostexplorer: { id: 'a-t-lost', text: (c) => `At the end of the last corridor there’s a door with a doormat. You knock, since there’s a knocker.\n\nShe’s about eighty, in a jumper made of something that used to be a sail. She looks at you for a long while. She’s got your chin.\n\n“Did you bring the peppermints?” says your grandmother.\n\n${c.has('helmet') ? 'You hold out the tin. Her hands are shaking.' : 'You didn’t. She laughs till she has to lean on the door. “Forty years,” she says, “and *nobody* reads the letter.”'}`,
      choices: [
        ['Hug her', 'She’s smaller than she was in the photographs. She smells of salt and ink. “Oh,” she says, into your shoulder. “You’re *warm*. I’d forgotten people were warm.”', { heart: 2, set: ['hugged'] }],
        ['“Why didn’t you come *home*?”', '“Because somebody has to turn the pumps,” she says simply. “Every six hours. If I’d left, it would all have gone. I kept meaning to find a replacement.” There’s an awkward silence.', { nerve: 1, set: ['pumps'] }],
        ['Ask to see what she’s found', 'Four decades of notebooks. She talks for six hours without stopping, and she’s *brilliant*, and you understand where you got it from: all of it, the bad boat and the worse ideas.', { wit: 1, set: ['notebooks'] }],
      ] },
  },
  crises: {
    sponsor: { id: 'a-c-sponsor', text: (c) => `Nine minutes. One detonator, in ${c.B.first}’s hand, on the bridge of a yacht the size of a cathedral. One turnip.\n\n“You haven’t *got* anything,” calls ${c.B.first}. ${c.A.first} looks at you. You look at the throttle. It’s been a good boat.`,
      choices: [
        ['Ram the yacht', '“*Brace!*” The *Turnip* goes in at eleven knots, which is three more than she’s ever done in her life.', { nerve: 2, end: 'turnip' }],
        ['Whistle for Gladys', 'You put two fingers in your mouth. For a moment nothing happens. Then the sea stands up.', { heart: 1, end: 'gladysend' }, (c) => c.has('gladys')],
        ['Play them the recording', (c) => `You hold up the radio, and ${c.B.first} hears ${c.B.pos} own voice coming back from every ship for sixty miles.`, { wit: 1, end: (c) => (c.has('evidence') ? 'broadcast' : 'turnip') }],
        ['Say, “You wanted to race. You were *happy*.”', (c) => `${c.B.first}’s thumb stops moving.`, { heart: 1, end: (c) => (c.trust('B') >= 2 ? 'racers' : 'turnip') }],
      ] },
    living: { id: 'a-c-living', text: (c) => `${c.B.first}’s submarines will be here in an hour. The silver people are standing in the square with their children and their books. They won’t fight. They’ve forgotten how, on purpose.\n\n“You found us,” says the one who chooses words so carefully. “So you must tell us. Do we hide, or are we found?”`,
      choices: [
        ['“Hide. I’ll say it was a whale.”', 'You’ll be a laughing stock for ever. You think it over for about a second and a half.', { heart: 1, end: (c) => (c.stat('heart') >= 3 || c.has('sang') ? 'whale' : 'whaletwo') }],
        ['“Be found, but by the right people first.”', (c) => `You ring everybody you’ve ever trusted. It’s eleven people. ${c.X.first} knows a fisherman, who knows a judge.`, { wit: 1, end: 'embassy' }],
        ['“Can I stay?”', 'You hadn’t known you were going to say it. The child with the button takes hold of your sleeve, as though that settled the matter.', { heart: 1, end: 'stayed' }, (c) => c.has('button') || c.has('peppermint') || c.has('lamps')],
      ] },
    lostexplorer: { id: 'a-c-lost', text: () => `The pumps are failing. They’ve been failing for years, and she’s been too proud to write it down. Water’s coming in under the doormat.\n\n“Off you go, then,” says your grandmother briskly, not looking at you. “One of us has to stay and hold the valve, and I’m halfway through a chapter.”\n\nAbove you, tiny and hopeless, the *Turnip* blows her horn.`,
      choices: [
        ['Carry her out', 'She’s furious. She’s also about as heavy as a coat. You go up through the dark with one arm round her and a bag of notebooks in your teeth.', { nerve: 1, end: (c) => (c.has('shared') || c.has('kicked') || c.trust('A') >= 2 ? 'granny' : 'notebooksend') }],
        ['Mend the pumps, together', (c) => `“Pass me that,” you say, and she does, and ${c.A.first} is suddenly there with ${c.A.quirk}, and nobody says one unnecessary word for three hours.`, { wit: 1, end: (c) => (c.stat('wit') >= 2 ? 'pumpsend' : 'notebooksend') }],
        ['Take her place at the valve', 'You put your hands over hers. “You’ve done forty years,” you say. “Go and have a hot bath.”', { heart: 2, end: 'keeper' }],
      ] },
  },
  endings: {
    turnip: { title: 'The Last Voyage of the Turnip', tone: 'bittersweet', text: (c) => `She folds up like a paper hat, and she takes the yacht’s whole front end with her. The detonator goes over the side with a small, silly plop.\n\nThe city’s safe. You float among the wreckage on half a door, with ${c.A.first} on the other half. “She was a terrible boat,” says ${c.A.first}, and takes off ${c.A.pos} hat. You can both see lamps, far below, all going out and on again, once, together.` },
    gladysend: { title: 'Gladys', tone: 'bright', text: (c) => `She’s much bigger than you’d thought. You’d only ever met one *end* of her. She picks up the yacht as you’d pick up a kitten, turns it round, and points it at the horizon.\n\n${c.B.first}’s last words are drowned by something that sounds a lot like purring. It costs you eleven tins of sardines a week for the rest of your life. It’s the best money you’ve ever spent.` },
    broadcast: { title: 'All Frequencies', tone: 'bright', text: () => `By sunset there are sixty boats in a ring: trawlers, dinghies, a pedalo. By morning there’s a law.\n\nYs is the best protected stretch of water in the world, and there’s a small brass plate on the gate, with the finder’s name on it. They asked what you’d like engraved. It says: *Found by a Turnip*.` },
    racers: { title: 'First to the Dome', tone: 'strange', text: (c) => `It takes a very long minute. Then ${c.B.first} takes the battery out of the detonator, and looks at it, and throws it in the sea.\n\n“I never found anything myself,” ${c.B.sub} ${c.B.v('says', 'say')}. “I’ve only ever *bought* it.” You race to the dome at noon, no submarines. ${c.B.first} wins by a yard and cries. The suit’s ruined. It suits ${c.B.obj} much better.` },
    whale: { title: 'A Very Organised Whale', tone: 'bright', text: (c) => `“Whale,” you tell the submarines, and the papers, and the Royal Society, who laugh for a full four minutes.\n\nYou never do get the medal. But every year on the same night, you and ${c.A.first} row out to nowhere in particular and turn off the engine. And they sing, hundreds of them, and then they stop, politely, and wait for you to do the filthy one.` },
    whaletwo: { title: 'Rowing Home', tone: 'bittersweet', text: () => `They believe you. By the time the submarines get there, there’s only sand and a few strange stones. Even you begin to wonder.\n\nYou’ve nothing to show for it, no gold, no photographs. But ages later you find a blue plastic button in the toe of your diving boot. You certainly never put it there. You sew it on to your best coat.` },
    embassy: { title: 'The Quiet Embassy', tone: 'bright', text: (c) => `When ${c.B.first}’s submarines come over the ridge, there’s a boat already there, with a flag, two judges, somebody’s mum and a string quartet. It’s very hard to be menacing at a string quartet.\n\nThe silver people come up on the first still evening. They bring one book. They listen to the traffic for a long time. “You were right,” says the careful one, at last. “*Some* of it is.”` },
    stayed: { title: 'Down Among the Lamps', tone: 'strange', text: (c) => `They give you a house on the avenue, with a window. You learn to sleep to the sound of the squid changing shifts.\n\n${c.A.first} comes by on the last Friday of the month and lowers a basket: newspapers, sardines, a jumper. You send up books. You were never lost, you write. You just found somewhere quieter.` },
    granny: { title: 'The Chin', tone: 'bright', text: (c) => `You break the surface into the most enormous sunset. She hasn’t seen one for forty years. She doesn’t say a word until it’s completely over.\n\n“Well,” she says then, holding out a hand to ${c.A.first}. “That’s a *dreadful* boat. What’s she called?” When you tell her, she laughs until the gulls take off. She’s already thinking about the next one.` },
    pumpsend: { title: 'Three Hours, One Spanner', tone: 'bright', text: () => `At ten past four the water stops. At a quarter past, it starts to go *down*. Your grandmother puts her ear to the pipe and shuts her eyes. “Listen to that,” she says. “It’ll go for a hundred years.”\n\nShe locks up. She wipes her feet on the way *out*. On the doormat she leaves a note for whoever’s next: *“Back in a bit. Help yourself to books.”*` },
    notebooksend: { title: 'Forty Years of Notebooks', tone: 'bittersweet', text: (c) => `You don’t get her out. She doesn’t let you. There’s a hatch, and a shove that’s far too strong for eighty, and then there’s light and air and ${c.A.first} hauling you in by the collar.\n\nThe notebooks are published in nine volumes. On the last page of the last one, in shaky pencil: *“They came. They had my chin. Tell them I was never once bored.”*` },
    keeper: { title: 'The Keeper of the Pumps', tone: 'strange', text: (c) => `She argues for an hour and hugs you for longer. She goes up with ${c.A.first}, wearing your coat, and rings you on the radio that same night, from a *bath*. “It’s got *bubbles*,” she says, awestruck.\n\nEvery six hours, you turn the wheel. In between there are ten thousand books. You’ve written a letter, just in case. It starts: *“Dear whoever you turned out to be.”*` },
  },
};
