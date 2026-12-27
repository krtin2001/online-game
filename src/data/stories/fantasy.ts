import type { World } from '@/games/endless-story/types';

export const fantasy: World = {
  genre: 'fantasy',
  titles: ['The Map That Lies', 'Ink and Dragons', 'The Cartographer’s Apprentice', 'Here Be You'],
  cast: {
    A: { jobs: ['hedge witch', 'disgraced knight', 'troll with a library card', 'runaway bard'], quirks: ['a kettle that never cools', 'a sword that hums when it’s bored', 'a hat full of small birds'] },
    B: { jobs: ['royal tax collector', 'court sorcerer', 'bounty hunter', 'duke of somewhere damp'], quirks: ['silver boots without a speck of mud', 'a raven that takes notes', 'a smile that arrives late'] },
    X: { jobs: ['ferrywoman of the dead river', 'talking fox', 'giant who collects teaspoons', 'very old child'], quirks: ['eyes the colour of old coins', 'a pocket watch with thirteen hours', 'a shadow facing the wrong way'] },
  },
  truths: ['dragonking', 'winterheir', 'livingmap'],
  openings: [
    { id: 'f-map', text: () => `You’re the worst apprentice the Royal Mapmaker has ever had. You smudge. You daydream. Last week you drew a perfectly good mountain in the sea.\n\nThis morning the mountain was there. Real, enormous and dripping. Fishermen are furious.\n\nYou look down at your desk. On the blank page that you haven’t touched yet, a thin black line is drawing itself: a road, a wood, a small neat door. Under it, one word at a time, the ink writes: *HURRY UP.*`,
      choices: [
        ['Follow the road on the map', (c) => `The door is exactly where the ink said it would be, in the middle of a wood, attached to nothing. A ${c.A.job} called ${c.A.first} is leaning on it, with ${c.A.quirk}. “Finally,” says ${c.A.first}. “It wouldn’t open for me. It said it was waiting for ‘the smudger’.”`, { nerve: 1, A: 1, set: ['door'] }],
        ['Write back: *WHO IS THIS?*', '*THAT*, writes the ink, after some thought, *IS A VERY GOOD QUESTION. I USED TO KNOW.* Then, smaller: *PLEASE DON’T LET THEM FOLD ME.*', { wit: 1, heart: 1, set: ['spoke'] }],
        ['Draw yourself a sword', 'It clatters on to the desk: slightly wonky, a bit short, and unmistakably real. You stare at your inky fingers. Oh dear, you think. Oh, *no*. Oh, this is going to be brilliant.', { nerve: 1, set: ['sword', 'drew'] }],
      ] },
    { id: 'f-tax', text: () => `The dragon hasn’t paid its taxes in three hundred years, and everyone else in the office is suddenly ill. So they send you: junior clerk, second class, with a form in triplicate and a sandwich.\n\nThe cave’s warm. The gold goes up and up. At the top, one huge golden eye opens.\n\n“At last,” says the dragon, in a voice like a landslide clearing its throat. “I’ve been waiting *centuries* for somebody to come and audit me. Something’s been stolen. And it wasn’t gold.”`,
      choices: [
        ['Ask what was stolen', '“My name,” says the dragon. “I had one. I’m quite sure of it. I went to say it one morning, and it had simply been cut out.” It sounds less angry than lost.', { heart: 1, set: ['dragonname'] }],
        ['Get out the form', '“Item one,” you say, in a very small voice. “Hoard, estimated value of.” The dragon begins to laugh. It hasn’t laughed since the last king but nine, and part of the ceiling comes down.', { nerve: 1, wit: 1, set: ['dragonname', 'audited'] }],
        ['Offer half the sandwich', (c) => `The dragon takes it between two claws as delicately as a duchess. “*Cheese*,” it murmurs. A figure steps out from behind the gold with ${c.A.quirk}: ${c.A.first}, a ${c.A.job}. “In forty years,” ${c.A.sub} ${c.A.v('says', 'say')}, “nobody’s ever offered it lunch.”`, { heart: 1, A: 1, set: ['dragonname', 'lunch'] }],
      ] },
  ],
  events: [
    { id: 'f-bridge', text: (c) => `The bridge is guarded by ${c.X.name}: a ${c.X.job}, with ${c.X.quirk}. The toll isn’t coins.\n\n“One memory,” says ${c.X.first}. “A small one will do. People always think they’ll miss the big ones, but it’s the small ones that leave a hole.”`,
      choices: [
        ['Pay with an embarrassing one', (c) => `You feel it go, like a splinter coming out. You’ve no idea what it was. ${c.X.first} has, and is wheezing with laughter. “In front of the *whole choir*?”`, { wit: 1, X: 1, set: ['paid'] }],
        ['Pay with a happy one', (c) => `${c.X.first} holds it up to the light. It’s warm, and somewhere inside it a dog’s barking. “No,” ${c.X.sub} ${c.X.v('says', 'say')}, folding your fingers back over it. “Not this. Go across. You can owe me.”`, { heart: 2, X: 2, set: ['owes'] }],
        ['Refuse, and wade across', 'The river is cold and full of voices. They all say your name slightly wrong. You come out on the far bank shaking, with every one of your memories and one extra that isn’t yours.', { nerve: 2, set: ['extra'] }],
      ] },
    { id: 'f-collector', text: (c) => `Silver bells, then horses. ${c.B.name}, ${c.B.job}, has ${c.B.quirk} and twelve soldiers who’d all rather be elsewhere.\n\n“The Crown wants what you’re carrying,” says ${c.B.first}. “The Crown will pay. The Crown is, just this once, *asking*.” ${c.truth === 'dragonking' ? 'For a moment there’s a flicker of gold behind those eyes, there and gone.' : c.truth === 'winterheir' ? 'You notice that frost is creeping over the reins, and it’s coming from *your* side.' : 'In your bag the map curls up small, like a cat that’s seen the vet.'}`,
      choices: [
        ['Bow, lie and get off the road', (c) => `You’re a turnip farmer. This is your turnip assistant. ${c.A.first} does a truly dreadful accent. ${c.B.first} lets you go, with a long look that says *I’m allowing this*.`, { wit: 1, set: ['turnips'] }],
        ['Ask what the Crown is afraid of', (c) => `The soldiers go very quiet. ${c.B.first} leans down from the saddle. “Of remembering,” ${c.B.sub} ${c.B.v('says', 'say')} softly, and then looks as if ${c.B.sub}’d like to take that back.`, { heart: 1, B: 1, set: ['afraid'] }],
        ['Run into the trees', (c) => `Branches close behind you like a curtain. You lose the horses. You also lose the path, your left shoe and any idea where you are. “Good plan,” pants ${c.A.first}, and seems to mean it.`, { nerve: 1, A: 1 }],
      ] },
    { id: 'f-inn', text: (c) => `The inn is called *The Last Chance to Turn Back*. The soup’s good. The other guests are a skeleton doing accounts, three identical sisters, and ${c.X.first}, who definitely wasn’t there a moment ago.\n\n${c.A.first} puts down a spoon. “I ought to tell you why I’m really here,” ${c.A.sub} ${c.A.v('says', 'say')}. “I’m under a curse. I can’t go home until somebody forgives me, and I’m not allowed to say what for.”`,
      choices: [
        ['“I forgive you.”', (c) => `“It doesn’t *work* if you don’t know what—” ${c.A.first} stops. Something that’s been clenched for years lets go. A small bird sings, indoors, at night. “Oh,” says ${c.A.first}, in quite a different voice.`, { heart: 2, A: 2, set: ['forgave'] }],
        ['Try to guess what it was', (c) => `It takes until midnight. Arson? No. Treason? *No.* “Was there a goose involved?” you ask, and ${c.A.first} puts ${c.A.pos} head on the table and groans. You’ll get there.`, { wit: 1, A: 1, set: ['goose'] }],
        ['Say you’d better watch your back, then', (c) => `“That’s fair,” says ${c.A.first}. It’s quieter on the road after that. But that night, when you wake up cold, there’s a second blanket over you.`, { nerve: 1, set: ['wary'] }],
      ] },
    { id: 'f-draw', text: (c) => `You’re trapped in a ravine with the tide coming in, which is unfair, because there isn’t a sea for ninety miles. ${c.has('drew') ? 'You’ve drawn a sword. How hard could it be to draw a way out?' : 'You’ve got a stub of enchanted pencil, wet paper and no training worth mentioning.'}`,
      choices: [
        ['Draw stairs', 'They’re all different heights and one goes sideways, but they hold. You climb out of a problem on a thing you made up. You’ll never quite get over it.', { nerve: 1, set: ['drew'] }],
        ['Rub out the water', (c) => `It works. It works *very* well. All along the ravine there’s a clean white gap where the world used to be. “Put it back,” whispers ${c.A.first}. You do, as best you can. There’s still a smudge.`, { wit: 1, set: ['erased', 'drew'] }],
        ['Ask the river nicely', (c) => `“Excuse me,” you say. There’s a long gurgling pause. Then the water politely goes round. ${c.A.first} looks at you, then at the river, then at you. “*Manners*,” ${c.A.sub} ${c.A.v('says', 'say')}. “Three years at sorcery school, and nobody ever mentioned *manners*.”`, { heart: 1, A: 1, set: ['polite'] }],
      ] },
    { id: 'f-mirrorlake', text: (c) => `The lake’s so still that it holds a second sky. You lean over, and the face that looks back isn’t yours. ${c.truth === 'winterheir' ? 'It’s wearing a crown of ice, and it’s smiling as if you were late for dinner.' : c.truth === 'dragonking' ? 'It’s a young man in old armour, shouting something you can’t hear. There’s gold in his eyes.' : 'It’s an old woman with ink on her hands. She points at your bag, then at herself, then at your bag.'}`,
      choices: [
        ['Reach into the water', 'Your hand comes out holding a small key made of nothing but cold. It doesn’t melt. It doesn’t seem to weigh anything either.', { nerve: 1, set: ['coldkey'] }],
        ['Ask it a question', 'You see its lips move. It takes you a while to work it out. *Not yet,* it’s saying. *But when they offer you the throne, look under it.*', { wit: 1, set: ['underthrone'] }],
        ['Wave', 'It looks surprised. Then, shyly, it waves back. You get the feeling that nobody’s done that before.', { heart: 1, set: ['waved'] }],
      ] },
    { id: 'f-market', text: (c) => `The Goblin Market only opens when nobody’s looking for it. You weren’t. Stalls sell bottled afternoons, second-hand luck and a birdcage full of last words.\n\n${c.B.first} is there too, alone, without the soldiers. ${c.B.Sub} ${c.B.v('is', 'are')} trying to buy back something in a small black box, and hasn’t got enough.`,
      choices: [
        ['Lend the difference', (c) => `The stallholder takes one of your bad dreams in payment. ${c.B.first} holds the box in both hands. “It’s my mother’s voice,” ${c.B.sub} ${c.B.v('says', 'say')}, not looking at you. “Thank you. I’m still going to have to arrest you.”`, { heart: 1, B: 2, set: ['lent'] }],
        ['Buy the box yourself', (c) => `You outbid ${c.B.obj}. It costs you the colour of your favourite scarf. ${c.B.first} stares at the box in your hand the way people stare at the last boat.`, { wit: 1, B: -1, set: ['box'] }],
        ['Buy some second-hand luck', 'It’s a bit scuffed, but there’s a good few goes left in it. You find a coin on the way out, and then another, and then a very surprised duck.', { nerve: 1, set: ['luck'] }],
      ] },
  ],
  twists: {
    dragonking: { id: 'f-t-dragon', text: () => `The throne room is empty. The king waves you in himself, and he looks tired. He casts the wrong shadow. It has wings.\n\n“Three hundred years ago,” he says, “a king and a dragon made a bargain. The dragon was sick of being hunted. The king was sick of being king. So they swapped.” He looks at his very human hands. “I was supposed to give his name back after a year. But I *liked* it here. I liked soup.”\n\nUp in the mountains, something that was once a man has been guarding gold it never wanted, and can’t remember why.`,
      choices: [
        ['“You stole somebody’s whole life.”', 'The king who was a dragon flinches. “Yes,” he says. “I’ve said it to myself in every language there is. It never comes out as anything else.”', { nerve: 1, set: ['accused'] }],
        ['“You must be so tired of pretending.”', 'He sits down on the steps of the throne, all at once, like something with its strings cut. “Nobody,” he says, “has ever *noticed*.”', { heart: 2, set: ['pitied'] }],
        ['Look under the throne', 'There’s a tiny drawer. Inside it is a folded scrap of paper with one word on it. When you touch it, somewhere a long way off, a dragon lifts its head. “Ah,” says the king, quietly.', { wit: 2, set: ['hasname'] }, (c) => c.has('underthrone') || c.stat('wit') >= 2],
      ] },
    winterheir: { id: 'f-t-winter', text: (c) => `Your breath has been smoking for days, even by the fire. You thought it was the weather. It *is* the weather. It’s just that it’s yours.\n\nThe doors of the Winter Court open before you knock. A hundred people made of frost go down on one knee.\n\n“Your Majesty,” they say. “You’ve been away *such* a long time.”\n\nBehind you, ${c.A.first} says something that isn’t suitable for a throne room.`,
      choices: [
        ['“There’s been a mistake.”', 'An old man of ice shakes his head. “Every spring for twenty years,” he says, “it’s snowed on your birthday. Did you never wonder?” You had. You’d thought it was nice.', { heart: 1, set: ['doubtful'] }],
        ['Sit on the throne, just to see', 'It fits. That’s the awful part. The cold comes up through the arms of it like a cat that’s missed you, and every window in the palace blooms white.', { nerve: 1, set: ['sat'] }],
        [(c) => `Turn round and look at ${c.A.first}`, (c) => `${c.A.Sub} ${c.A.v('is', 'are')} shivering, and still standing right there. “I don’t care if you’re the *Tuesday* of somewhere,” says ${c.A.first} through chattering teeth. “You owe me a dry pair of socks.”`, { heart: 1, A: 2, set: ['socks'] }],
      ] },
    livingmap: { id: 'f-t-map', text: () => `You hold the map up to the moon, and at last you see it. Not roads. *Veins.* Not a coastline. A cheekbone. It’s the portrait of a woman, drawn from very far away.\n\n*I REMEMBER NOW*, writes the ink, shaking. *I WAS THE FIRST MAPMAKER. I DREW THE WHOLE KINGDOM, AND IT WAS SO BEAUTIFUL THAT THE KING LOCKED ME IN IT. SO THAT I COULD NEVER DRAW ANOTHER.*\n\n*EVERY TIME THEY FOLD ME, THERE’S AN EARTHQUAKE. I’M SO SORRY ABOUT THE EARTHQUAKES.*`,
      choices: [
        ['Promise to get her out', '*DON’T PROMISE*, says the ink. Then, in letters so small that you have to squint: *ALL RIGHT. PROMISE.*', { heart: 2, set: ['promised'] }],
        ['Ask what happens to the kingdom if she’s freed', 'The ink is still for a long time. *IT WOULD HAVE TO LEARN TO BE REAL*, it writes. *IT MIGHT NOT LIKE THAT.*', { wit: 1, set: ['asked'] }],
        ['Draw her a window', 'You draw it small, in the corner, with curtains. The whole map goes quiet. *OH*, it writes after a while. *I’D FORGOTTEN ABOUT OUTSIDE.* All over the kingdom it’s suddenly a lovely evening.', { nerve: 1, heart: 1, set: ['window'] }],
      ] },
  },
  crises: {
    dragonking: { id: 'f-c-dragon', text: (c) => `They stand on either side of you on the mountain, a king with a dragon’s shadow and a dragon with a man’s sad eyes. The army is at the bottom of the hill. ${c.B.first} is at the front of it, and hasn’t given the order yet.\n\nOnly someone who belongs to neither side can undo the bargain. That turns out to be the job description of a clerk, or an apprentice, or you.`,
      choices: [
        ['Say the name out loud', 'You say it. It’s an ordinary name. It’s the sort of name you’d call across a field at supper time.', { heart: 1, end: (c) => (c.has('hasname') || c.has('pitied') ? 'namesback' : 'wrongname') }],
        ['Ask them what they want *now*', 'They look at each other for the first time in three hundred years. Nobody, it seems, has ever put it as a question.', { wit: 1, end: (c) => (c.has('pitied') || c.stat('heart') >= 3 ? 'jobshare' : 'namesback') }],
        [(c) => `Shout down to ${c.B.first} for help`, (c) => `You cup your hands. “${c.B.first}!” you yell. “For once in your life, *don’t follow orders!*”`, { nerve: 1, end: (c) => (c.trust('B') >= 2 ? 'jobshare' : 'wrongname') }],
      ] },
    winterheir: { id: 'f-c-winter', text: (c) => `If you take the crown, winter will have a heart again: snow where it should be, and when, and a thaw at the end of it. But the crown’s cold, and it doesn’t let go.\n\nIf you refuse, winter’s nobody’s. It’ll go where it likes.\n\nThe crown’s in your hands. ${c.A.first} is by the door, blue with cold, and won’t leave.`,
      choices: [
        ['Put on the crown', 'You lift it up. It’s lighter than you were expecting. Most terrible things are.', { nerve: 1, end: (c) => (c.trust('A') >= 2 || c.has('socks') ? 'warmqueen' : 'longwinter') }],
        ['Break it in two', 'It rings like a bell the size of the sky. Every icicle in the palace falls at the same instant.', { nerve: 2, end: 'twoseasons' }],
        ['Melt it, slowly, in your hands', 'You just hold it. You think of soup, and socks, and a dog barking. It takes all night.', { heart: 2, end: 'spring' }, (c) => c.stat('heart') >= 2],
      ] },
    livingmap: { id: 'f-c-map', text: (c) => `${c.B.first} has you cornered in the map room, with a torch in one hand. “If it burns, everything stays as it is,” ${c.B.sub} ${c.B.v('says', 'say')}. “That’s all I was told. That it has to *stay as it is*.” The torch is shaking.\n\n*IT’S ALL RIGHT*, writes the ink. *YOU DREW ME CURTAINS.*`,
      choices: [
        ['Finish drawing her', 'You’ve one stub of pencil and the worst marks in your year. You draw a door, and a hand on the handle.', { nerve: 1, end: (c) => (c.has('drew') || c.has('window') ? 'firstmapmaker' : 'smudge') }],
        [(c) => `Put the map into ${c.B.first}’s hands`, (c) => `“Read it,” you say. “Then burn it, if you can.” ${c.B.first} looks down. The ink writes just one line, and you never do find out what it said.`, { heart: 1, end: (c) => (c.trust('B') >= 1 || c.stat('heart') >= 3 ? 'firstmapmaker' : 'ash') }],
        ['Climb into the map yourself', 'One of you has to be in there to hold up the sky. You’ve always been a daydreamer. You take a breath and step in, as if it were a bath.', { nerve: 2, heart: 1, end: 'newmap' }],
      ] },
  },
  endings: {
    namesback: { title: 'Three Hundred Years of Soup', tone: 'bright', text: (c) => `The dragon’s eyes go wide, then brown. A thin old man in rusty armour sits down in the snow and says his own name again and again, laughing.\n\nBeside him, something vast and golden stretches its wings. “I shall miss the soup,” it says. ${c.A.first} rummages in a bag. You’re the only clerk in history to have a dragon come round on Thursdays. You always do leek.` },
    wrongname: { title: 'Nearly', tone: 'dark', text: () => `It’s not the right name. It’s close; it’s so close that both of them lean towards it, and then the hope goes out like a lamp.\n\nThe army comes up the hill. The dragon carries you out of it, as far as the sea. “You tried,” it says. “Do you know how many hundreds of years it is since anybody *tried*?” You go on trying. You’re up to the letter K.` },
    jobshare: { title: 'By Mutual Agreement', tone: 'strange', text: (c) => `Mondays to Wednesdays, the kingdom’s ruled by a dragon who understands soup. Thursdays to Saturdays, by a man who understands dragons. On Sundays nobody rules it at all, and it seems to do rather well.\n\n${c.B.first} runs the paperwork. You drew up the contract yourself, in triplicate. It’s the only treaty in history with a clause about leeks.` },
    warmqueen: { title: 'The Warm Winter', tone: 'bright', text: () => `The crown closes on you like a hand, and then stops, puzzled. There’s something in the way. There’s a wool sock on your left foot, a borrowed scarf round your neck, and someone’s fingers laced through yours.\n\nPeople still talk about the winters after that: deep, bright and never cruel. They say that the ruler of the Winter Court has a friend who comes to stay, and always complains about the draught.` },
    longwinter: { title: 'The Long Winter', tone: 'dark', text: () => `It doesn’t hurt. It’s quiet, and very clear, and one by one the small warm things that you were carrying go out.\n\nYou rule well. Every flake falls exactly where it should. Sometimes, on one particular day in spring, it snows for an hour over a small ordinary town, and you can’t remember why you wanted it to.` },
    twoseasons: { title: 'Loose Weather', tone: 'strange', text: (c) => `Winter’s nobody’s now. It turns up when it feels like it: a blizzard in June, a frost on one side of the street. People complain a great deal, which means they’re alive to do it.\n\nYou and ${c.A.first} travel about with a sledge *and* a parasol. Every so often a small stray snowstorm follows you for a mile or two, like a dog that remembers you.` },
    spring: { title: 'Thaw', tone: 'bright', text: () => `By dawn there’s only water in your cupped hands. The frost people look down at themselves in wonder. Their colour’s coming back. They’d been *people*, once.\n\nThe old man who called you Majesty is crying, and it doesn’t freeze. “It’s my birthday,” you say, surprised, because it is. Outside, for the first time in your life, it isn’t snowing.` },
    firstmapmaker: { title: 'The First Mapmaker', tone: 'bright', text: () => `The door in the paper opens. A small old woman climbs out over the edge of the desk, blinking, ink to the elbows. The map behind her goes white. Everyone waits for the world to end.\n\nIt doesn’t. It just goes a bit *wobbly*, and then a cow moos, and it’s real. “Well,” she says, looking critically at your drawing. “The hands are dreadful. When can you start?”` },
    smudge: { title: 'A Smudge in the Margin', tone: 'bittersweet', text: () => `You’re not good enough. You knew it, and you tried anyway. The door’s crooked and it only opens a crack.\n\nBut a crack’s enough for a hand. She can’t come out, but she can reach, and every evening she takes the pencil from you and shows you how to do it better. “Ten years,” she says cheerfully. “Perhaps nine. You’ve got lovely *smudges*.”` },
    ash: { title: 'As It Is', tone: 'dark', text: (c) => `${c.B.first} reads it, and shuts ${c.B.pos} eyes, and lets go of the torch.\n\nThe kingdom stays exactly as it is. The same clouds come over every afternoon. Nobody’s ever lost again, or ever finds anything. In your pocket there’s a scorched corner of paper the size of a stamp, with a tiny window on it, and sometimes there’s a light on.` },
    newmap: { title: 'Here Be You', tone: 'strange', text: (c) => `Inside, it’s all ink and wind. You put your back against the sky and hold. The old woman kisses your cheek on her way out.\n\nIt’s not lonely. You can see everybody. When ${c.A.first} is lost, a road appears. When children draw badly in the margins, you make it real for an afternoon. And on every map in the kingdom, down in the corner, there’s a small figure waving.` },
  },
};
