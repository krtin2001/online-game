import type { World } from '@/games/endless-story/types';

export const comedy: World = {
  genre: 'comedy',
  titles: ['The Accidental Judge', 'A Slight Misunderstanding', 'Best in Show', 'Nobody Panic'],
  cast: {
    A: { jobs: ['festival volunteer', 'vicar', 'local journalist', 'goat owner'], quirks: ['a clipboard with nothing on it', 'a whistle and no idea when to blow it', 'jam on at least one elbow'] },
    B: { jobs: ['reigning champion', 'chair of the parish council', 'celebrity chef', 'wedding planner'], quirks: ['a laminated copy of the rules', 'a rosette the size of a dinner plate', 'an expression like a slapped trifle'] },
    X: { jobs: ['very small girl', 'brass band conductor', 'man who just came to fix the boiler', 'duchess'], quirks: ['a suspicious wheelbarrow', 'binoculars', 'a sausage roll in every pocket'] },
  },
  truths: ['everyonesfaking', 'realjudge', 'goatmayor'],
  openings: [
    { id: 'c-judge', text: (c) => `You only got off the train to use the toilet.\n\nNow there’s a brass band playing at you. There’s bunting. There’s a banner the width of the high street saying WELCOME SIR FINLAY FROTH, WORLD’S GREATEST CAKE JUDGE, and beneath it stands ${c.A.name}, a ${c.A.job} with ${c.A.quirk}, weeping with happiness.\n\n“You’re *early*,” sobs ${c.A.first}. “And you’re so much less terrifying than your photograph!”`,
      choices: [
        ['Go along with it', 'You’ve eaten cake. How hard can it be? “Delighted,” you say, in a voice you’ve never used before, and which you’ll now have to keep up for three days.', { nerve: 1, set: ['voice'] }],
        ['Explain that there’s been a mistake', (c) => `“So *humble*,” breathes ${c.A.first}, writing it down. You explain again, more slowly. The crowd applauds. Somebody faints. You’re given a sash.`, { heart: 1, A: 1, set: ['sash'] }],
        ['Get back on the train', 'The train’s gone. The next one’s on Tuesday. It’s Friday. Somewhere behind you a small voice says, “*He’s testing us.*”', { wit: 1, set: ['tuesday'] }],
      ] },
    { id: 'c-wedding', text: (c) => `It’s a lovely wedding. You’ve had two helpings. You’ve danced with somebody’s nan. It’s only when the microphone’s put into your hand that you look up at the seating plan and see that this is the Pemberton wedding, and you were invited to the *Pemberley* wedding, next door.\n\n“And now,” booms a voice, “a few words from the man we’ve all been waiting for: the groom’s long-lost brother!”\n\nThree hundred faces turn to you. ${c.A.name}, a ${c.A.job} with ${c.A.quirk}, starts the applause.`,
      choices: [
        ['Give the speech of your life', 'You tell them about the time with the canoe. There was never a canoe. By the end, the groom’s in tears. “I *remember* that canoe,” he whispers.', { nerve: 1, set: ['canoe', 'voice'] }],
        ['Fake a coughing fit', (c) => `${c.A.first} thumps you on the back so hard that you spit a prawn into the bride’s grandmother’s hat. There’s an awful silence. Then the grandmother *roars* with laughter and declares you family.`, { wit: 1, A: 1, set: ['prawn'] }],
        ['Tell the truth', '“I’m not the brother,” you announce. There’s a gasp. “*He’s disowning us!*” wails somebody’s aunt. It’s all downhill from there, and it’s got wheels on.', { heart: 1, set: ['disowned'] }],
      ] },
  ],
  events: [
    { id: 'c-goat', text: (c) => `There’s a goat in your room. It’s sitting in the good armchair. It’s wearing a gold chain of office, and it’s eating your trousers with the calm of a creature who’s never once been told no.\n\n“Ah,” says ${c.A.first} from the doorway. “You’ve met Gerald.” ${c.truth === 'goatmayor' ? `${c.A.Sub} ${c.A.v('bows', 'bow')} slightly. To the goat. You decide not to ask.` : 'There’s a pause. “He’s not usually this *forward*.”'}`,
      choices: [
        ['Negotiate for the trousers', 'You offer a scone. Gerald considers it. A deal’s struck. You’ve got one and a half legs back, and a feeling that you’ve been out-bargained.', { wit: 1, set: ['gerald'] }],
        ['Give the goat the room', 'You sleep in the bath. At 3 a.m. a blanket’s dragged in and dropped on your face. You hear hooves, retreating. You’ve made a friend.', { heart: 1, set: ['gerald', 'blanket'] }],
        ['Stare it down', 'Eleven minutes. Neither of you blinks. At last Gerald inclines his head, very slightly, as one gentleman to another. You feel as if you’ve passed some sort of exam.', { nerve: 1, set: ['gerald', 'stared'] }],
      ] },
    { id: 'c-champion', text: (c) => `${c.B.name} corners you by the tea urn, with ${c.B.quirk}.\n\n“I’ve won for nineteen years,” hisses ${c.B.first}. “My Victoria sponge has been called ‘unanswerable’. So I’ll say this once. I know that you’re *not who you say you are*.” A teaspoon’s held to your throat. “And I don’t care. Just give me the rosette.”`,
      choices: [
        ['Agree at once', (c) => `“Wonderful,” says ${c.B.first}, and relaxes, and suddenly looks exhausted. “It’s just that if I lose,” ${c.B.sub} ${c.B.v('adds', 'add')} quietly, “I’m not sure what I’m *for*.” Oh no. Now you feel things.`, { heart: 1, B: 1, set: ['fixed'] }],
        ['Say that you can’t be bought', (c) => `“*Everyone* can be bought,” says ${c.B.first}, and produces a lemon drizzle from inside a coat. You close your eyes. You’re only human. You last nine seconds.`, { nerve: 1, set: ['drizzle'] }],
        ['“I know who YOU are, too.”', (c) => `You don’t. It’s a total bluff. But ${c.B.first} goes the colour of custard. “*Who told you?*” ${c.B.sub} ${c.B.v('whispers', 'whisper')}, and backs into a stack of chairs.`, { wit: 1, B: -1, set: ['bluffed'] }],
      ] },
    { id: 'c-speech', text: (c) => `You’re meant to open the new village hall. Somebody’s given you giant scissors. The ribbon’s in front of you. Behind the ribbon, through the glass doors, you can see ${c.X.first}, a ${c.X.job} with ${c.X.quirk}, shaking ${c.X.pos} head and mouthing one word.\n\nIt’s either “*duck*” or “*don’t*”.`,
      choices: [
        ['Duck', 'A brass band’s worth of bunting, a glitterball and a stuffed pike go over your head and into the mayor’s car. The crowd goes *wild*. “He *knew*,” people whisper. “How did he *know*?”', { wit: 1, X: 1, set: ['legendary'] }],
        ['Don’t', 'You lower the scissors. “No,” you announce. “This hall isn’t ready.” There’s an awed hush. The hall falls down. It goes quite slowly, one wall at a time, like someone sitting on a cushion.', { nerve: 1, X: 1, set: ['legendary', 'hallgone'] }],
        ['Cut the ribbon', 'It *was* a duck. A real one. It had been waiting all day. It comes out through those doors like a feathered cannonball, and you’ll carry the beak mark for life.', { heart: 1, set: ['duck'] }],
      ] },
    { id: 'c-call', text: () => `Your phone rings. It’s the *real* Sir Finlay Froth, or the real long-lost brother, or whoever it is that you’re supposed to be. The voice is muffled and echoing.\n\n“Listen,” it says. “I’m locked in the toilet at Little Wickering station. I’ve been here since *Friday*. Is anybody… have they started without me?”`,
      choices: [
        ['Rescue them', (c) => `You go with a crowbar. The cubicle’s empty. There’s only a moustache on the floor. It’s a false one, still warm. ${c.A.first} pokes it with a biro. “*Curiouser*,” ${c.A.sub} ${c.A.v('says', 'say')}.`, { heart: 1, A: 1, set: ['moustache'] }],
        ['Ask for tips', '“Tap the bottom,” says the voice, warming to it. “Say ‘*hmm*’. Then say ‘*brave*’. You can get through a *whole career* on ‘hmm’ and ‘brave’.” It’s the best advice you’ve ever had.', { wit: 1, set: ['hmmbrave'] }],
        ['Pretend to be a wrong number', '“This is a fish and chip shop,” you say. There’s a pause. “Oh, *lovely*,” says the voice. “Large cod, please. Cubicle two.” You feel you owe it to them. You push it under the door.', { nerve: 1, set: ['cod'] }],
      ] },
    { id: 'c-parade', text: (c) => `Somehow you’re leading the parade. Behind you come the band, the Morris dancers, nine tractors and a float shaped like a lobster. ${c.A.first} blows a whistle, and everyone turns left.\n\nLeft is the river.`,
      choices: [
        ['Keep going with total confidence', 'You walk straight in, up to the neck, waving. *Everybody* follows. By evening it’s being called a tradition. By morning it’s being called *ancient*.', { nerve: 1, set: ['river'] }],
        ['Shout “ABOUT TURN!”', 'The band turns. The Morris men turn. The lobster doesn’t. The lobster’s got a very wide turning circle. The lobster sails majestically out to sea, still waving a claw.', { wit: 1, set: ['lobster'] }],
        [(c) => `Look at ${c.A.first}, and get the giggles`, (c) => `Once you’ve started you can’t stop. ${c.A.first} catches it, then the tubas, then the tractors. Four hundred people are holding each other up. Nobody remembers what the parade was for.`, { heart: 2, A: 2, set: ['giggles'] }],
      ] },
    { id: 'c-kidnap', text: (c) => `You’ve been kidnapped, sort of. There’s a tea towel over your head and a voice says, “Are you comfy?”\n\nThe tea towel comes off. It’s ${c.X.name}, the ${c.X.job}, with ${c.X.quirk}, and about nine others, in a potting shed. “We’re the Resistance,” says ${c.X.first}. “We hate cake.” There’s a murmur. “We *like* cake,” ${c.X.sub} ${c.X.v('admits', 'admit')}. “We hate the *judging*.”`,
      choices: [
        ['Join the Resistance', '“Everybody gets a rosette,” you say, and the shed erupts. You’re sworn in on a Battenberg. You’ve never belonged to anything before. You have to blink a bit.', { heart: 1, X: 2, set: ['resistance'] }],
        ['Escape through the window', 'It’s a very small window. You’re stuck in it for two hours. They bring you tea on both sides. It’s the politest kidnapping in the county’s history.', { nerve: 1, X: 1, set: ['stuck'] }],
        ['Judge the kidnapping', '“Hmm,” you say. You tap the shed. “*Brave*.” They’re thrilled. You score them an eight. They’d been hoping for a seven.', { wit: 1, X: 1, set: ['scored'] }],
      ] },
  ],
  twists: {
    everyonesfaking: { id: 'c-t-faking', text: (c) => `You can’t stand it any more. You climb on to a table, knock over a trifle, and shout, “I’M NOT WHO YOU THINK I AM!”\n\nSilence. A spoon falls.\n\nThen ${c.B.first} slowly takes off ${c.B.pos} rosette. “I’ve never baked a thing in my life,” ${c.B.sub} ${c.B.v('says', 'say')}. “I get them from a man in a van.” “I’m not a real vicar,” says somebody. “I can’t *play* the tuba,” says the tuba. One by one, all over the marquee, moustaches are coming off.\n\n“Hang on,” says ${c.A.first}. “Is *anybody* actually from here?”`,
      choices: [
        ['Ask for a show of hands', 'One hand goes up. It’s the man who came to fix the boiler. “I just didn’t like to say,” he says.', { wit: 1, set: ['boiler'] }],
        ['Start clapping', 'It spreads. It’s the biggest round of applause you’ve ever heard: four hundred frauds, giving themselves a standing ovation, crying with relief.', { heart: 2, set: ['clapped'] }],
        ['Demand to know who started it', (c) => `Everyone looks at everyone. “I came for the *toilet*,” says ${c.B.first} faintly. “Nineteen years ago.”`, { nerve: 1, set: ['toilet'] }],
      ] },
    realjudge: { id: 'c-t-real', text: (c) => `“You can stop now,” says ${c.A.first}.\n\nYou’re behind the marquee, by the bins. ${c.A.first} has taken off ${c.A.pos} hat. Without it ${c.A.sub} ${c.A.v('looks', 'look')} quite different: taller, sharper, and *extraordinarily* like the photograph on the banner.\n\n“It was me,” says ${c.A.first}. “All along. I couldn’t face it: another tent, another nine hundred scones. I haven’t *enjoyed* a cake since 1998. Then you got off that train, and you looked so *hungry*.”`,
      choices: [
        ['“You let me do this for THREE DAYS?”', (c) => `“You were *wonderful*,” says ${c.A.first}. “You told a woman her flapjack tasted like the first day of the holidays. I wrote that down. I’ve been saying ‘crumb structure’ for thirty *years*.”`, { nerve: 1, set: ['cross'] }],
        ['Hand over a slice of cake', (c) => `It’s squashed. It’s been in your pocket. ${c.A.first} takes a bite, stops, and then sits down on a crate. “Oh,” ${c.A.sub} ${c.A.v('says', 'say')}, with ${c.A.pos} mouth full. “*There* it is.”`, { heart: 2, A: 2, set: ['slice'] }],
        ['Swap jobs permanently', (c) => `You shake on it, stickily. ${c.A.first} looks ten years younger. “You’ll need the moustache,” ${c.A.sub} ${c.A.v('says', 'say')}.`, { wit: 1, A: 1, set: ['swapped'] }],
      ] },
    goatmayor: { id: 'c-t-goat', text: (c) => `It’s in the parish records, on vellum. In 1743 the village voted, by a majority of one, to make a goat the mayor. For life. *And his heirs*. Nobody’s ever got round to repealing it.\n\n“So legally,” says ${c.A.first}, very pale, “everything that’s been signed since then has needed Gerald’s hoofprint. The school. The bridge. The *marriages*.”\n\nOutside, a black car’s pulled up. ${c.B.first} is getting into it with a briefcase, a contract and the goat.`,
      choices: [
        ['Read the small print', '“‘The Mayor,’” you read, “‘may name a deputy, by eating of that person’s garment.’” You look down at your trousers. There’s a very long pause. “*Oh*,” says everybody.', { wit: 2, set: ['deputy'] }],
        ['Chase the car', 'You commandeer a tandem. You commandeer a *vicar*. You’ve never gone so fast in half a pair of trousers.', { nerve: 1, set: ['chased'] }],
        ['Shout “GERALD!”', (c) => c.has('gerald') ? 'The car stops. There’s a crunch. A horn, not the car’s sort, comes up through the sunroof.' : 'The car doesn’t stop. But a small furious bleat comes back on the wind, and it sounds like a *vow*.', { heart: 1, set: ['called'] }],
      ] },
  },
  crises: {
    everyonesfaking: { id: 'c-c-faking', text: () => `A coach pulls up. Out get forty people with cameras. They’re from the *Good Village Guide*, and they’ve come to see “England’s most authentic traditional community”.\n\nFour hundred frauds look at you. The tuba’s being held upside down.`,
      choices: [
        ['“Places, everyone.”', 'You’ve never felt so calm. “Vicar: be vaguer. Tubas: just *mime*. And somebody give that goat a pipe.”', { wit: 1, end: (c) => (c.has('voice') || c.has('hmmbrave') || c.stat('wit') >= 2 ? 'authentic' : 'scattered') }],
        ['Tell the coach the truth', '“None of us is from here,” you say. “None of it’s real. We all just got off at the wrong stop and somebody was *nice* to us.”', { heart: 1, end: 'wrongstop' }],
        ['Run', 'All four hundred of you go at once, in every direction. It’s the most honest thing the village has ever done.', { nerve: 1, end: 'scattered' }],
      ] },
    realjudge: { id: 'c-c-real', text: (c) => `The final. One table, one spotlight, one cake left: a lopsided chocolate thing with a thumbprint in it, made by ${c.X.first}. ${c.B.first}’s sponge is beside it, flawless as a marble floor.\n\nEverybody’s watching you. In the front row, under a hat, the greatest cake judge in the world gives you a tiny, terrified thumbs up.`,
      choices: [
        ['Give it to the lopsided one', 'You take a bite. It tastes of flour, panic and somebody trying as hard as they can. “Hmm,” you say, and your voice wobbles. “*Brave*.”', { heart: 1, end: 'thumbprint' }],
        [(c) => `Give it to ${c.B.first}, and mean it`, (c) => `You stop performing and actually taste it. “It’s perfect,” you tell ${c.B.first}, quietly. “It always was. Did nobody ever just *say* so?”`, { heart: 1, end: 'unanswerable' }],
        [(c) => `Call ${c.A.first} up on to the stage`, () => `“There’s someone here,” you say, “who’s *much* better at this than I am.” The hat goes very still.`, { nerve: 1, end: (c) => (c.trust('A') >= 2 || c.has('slice') ? 'twojudges' : 'hatgone') }],
      ] },
    goatmayor: { id: 'c-c-goat', text: (c) => `The town square, noon. ${c.B.first} has a contract that’ll turn the whole village into a car park, a pen, an ink pad, and the only hoof in England that can sign it.\n\n“One little stamp, Your Worship,” coos ${c.B.first}. Gerald looks at the ink pad. Gerald looks at *you*.`,
      choices: [
        ['Offer Gerald the other trouser leg', 'You do it slowly, with dignity, in front of the entire village. There are some things that a person must do in their pants.', { nerve: 1, end: (c) => (c.has('gerald') || c.has('deputy') ? 'deputyend' : 'carpark') }],
        ['Trust him to do the right thing', 'You fold your arms. “Mayor,” you say. “It’s your village.” There’s a silence that they still talk about.', { heart: 1, end: 'ateit' }],
        ['Call a snap election', '“I propose,” you shout, “that the goat faces the *people!*” A roar goes up. Gerald, you can’t help noticing, looks delighted. He’s been waiting two hundred and eighty years for a campaign.', { wit: 1, end: 'landslide' }],
      ] },
  },
  endings: {
    authentic: { title: 'The Most Authentic Village in England', tone: 'bright', text: (c) => `You win. Of course you win. There’s a plaque.\n\n“What moved us most,” says the guide, “was that everyone seemed so *glad* to be there.” You read it aloud in the pub. No one speaks for a bit. “Well,” says ${c.B.first} at last, gruffly, “that bit wasn’t acting.” The train comes on Tuesday. You wave it goodbye.` },
    wrongstop: { title: 'Everybody Off', tone: 'bright', text: () => `The man from the guide lowers his camera. He looks at the bunting, the river, the tubas. “What,” he says slowly, “if somebody wanted to get off at the wrong stop *on purpose*?”\n\nThere’s a sign at the station now: MIND THE GAP. STAY FOR TEA. The population’s up to nine hundred, and not a single one of them meant to come.` },
    scattered: { title: 'A Clean Getaway', tone: 'strange', text: (c) => `By sunset it’s a ghost town, with one goat in it. The guide gives it five stars for “haunting stillness”.\n\nA year to the day later, you’re on a train when you need the toilet. You get off. There’s bunting. There’s ${c.A.first}. There’s ${c.B.first}, and the tuba, and the lobster, all looking slightly sheepish. “We were just *passing*,” says everybody.` },
    thumbprint: { title: 'The Thumbprint', tone: 'bright', text: (c) => `${c.X.first} doesn’t cheer. ${c.X.Sub} just ${c.X.v('stands', 'stand')} there with the rosette, breathing in and out.\n\nIn the front row the greatest cake judge in the world is on ${c.A.pos} feet, clapping till ${c.A.pos} hat falls off. Even ${c.B.first} is clapping. “It *was* brave,” ${c.B.sub} ${c.B.v('mutters', 'mutter')}. Then: “D’you want to know how to stop it leaning?”` },
    unanswerable: { title: 'Unanswerable', tone: 'bittersweet', text: (c) => `Nineteen rosettes, and nobody’d ever said it in a normal voice. ${c.B.first} nods several times, very fast, and has to go and look at some bunting.\n\nIt’s the last year ${c.B.sub} ${c.B.v('enters', 'enter')}. ${c.B.Sub} ${c.B.v('runs', 'run')} the beginners’ class now. There’s a laminated sign on the door. It says: *IT DOESN’T HAVE TO BE PERFECT*. It’s *very* neatly laminated.` },
    twojudges: { title: 'Hmm and Brave', tone: 'bright', text: (c) => `${c.A.first} comes up on to the stage, and takes a forkful, and shuts ${c.A.pos} eyes. The tent holds its breath.\n\n“It tastes,” says the World’s Greatest Cake Judge, “like the first day of the holidays.” You’ve been on tour together ever since. ${c.A.first} does the crumb structure. You do the crying. You’re booked until 2041.` },
    hatgone: { title: 'The Empty Hat', tone: 'bittersweet', text: () => `When the spotlight finds the front row, there’s only a hat on a chair. Pinned to it there’s a note. *“You don’t need me. Tap the bottom. Tell the truth.”*\n\nSo you do, that day and for thirty years afterwards. Now and again, at the back of some rainy tent in the middle of nowhere, there’s a stranger with jam on one elbow, eating a bun and smiling.` },
    deputyend: { title: 'Deputy, by Trouser', tone: 'bright', text: () => `Gerald takes the hem between his teeth. He chews. He *swallows*. A clerk with shaking hands holds the vellum up to the light.\n\n“It’s binding,” he whispers. You’re the deputy mayor. You veto the car park in your pants, to thunderous applause, and nobody’s ever asked you to do anything so easy or so right. There’s a statue. You did ask them to add trousers.` },
    ateit: { title: 'The Mayor Has Spoken', tone: 'bright', text: (c) => `Gerald steps up to the contract. He sniffs it. He looks out over his village: the bridge, the school, all four hundred of his people.\n\nThen he eats it. All nine pages, the pen, the ink pad and ${c.B.first}’s left sleeve. He’s re-elected every year. He’s never made a speech. It’s widely agreed that he’s the best politician in the country.` },
    landslide: { title: 'Landslide', tone: 'strange', text: (c) => `He takes to it like a duck to a village hall. GERALD: HE LISTENS. GERALD: STRONG ON GRASS. There’s a debate. You do your best. He wins it by falling asleep.\n\nIt’s ninety-eight per cent. ${c.B.first} demands a recount and gets a rosette to keep quiet. The new mayor’s first act is to sit in the good armchair. His second is to appoint you. You’ve no idea to what.` },
    carpark: { title: 'Level Two, Bay Nine', tone: 'dark', text: () => `He isn’t interested in the leg. You’re just a stranger in half a pair of trousers. The hoof comes down.\n\nIt’s quite a nice car park, as they go. On level two there’s a bay that’s always empty, though. Somebody’s put an armchair in it. On certain mornings the ticket machine’s been *eaten*, and the people of the village, going by on their way to work, take off their hats.` },
  },
};
