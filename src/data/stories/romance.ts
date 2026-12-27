import type { World } from '@/games/endless-story/types';

export const romance: World = {
  genre: 'romance',
  titles: ['Letters from Gull Street', 'Yours, Almost', 'The Bookshop at Low Tide', 'Return to Sender'],
  cast: {
    A: { jobs: ['lighthouse keeper', 'boat builder', 'baker', 'marine biologist'], quirks: ['paint on both elbows', 'a pencil behind each ear', 'a jumper with a very obvious darn'] },
    B: { jobs: ['estate agent', 'ex', 'town councillor', 'concert promoter'], quirks: ['an alarming number of teeth', 'a scarf that cost more than your car', 'a phone that never stops buzzing'] },
    X: { jobs: ['postmistress', 'harbourmaster', 'retired choir director', 'café owner'], quirks: ['opinions about everything', 'a parrot named Kevin', 'knitting that never gets any longer'] },
  },
  truths: ['penpal', 'leaving', 'matchmaker'],
  openings: [
    { id: 'r-shop', text: (c) => `Your great-aunt has left you a bookshop in a town so small that the train only stops if you ask it to. The bell over the door is broken. The roof has views on the weather. And inside the till, instead of money, there’s an unsigned letter.\n\n*“To whoever sits here next. I come in every Thursday and never buy anything. I’m sorry. It’s not the books I come for.”*\n\nIt’s Thursday. The door opens. It’s ${c.A.name}, a ${c.A.job} with ${c.A.quirk}, dripping with rain.`,
      choices: [
        ['Ask if they’re looking for something', (c) => `“Constantly,” says ${c.A.first}, then goes scarlet. “A book. I meant a book. On… knots.” You haven’t got one on knots. You both look for forty minutes anyway.`, { heart: 1, A: 1, set: ['knots'] }],
        ['Hide the letter and offer a towel', (c) => `${c.A.first} dries off with great seriousness. “Your aunt used to do that,” ${c.A.sub} ${c.A.v('says', 'say')}. “She had a special towel. It said ‘Idiots who forget umbrellas’.” You find it behind the counter.`, { heart: 1, A: 1, set: ['towel'] }],
        ['Read the letter out loud', (c) => `You’re halfway through the second line before you see ${c.A.first}’s face. “I should go,” ${c.A.sub} ${c.A.v('says', 'say')}, walking backwards into the poetry section. Twelve books fall down.`, { nerve: 1, set: ['readaloud'] }],
      ] },
    { id: 'r-lift', text: (c) => `You came to the coast for one weekend, to scatter some ashes, sign some papers and go home. Then the last ferry left without you, the only hotel gave your room away, and it started to rain sideways.\n\nNow you’re sharing a bus shelter with a stranger, a ${c.A.job} with ${c.A.quirk}. Tucked into the timetable frame is an envelope. It’s addressed, in lovely handwriting, to *You, Waiting Here*.\n\n“Go on, then,” says the stranger, who turns out to be called ${c.A.first}. “One of us had better open it.”`,
      choices: [
        ['Open it together', (c) => `*“Talk to the person next to you,”* it says. *“They’re having a worse day than you are, and they’ll never say so.”* You look at each other. ${c.A.first} laughs first. It’s an excellent laugh.`, { heart: 1, A: 1, set: ['shared'] }],
        ['Let the stranger have it', (c) => `${c.A.first} reads it, folds it up, and won’t tell you what it says. But ${c.A.sub} ${c.A.v('offers', 'offer')} you half a sandwich, and doesn’t stop smiling at the rain.`, { heart: 1, A: 1, set: ['secretletter'] }],
        ['Put it back for somebody else', (c) => `“That’s either very kind or very boring,” says ${c.A.first}. “Which is it?” You find that you want, quite badly, to give an interesting answer.`, { wit: 1, set: ['putback'] }],
      ] },
  ],
  events: [
    { id: 'r-post', text: (c) => `The town’s ${c.X.job}, ${c.X.name}, has ${c.X.quirk} and has clearly been waiting for you.\n\n“Another one,” says ${c.X.first}, sliding a cream envelope across. No stamp, no name on the back. *“You laughed at the harbour yesterday,”* it reads. *“I’ve been in a good mood for nineteen hours. I thought you should know that you did that.”*`,
      choices: [
        ['Write back', (c) => `You hand your reply to ${c.X.first}, who takes it as if it were made of glass. “I couldn’t possibly say who it’s for,” ${c.X.sub} ${c.X.v('says', 'say')}, delighted. “But I *do* know.”`, { heart: 1, set: ['wroteback'] }],
        ['Compare the handwriting', (c) => c.truth === 'penpal' ? `You check it against every shopping list and sign in town. By four o’clock you’re staring at a chalked notice about sandbags, and your heart is going like a drum. The same looped G. ${c.A.first} chalked that sign.` : c.truth === 'matchmaker' ? 'You check it against every sign in town. The G is familiar, but not from here. It’s from birthday cards. It’s from *home*. That doesn’t make any sense at all.' : 'You check it against every sign in town. Nothing matches, except a farewell card pinned up in the harbour office, half signed. You can’t see who it’s for.', { wit: 1, set: ['handwriting'] }],
        [(c) => `Beg ${c.X.first} to tell you`, (c) => `“Forty years I’ve kept this town’s secrets,” says ${c.X.first}. A pause. “They’re left-handed. That’s all you’re getting. Oh, I feel *dreadful*.” ${c.X.Sub} ${c.X.v('looks', 'look')} thrilled.`, { X: 1, nerve: 1, set: ['lefthanded'] }],
      ] },
    { id: 'r-storm', text: (c) => `The power fails at dusk. There’s a hammering at the door, and it’s ${c.A.first}, holding a lantern and wearing one boot.\n\n“The *Marigold*’s slipped her mooring,” ${c.A.sub} ${c.A.v('says', 'say')}, out of breath. “I need someone to hold a rope and not panic. I thought of you. I don’t know why. You seem like you’d panic very quietly.”`,
      choices: [
        ['Go', (c) => `You hold the rope. You do panic, very quietly. When it’s over you’re both soaked and shouting with laughter on the quay, and ${c.A.first} has forgotten to let go of your sleeve.`, { nerve: 1, A: 2, set: ['rope'] }],
        ['Go, and bring the whole street', (c) => `You bang on every door in Gull Street. Eleven people in pyjamas save the boat. ${c.A.first} looks at you across the crowd as if you’d just invented fire.`, { wit: 1, A: 1, X: 1, set: ['street'] }],
        ['Admit that you’re afraid of the sea', (c) => `You’ve never told anyone. ${c.A.first} doesn’t laugh. “Then hold the lantern,” ${c.A.sub} ${c.A.v('says', 'say')}. “Where I can see it. That’s the job that matters.” You stand in the rain for an hour, being the light.`, { heart: 2, A: 1, set: ['lantern'] }],
      ] },
    { id: 'r-b', text: (c) => `${c.B.name} has arrived in town with ${c.B.quirk}. ${c.B.job === 'ex' ? 'Your ex. *That* ex.' : `A ${c.B.job}, apparently.`} “Darling,” says ${c.B.first}, kissing the air near your ear. “I’ve come to rescue you. There’s an offer on the building. A big one. You could be back in the city by Friday.”\n\nThrough the window you can see ${c.A.first}, pretending to read a menu upside down.`,
      choices: [
        ['Say you’ll think about it', (c) => `“Smart,” says ${c.B.first}, leaving a contract on the counter. When you look up, the window is empty, and a menu is lying in a puddle.`, { wit: 1, A: -1, B: 1, set: ['contract'] }],
        ['Tear it up', (c) => `You tear it into eight neat pieces. ${c.B.first} watches them fall. “You used to be so sensible,” ${c.B.sub} ${c.B.v('says', 'say')}, with something close to envy.`, { nerve: 1, A: 1, set: ['toreup'] }],
        [(c) => `Invite ${c.A.first} in`, (c) => `You open the door. “This is ${c.A.first},” you say. “Without ${c.A.obj} I’d have drowned, starved or left by now.” ${c.A.first} drops the menu and picks it up the right way round.`, { heart: 1, A: 2, set: ['introduced'] }],
      ] },
    { id: 'r-dance', text: (c) => `The town hall is strung with fishing nets and fairy lights for the Low Tide Dance. The band has three members and four songs. ${c.X.first} is running the raffle like a military campaign.\n\n${c.A.first} is by the door in a clean shirt, talking to nobody, tapping one foot very slightly out of time.`,
      choices: [
        ['Ask for the next dance', (c) => `You’re both terrible. It doesn’t matter at all. In the slow one, ${c.A.first} says, to somewhere above your shoulder, “I’ve been trying to work out how to say something for weeks.” Then the raffle starts, loudly.`, { nerve: 1, A: 2, set: ['danced'] }],
        ['Ask the band to play a fifth song', (c) => `They only know one more. It’s old and slow and, it turns out, ${c.A.first} knows all the words. The whole room goes quiet to listen. ${c.A.Sub} ${c.A.v('sings', 'sing')} the last verse looking straight at you.`, { wit: 1, A: 1, set: ['song'] }],
        ['Go outside for some air', (c) => `The sea’s gone out so far it’s just a line of light. After a minute there are footsteps. ${c.A.first} holds out a paper cup. “I don’t like parties either,” ${c.A.sub} ${c.A.v('says', 'say')}. You stay until the lights go off.`, { heart: 1, A: 1, set: ['lowtide'] }],
      ] },
    { id: 'r-book', text: (c) => `Behind a loose shelf you find a biscuit tin. Inside are forty years of letters, all in different hands, all beginning *“You don’t know me, but…”* Your great-aunt, it seems, ran something out of the back room. A sort of post office for people who were too shy.\n\n${c.truth === 'matchmaker' ? 'The most recent one is dated a week *after* she died.' : 'There’s one with this year’s date on it, unopened. It smells faintly of the sea.'}`,
      choices: [
        ['Read one', (c) => `*“You don’t know me, but you held a door, and I’ve been brave ever since.”* You have to sit down on the ladder for a bit. When ${c.A.first} finds you there, neither of you makes a joke.`, { heart: 1, A: 1, set: ['tin'] }],
        ['Deliver them', () => `It takes you all day. Some of them are decades late. One old man reads his on the step, puts on his good hat and walks straight across the road to the house opposite. By evening the whole town is waving at you.`, { nerve: 1, X: 1, set: ['delivered', 'tin'] }],
        ['Put a new letter in', 'You write it quickly, before you can be sensible. You don’t sign it either. That, you’re beginning to understand, is how it works.', { heart: 1, set: ['wroteback', 'tin'] }],
      ] },
    { id: 'r-quarrel', when: (c) => c.trust('A') >= 1, text: (c) => `It’s about nothing. It’s about a borrowed ladder. Then somehow it isn’t about the ladder.\n\n“You’re always half packed,” says ${c.A.first}. “There’s a suitcase by your bed. I saw it when I fixed the window. Everyone here’s learned not to lean on you too hard, and I’d like to know if I’m supposed to learn it too.”`,
      choices: [
        ['Unpack the suitcase', (c) => `You don’t say anything. You go upstairs, tip it all out on the bed and bring down the empty case. “Here,” you say. “Put your tools in it.” ${c.A.first} takes a long time to answer.`, { nerve: 1, A: 2, set: ['unpacked'] }],
        ['“That’s not fair.”', (c) => `“No,” says ${c.A.first}, quietly. “It isn’t.” The door closes very softly, which is worse. The ladder stays in your hall for three days, being looked at.`, { wit: 1, A: -1, set: ['sulk'] }],
        ['“I’m scared to unpack.”', (c) => `It comes out before you can dress it up. The fight goes out of ${c.A.first} all at once. “Oh,” ${c.A.sub} ${c.A.v('says', 'say')}. “Well. Me too. About everything, more or less.”`, { heart: 2, A: 1, set: ['honest'] }],
      ] },
  ],
  twists: {
    penpal: { id: 'r-t-penpal', text: (c) => `You go round to return the towel, the ladder, *something*. The door’s open, and nobody answers. On the kitchen table is a stack of cream envelopes and a page that’s still wet.\n\n*“You don’t know it’s me,”* it begins, *“and I’ve left it so long that I don’t know how to tell you…”*\n\nBehind you a floorboard creaks. ${c.A.first} is standing there with a bag of oranges. One falls out and rolls all the way across the floor to your foot.`,
      choices: [
        ['Pick up the orange. “I was hoping it was you.”', (c) => `${c.A.first} puts the bag down very carefully, as if it were the last solid thing in the world. “Were you?” ${c.A.sub} ${c.A.v('says', 'say')}. “*Since when?*”`, { heart: 2, A: 2, set: ['hoped'] }],
        ['“Why didn’t you just say?”', (c) => `“Because in letters I’m good at it,” says ${c.A.first} miserably. “And in person I once told you that your coat looked ‘very waterproof’.”`, { wit: 1, A: 1 }],
        ['Leave without a word', 'You need to walk, so you walk: the harbour, the point, the harbour again. It’s not that you’re angry. It’s that it matters, and you weren’t ready for it to.', { nerve: 1, set: ['walkedout'] }],
      ] },
    leaving: { id: 'r-t-leaving', text: (c) => `It’s ${c.X.first} who lets it slip, over the counter. “You’ll be coming to the send-off, of course. Saturday. We’ve all signed the card.”\n\n${c.A.first} is leaving. A two-year post, on the other side of the world, accepted months before you ever came. ${c.X.first} sees your face and puts down everything ${c.X.sub} ${c.X.v('is', 'are')} holding. “Oh, my dear,” ${c.X.sub} ${c.X.v('says', 'say')}. “I thought you *knew*.”`,
      choices: [
        [(c) => `Find ${c.A.first} at once`, (c) => `You find ${c.A.obj} on the slipway. “I was going to tell you,” says ${c.A.first}. “Every day. Then you’d laugh at something, and I’d think: tomorrow.”`, { nerve: 1, A: 1, set: ['confronted'] }],
        ['Say nothing, and sign the card', 'You write “Good luck”. You look at it for a long time. It’s the worst thing you’ve ever written, and you own a bookshop’s worth of comparisons.', { heart: 1, set: ['signed'] }],
        ['Look up how far away it is', 'Nine thousand, four hundred miles. Two planes, a boat and a man called Desmond with a truck. You notice that you’ve written it all down.', { wit: 1, set: ['desmond'] }],
      ] },
    matchmaker: { id: 'r-t-match', text: (c) => `The G. You *knew* you knew that G. You ring the number on your oldest birthday card, and it’s picked up on the first ring.\n\n“Took you long enough,” says your great-aunt, who is supposed to be dead.\n\nShe isn’t even slightly sorry. She’s in Portugal. The shop, the letters, the missed ferry, the ${c.A.job} with ${c.A.quirk}: all her idea. “You were both so *lonely*,” she says. “And neither of you would’ve done a thing about it. I only wrote the first few. After that…” She sounds smug. “After that I stopped, dear. So who’s been writing the rest?”`,
      choices: [
        ['Shout at her', '“You faked your own *funeral*!” you shout. “It was a lovely service,” she agrees. “I was in the third row, in a hat.”', { nerve: 1, set: ['shouted'] }],
        ['Laugh until you cry', 'It’s the third row and the hat that does it. When you can breathe again, you count the letters on your counter. Three in her writing. Eleven in somebody else’s.', { heart: 1, set: ['laughed'] }],
        [(c) => `Go and tell ${c.A.first} everything`, (c) => `${c.A.first} listens to all of it with widening eyes. “She wrote to me too,” ${c.A.sub} ${c.A.v('says', 'say')} at last. “I thought they were from *you*. So I…” ${c.A.Sub} ${c.A.v('goes', 'go')} pink. “I wrote back. A lot.”`, { heart: 1, A: 2, set: ['told'] }],
      ] },
  },
  crises: {
    penpal: { id: 'r-c-penpal', text: (c) => `There’s no letter on Thursday. Nor the next. ${c.has('walkedout') ? 'You did walk out, after all.' : 'You’ve both been so careful with each other that nothing’s been said at all.'}\n\nThen ${c.B.first} mentions, quite casually, that the lighthouse cottage is up for sale and ${c.A.first} was seen buying a train ticket. The last train’s at nine. The train that only stops if you ask it to.\n\nIt’s eight forty-one.`,
      choices: [
        ['Run to the station', 'You run in your slippers, through the rain, past every curtain in Gull Street, and all of them twitch.', { nerve: 1, end: (c) => (c.trust('A') >= 3 ? 'platform' : 'nexttrain') }],
        ['Write one last letter, and sign it', (c) => `You write four words and your whole name, and you give it to ${c.X.first}, who runs. You didn’t know that ${c.X.sub} *could* run.`, { heart: 1, end: (c) => (c.stat('heart') >= 3 ? 'signedletter' : 'nexttrain') }],
        ['Let the train go', 'You sit very still and listen to it come in, wait, and leave.', { wit: 1, end: 'keptletters' }],
      ] },
    leaving: { id: 'r-c-leaving', text: (c) => `Saturday. The whole town is on the quay with bunting and bad singing. ${c.A.first}’s bags are on the boat. ${c.X.first} is crying into the raffle prizes.\n\n${c.A.first} comes down the line shaking hands, and then there’s nobody left to shake hands with but you.\n\n“Say something,” says ${c.A.first}. “Say anything. You own all those *books*.”`,
      choices: [
        ['“Stay.”', 'It’s one word, and it takes everything you’ve got.', { nerve: 1, end: (c) => (c.trust('A') >= 4 ? 'stayed' : 'askedtoo') }],
        ['“Go. And write to me.”', (c) => `“Every week,” you say. “Badly, if you have to.” ${c.A.first} laughs, and it breaks in the middle.`, { heart: 1, end: (c) => (c.stat('heart') >= 3 || c.has('wroteback') ? 'twoyears' : 'askedtoo') }],
        ['Pick up your own suitcase', 'It’s been standing behind the ticket hut all morning. You weren’t sure, until now, whether you’d go and fetch it.', { nerve: 2, end: 'desmondend' }, (c) => c.has('desmond') || c.stat('nerve') >= 3],
      ] },
    matchmaker: { id: 'r-c-match', text: (c) => `So it was a set-up. Everybody knew: ${c.X.first}, the harbourmaster, the *band*. You’re the last two people in town to find out that you’ve been falling in love on a schedule.\n\n${c.A.first} is sitting on the harbour wall. “I keep wondering,” ${c.A.sub} ${c.A.v('says', 'say')}, not looking at you, “if any of it was ours.”`,
      choices: [
        ['Show the eleven letters', () => `You lay them out along the wall, one by one, held down with pebbles. “She didn’t write these,” you say. “*You* did. And these are my answers.”`, { heart: 1, end: (c) => (c.has('wroteback') || c.trust('A') >= 3 ? 'ours' : 'startover') }],
        ['“Then let’s do something nobody planned.”', (c) => `${c.A.first} looks up. You hold out your hand. You genuinely have no idea what comes next, and that’s the whole point.`, { nerve: 1, end: 'startover' }],
        ['“Maybe it wasn’t.”', 'You say it because you’re afraid it’s true. The tide comes in while neither of you moves.', { wit: 1, end: 'keptletters' }],
      ] },
  },
  endings: {
    platform: { title: 'By Request Only', tone: 'bright', text: (c) => `${c.A.first} is on the platform with one bag and your aunt’s awful towel. “I was going to visit my sister,” ${c.A.sub} ${c.A.v('says', 'say')}, staring at your slippers. “For the *weekend*.”\n\nThe train comes round the headland. The driver looks at the two of you, takes in the slippers, the rain and the general situation, and doesn’t stop.` },
    nexttrain: { title: 'The Next Train', tone: 'bittersweet', text: (c) => `You’re four minutes late. You stand on the empty platform until the lamps go off.\n\nBut in a small town the same train comes back. It’s eleven days before ${c.A.first} steps down from it, sees you on the bench with a flask and a book, and stops. “How long have you been here?” ${c.A.sub} ${c.A.v('asks', 'ask')}. “I’m on chapter forty,” you say.` },
    signedletter: { title: 'Yours, Completely', tone: 'bright', text: (c) => `*“Please come to supper.”* That’s all it says, above your name.\n\nAt ten past nine there’s a knock. ${c.A.first} is holding the letter in one hand and the train ticket, torn in half, in the other. “You signed it,” ${c.A.sub} ${c.A.v('says', 'say')}, as if it were the most reckless thing anyone’s ever done. Perhaps it is. The soup burns. Nobody minds.` },
    keptletters: { title: 'The Biscuit Tin', tone: 'bittersweet', text: () => `Life goes on, as it’s very good at doing. You mend the bell and the roof. You learn the tides.\n\nYou keep every letter in the biscuit tin, and on Thursdays you leave the door on the latch and a blank card in the till. *“You don’t know me,”* you write to whoever sits here next, *“but don’t wait as long as I did.”*` },
    stayed: { title: 'Unpacked', tone: 'bright', text: (c) => `The boat waits. The town holds its breath. ${c.A.first} turns round and shouts up at the captain, “Can I have my bags back?”\n\nThere’s a cheer that they hear in the next bay. Later, much later, ${c.A.first} says, “You do know I’d already asked them to post the job again? Tuesday. I was waiting for you to say it.” You throw a cushion.` },
    askedtoo: { title: 'What the Tide Took', tone: 'bittersweet', text: (c) => `${c.A.first} closes ${c.A.pos} eyes. “If you’d said that a month ago,” ${c.A.sub} ${c.A.v('says', 'say')}. Then the horn goes, and the rope’s let off.\n\nYou wave until there’s nothing to wave at. In the shop, under the bell, there’s an envelope you hadn’t seen. *“Two years isn’t for ever,”* it says. *“Leave the lantern on.”* You do. Every night.` },
    twoyears: { title: 'One Hundred and Four Letters', tone: 'bright', text: (c) => `One a week, for two years. They’re about weather, and fish, and a man called Desmond. You find out more about ${c.A.first} from nine thousand miles away than you ever did across a counter.\n\nThe hundred and fourth doesn’t come by post. It’s handed to you over the till, on a Thursday, by somebody sunburnt and dripping wet. “I still haven’t bought a book,” says ${c.A.first}.` },
    desmondend: { title: 'A Man Called Desmond', tone: 'bright', text: (c) => `“I’ve got a shop to run,” you say, “so I’ve asked ${c.X.first} to mind it. ${c.X.Sub} ${c.X.v('has', 'have')} already rearranged the poetry.”\n\n${c.A.first} looks at the suitcase, and at you, and can’t speak at all. Two planes and a boat later, a man leans out of a truck. “You two together?” says Desmond. “Yes,” you both say, a bit too loudly.` },
    ours: { title: 'Eleven Letters', tone: 'bright', text: (c) => `${c.A.first} reads the last one twice. It’s yours. It says what you’d never have dared to say if you’d known who was reading.\n\n“She gave us three letters,” ${c.A.sub} ${c.A.v('says', 'say')} slowly. “We did the rest.” In Portugal, a very old lady’s phone buzzes with a photograph of two people on a harbour wall. She shows it to the whole beach.` },
    startover: { title: 'Hello, I’m New Here', tone: 'strange', text: (c) => `You agree to start again. No letters, no aunt, no raffle. You walk out of the shop, count to ten and walk back in.\n\n“Hello,” says ${c.A.first}, very seriously, from behind the till. “Can I help you?” “I’m looking for a book,” you say, “on knots.” It’s the first thing in months that nobody planned. It goes *extremely* well.` },
  },
};
