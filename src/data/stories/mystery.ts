import type { World } from '@/games/endless-story/types';

export const mystery: World = {
  genre: 'mystery',
  titles: ['Seventeen Missed Calls', 'The Guest in 614', 'Checked Out', 'Somebody Else’s Suitcase'],
  cast: {
    A: { jobs: ['night receptionist', 'lift operator', 'hotel pianist', 'room-service waiter'], quirks: ['two paper cups of terrible coffee', 'a crossword, half done', 'a bag of warm chestnuts'] },
    B: { jobs: ['private investigator', 'insurance assessor', 'man from the ministry', 'hotel detective'], quirks: ['grey gloves', 'a notebook held shut with a rubber band', 'a very expensive umbrella'] },
    X: { jobs: ['guest in the next room', 'retired judge', 'jazz singer', 'travelling salesperson'], quirks: ['a small dog in a large bag', 'a key on a ribbon', 'yesterday’s newspaper'] },
  },
  truths: ['witness', 'thief', 'double'],
  openings: [
    { id: 'm-wake', text: () => `You wake up in a luxury hotel room. Your phone has seventeen missed calls, but none of the numbers are saved. Outside the window, the city looks completely unfamiliar.\n\nYou try to remember how you got here. You try to remember anything. There’s only a smell of rain, and the number 614.\n\nSomeone is knocking at the door.`,
      choices: [
        ['Open the door', (c) => `It’s ${c.A.first}, the ${c.A.job}, holding a silver tray. “You asked for a wake-up knock,” ${c.A.sub} ${c.A.v('says', 'say')}. “You said, and I wrote it down: ‘I won’t remember asking.’”`, { nerve: 1, A: 1, set: ['opened'] }],
        ['Look through the peephole', (c) => `A figure with ${c.B.quirk} is standing very close to the glass, listening. After a while a card slides under the door. “${c.B.name}. When you’re ready to talk about Tuesday.”`, { wit: 1, set: ['card'] }],
        ['Search the room', 'You ignore the knock and pull open drawers. Taped beneath the last one is a brass key wrapped in a page torn from a phone book. By the time you look up, the knocking has stopped.', { wit: 1, set: ['key'] }],
        ['Call reception', (c) => `“Good evening, 614,” says a warm voice. “This is ${c.A.first}. You told me that if you ever rang to ask who you were, I should say: *don’t look in the mirror first*.” There’s a pause. “I assumed you were joking.”`, { heart: 1, A: 1, set: ['mirror'] }],
      ] },
    { id: 'm-back', text: (c) => `The lobby is all marble and hush. You have a suitcase in your hand, a headache, and no memory of the last three days. You walk up to the desk because it seems like the thing to do.\n\n“Welcome back,” says ${c.A.first}, the ${c.A.job}, looking puzzled. “Did you forget something? You checked out an hour ago.” ${c.A.first} turns the register round. There’s your signature. The ink is still wet.`,
      choices: [
        ['“Can I see my room again?”', (c) => `${c.A.first} hesitates, then hands over a brass key. “It’s not been cleaned yet,” ${c.A.sub} ${c.A.v('says', 'say')}. “You asked us not to. You were quite firm about it.”`, { nerve: 1, A: 1, set: ['key'] }],
        ['Open the suitcase right there', 'Inside, folded with great care, are three passports. They have three different names, and in every one the photograph is you.', { nerve: 1, set: ['passports'] }],
        ['Say nothing and watch the lobby', (c) => `Across the room, someone with ${c.B.quirk} lowers a newspaper, sees you, and goes pale. As ${c.B.sub} ${c.B.v('leaves', 'leave')}, a card drops to the floor. “${c.B.name}, ${c.B.job}.”`, { wit: 1, set: ['card'] }],
      ] },
  ],
  events: [
    { id: 'm-bar', text: (c) => `The hotel bar is nearly empty. ${c.X.name}, a ${c.X.job} with ${c.X.quirk}, waves you over like an old friend.\n\n“You look much better,” says ${c.X.first}. “Last night you were in a dreadful state. You gave me an envelope and made me swear not to give it back to you, however nicely you asked.”`,
      choices: [
        ['Ask nicely anyway', (c) => `${c.X.first} grins. “You said you’d say that.” But the envelope comes out. Inside is a single photograph of this bar, with a cross drawn over one empty chair.`, { heart: 1, X: 1, set: ['envelope'] }],
        ['Ask what you were like', (c) => c.truth === 'thief' ? '“Charming,” comes the reply. “Terribly charming. I counted my rings afterwards.”' : c.truth === 'double' ? '“Rehearsed,” comes the reply, after some thought. “As if you were trying the part on.”' : '“Frightened,” comes the reply. “But brave with it. I liked you.”', { wit: 1, X: 1 }],
        ['Steal the envelope later', 'It’s embarrassingly easy. Your hands seem to know exactly what to do. Inside is a photograph of this bar, with a cross drawn over one empty chair. You wonder where you learned that.', { nerve: 1, X: -1, set: ['envelope', 'light-fingers'] }],
      ] },
    { id: 'm-calls', text: (c) => `Your phone rings. It’s the eighteenth call. You pick up.\n\n${c.truth === 'witness' ? '“Don’t say your name,” says a tired voice. “Just tell me: are you still somewhere with a lot of doors?”' : c.truth === 'thief' ? '“You’ve got some nerve,” says a furious voice. “Do you know how long it takes to polish a fake?”' : '“Finally,” says a clipped voice. “You’re forty minutes late for being somebody else.”'}`,
      choices: [
        ['Play along', (c) => `“Of course,” you say. There’s a relieved sigh. “Good. Midnight, then. The roof. And keep away from ${c.B.name}, whatever ${c.B.sub} ${c.B.v('tells', 'tell')} you.”`, { wit: 1, set: ['roof'] }],
        ['Admit you remember nothing', 'The line goes quiet for so long that you think it’s dead. “Then it worked,” the voice says softly. “Oh, you poor thing. It really worked.”', { heart: 1, set: ['itworked'] }],
        ['Demand to know who’s calling', '“That,” says the voice, “was the one question you promised you’d never ask.” Click. You try to ring back. The number doesn’t exist.', { nerve: 1 }],
      ] },
    { id: 'm-card', when: (c) => c.has('card'), pull: () => 2, text: (c) => `You ring the number on the card. ${c.B.name} answers before it’s finished ringing, and is in the lobby within five minutes, with ${c.B.quirk}.\n\n“I’ll be honest,” says ${c.B.first}, sitting down without being asked. “Three days ago you told me something remarkable. I need you to say it again, in front of a witness. Then this is all over.”`,
      choices: [
        ['Ask what you told them', (c) => `${c.B.first} looks at you properly for the first time. “You truly don’t know,” ${c.B.sub} ${c.B.v('says', 'say')}. “Then I’m not the one who’s in trouble. You are.”`, { wit: 1, B: 1, set: ['b-honest'] }],
        ['Bluff', (c) => `“I’ll say it when I’m paid,” you announce. ${c.B.first} smiles without any warmth. “There you are,” ${c.B.sub} ${c.B.v('says', 'say')}. “I wondered where you’d gone.”`, { nerve: 1, B: -1 }],
        ['Walk away', (c) => `You stand up. ${c.B.first} doesn’t follow, only calls after you, quite gently: “They’ll be less polite than I am.”`, { heart: 1 }],
      ] },
    { id: 'm-lock', when: (c) => c.has('key'), pull: () => 2, text: () => `The brass key doesn’t fit your room. It takes an hour of quiet corridors to find the lock it belongs to: a narrow door between the fifth and sixth floors that isn’t on the fire plan.\n\nBehind it is a room the size of a wardrobe. The walls are covered in notes, photographs and red string. All of the handwriting is yours.`,
      choices: [
        ['Read everything', (c) => c.truth === 'witness' ? 'It’s a timeline of one single night. In the middle you’ve written: “I SAW IT. If I remember, they’ll know. So I mustn’t.”' : c.truth === 'thief' ? 'It’s a plan. A very, very good plan. Guard rotas, floor plans, and at the bottom: “Best way to beat a lie detector? Really forget.”' : 'It’s a study of one person: how they walk, how they laugh, how they take their tea. In the middle: “Get it perfect. They’ll be watching.”', { wit: 2, set: ['wall'] }],
        ['Burn it', 'You find matches in your own pocket, as if someone had known. It all goes up in thirty seconds. You feel lighter, and much more alone.', { nerve: 1, set: ['burned'] }],
        ['Take one photograph and leave', (c) => `It’s of you and ${c.A.first}, laughing on the hotel roof. The date on the back is last week. ${c.A.first} never said that you’d met.`, { heart: 1, set: ['roofphoto'] }],
      ] },
    { id: 'm-mirror', text: (c) => `${c.has('mirror') ? '“Don’t look in the mirror first.” You’ve managed not to, until now. ' : ''}You’re washing your hands when you finally see it. On the back of your neck, reflected in two mirrors at once, there’s something written in tiny neat letters.\n\nIt says: TRUST THE ONE WHO DOESN’T HELP.`,
      choices: [
        ['Think about who’s been helpful', (c) => `${c.A.first} has been wonderful. That’s suddenly a horrible thought. You go through every favour, one at a time, looking for the price.`, { wit: 1, A: -1, set: ['doubt'] }],
        ['Wash it off', 'It takes a long time and quite a lot of soap. Whoever you were before, you decide, doesn’t get to give you orders.', { nerve: 1 }],
        [(c) => `Show it to ${c.A.first}`, (c) => `${c.A.first} reads it twice and laughs, a bit sadly. “That’s fair,” ${c.A.sub} ${c.A.v('says', 'say')}. “Then I’ll stop helping. Ask me anything, and I’ll just tell you the truth.”`, { heart: 1, A: 2 }],
      ] },
    { id: 'm-power', text: (c) => `The lights go out on every floor at once. In the dark somebody takes hold of your wrist, not roughly, and presses something small and cold into your palm.\n\n“Midnight,” whispers a voice. Then the lights are back, and there’s nobody within ten metres of you but ${c.X.first}, who’s looking just as startled as you are.`,
      choices: [
        ['Look at what’s in your hand', 'It’s a tiny memory card, no bigger than a fingernail. A label in miniature letters reads “INSURANCE”.', { wit: 1, set: ['memorycard'] }],
        [(c) => `Ask ${c.X.first} what ${c.X.sub} saw`, (c) => `“Someone in a hotel uniform,” says ${c.X.first} slowly. “But the shoes were wrong. Staff here wear black. Those were brown, and very good ones.” You’ve found a small memory card in your hand.`, { X: 1, set: ['memorycard', 'brownshoes'] }],
        ['Chase the footsteps', 'You take the stairs three at a time and burst out on to the roof. There’s no one there. Just two chairs, a bottle and two glasses, already set out for midnight.', { nerve: 2, set: ['roof'] }],
      ] },
  ],
  twists: {
    witness: { id: 'm-t-witness', text: (c) => `${c.has('wall') ? 'You knew part of it already, from the wall. ' : ''}${c.A.first} locks the door behind you both and takes a long breath.\n\n“You saw something three nights ago,” ${c.A.sub} ${c.A.v('says', 'say')}. “Someone powerful, doing something unforgivable. You knew they’d question you, and that you’re a hopeless liar. So you found a doctor and had the memory taken out. You asked me to look after you until it was safe.”\n\n${c.A.first} holds out a small glass vial. “This puts it back.”`,
      choices: [
        ['Drink it', 'It tastes of pennies. Then the night comes back, all of it, and you have to sit down on the floor. You know exactly whose face it was.', { nerve: 2, set: ['remembers'] }],
        ['Keep it for later', 'You wrap the vial in a handkerchief. Knowing that you *could* know is a strange, heavy thing to carry in a pocket.', { wit: 1, set: ['vial'] }],
        ['“Why should I believe you?”', (c) => c.has('roofphoto') ? `You hold up the photograph from the roof. ${c.A.first} looks at it and goes red. “Because that was the best evening of my year,” ${c.A.sub} ${c.A.v('says', 'say')}, “and you don’t even remember it.” You do believe that.` : `“You shouldn’t,” says ${c.A.first}. “You told me you’d say that. You also told me to be patient about it.”`, { heart: 1, A: 1 }],
      ] },
    thief: { id: 'm-t-thief', text: (c) => `It arrives in one piece, like a dropped plate in reverse. The hands that knew what to do. The ${c.has('passports') ? 'three passports' : 'names you answered to without thinking'}. The voice that called you *charming*.\n\n${c.B.first} puts a photograph on the table: a necklace worth more than the hotel. “You stole it,” ${c.B.sub} ${c.B.v('says', 'say')}. “Then you had your own memory wiped, so you could tell every policeman in the city, quite honestly, that you knew nothing. It’s the cleverest thing I’ve ever seen. Now, where did you put it?”`,
      choices: [
        ['Laugh, because it *is* clever', (c) => `You can’t help it. After a moment ${c.B.first} laughs as well, a bit helplessly. “I’ve chased you for nine years,” ${c.B.sub} ${c.B.v('says', 'say')}. “I’ll be rather lost when it’s over.”`, { nerve: 1, B: 2, set: ['admires'] }],
        ['Feel sick', 'You don’t feel like a thief. You feel like someone who’d hand back a dropped purse. Which of you is real, the one who planned it or the one sitting here?', { heart: 2, set: ['remorse'] }],
        ['Work out where you’d hide it', (c) => c.has('buttons') ? 'You think about it the way you’d think about a crossword. Then you look at the jar of buttons in your bag. Very slowly, you begin to smile.' : 'You think about it the way you’d think about a crossword. Somewhere obvious. Somewhere *insulting*. You look up at the lobby chandelier, and one of the crystals winks.', { wit: 2, set: ['knows'] }],
      ] },
    double: { id: 'm-t-double', text: (c) => `The lift doors open, and you step out of them.\n\nThat is: you’re already standing in the corridor, and somebody with your face, your coat and your haircut walks out of the lift, sees you, and says a very rude word.\n\n“You’re early,” says the other you. “You’re the understudy. I hired you to be me for three days, while certain people decided whether to kill me. The memory thing was *your* idea, for authenticity.” They look you up and down. “You’re really very good. Did ${c.B.first} fall for it?”`,
      choices: [
        ['“So who am I?”', '“Honestly?” says your double, more gently. “An actor. Quite broke, awfully talented. You asked me not to tell you your name until it was finished. You said it’d spoil the performance.”', { heart: 1, set: ['actor'] }],
        ['“I want paying. A lot.”', 'Your double blinks, then grins with your own mouth. “*There* you are. That’s exactly what you said last time.” A thick envelope changes hands.', { nerve: 1, set: ['paid'] }],
        ['“Did you say *kill*?”', 'Your double has the grace to look ashamed. “I may have left that bit out of the advert,” they admit. “It was in the small print. It was *very* small print.”', { wit: 1, set: ['angry'] }],
      ] },
  },
  crises: {
    witness: { id: 'm-c-witness', text: (c) => `Midnight, and the roof. The city glitters like something spilt. The person whose face you ${c.has('remembers') ? 'can’t stop seeing' : 'can’t remember'} is waiting between two chairs, pouring two drinks as though this were a party.\n\n“I only need to know one thing,” they say pleasantly. “Do you remember me?” Behind them, half hidden by the water tank, you can see ${c.B.first} with a recorder in one hand, perfectly still.`,
      choices: [
        ['Tell the truth, all of it, loudly', 'You say it clearly, for the recorder, for the city, for yourself.', { nerve: 1, end: (c) => (c.has('remembers') ? 'testify' : 'bluffed') }],
        ['“I’ve never seen you before in my life.”', 'You look them in the eye. You’ve had three days’ practice at not knowing things.', { wit: 1, end: (c) => (c.has('remembers') ? 'haunted' : 'free') }],
        ['Drink the vial in front of them', 'You take it out, hold it up to the light and smile. “Let’s find out together,” you say.', { nerve: 2, end: 'testify' }, (c) => c.has('vial')],
        [(c) => `Trust ${c.A.first}, who’s by the light switch`, (c) => `You catch ${c.A.first}’s eye and give the smallest nod you’ve ever given.`, { A: 1, end: (c) => (c.trust('A') >= 3 ? 'together' : 'bluffed') }],
      ] },
    thief: { id: 'm-c-thief', text: (c) => `Midnight, and the roof. ${c.has('knows') ? 'The necklace is cold in your pocket. It was exactly where you’d have put it.' : 'You’ve found it at last, wound around the flagpole like a bit of old wire. Nobody ever looks up.'}\n\n${c.B.first} steps out of the shadows alone. Below, a car with its lights off is waiting for you. You recognise the driver from none of your memories and all of your instincts.\n\n“Well?” says ${c.B.first}. “Who are you going to be?”`,
      choices: [
        [(c) => `Give ${c.B.first} the necklace`, (c) => `You drop it into ${c.B.first}’s open hand. It makes a very small sound for something that size.`, { heart: 1, end: (c) => (c.trust('B') >= 2 ? 'partner' : 'honest') }],
        ['Run for the car', 'Your legs decide before you do. The fire escape sings under your feet.', { nerve: 1, end: (c) => (c.stat('nerve') >= 4 ? 'legend' : 'caught') }],
        ['Give it back, but in style', 'You smile. “Give me an hour,” you say, “and close your eyes.”', { wit: 1, end: 'partner' }, (c) => c.stat('wit') >= 3 || c.has('light-fingers')],
      ] },
    double: { id: 'm-c-double', text: () => `Midnight, and the roof. Two of you, side by side in the same coat, and opposite you a person with a very steady hand and a very small gun.\n\n“Well, this is awkward,” they say. “I was paid for one.” The gun moves from your face to your face. “So. Which of you is real?”`,
      choices: [
        ['“I am.”', 'You step forward. Whatever your name is, it belongs to someone who does this.', { nerve: 2, end: (c) => (c.stat('heart') >= 2 || c.trust('A') >= 2 ? 'understudy' : 'curtain') }],
        ['Point at the other one', 'You point. So do they, at the same instant and with the same finger. It’s a flawless performance.', { wit: 1, end: 'mirrorend' }],
        ['Bow, and start applauding', '“Bravo,” you say, clapping. “Wonderful. And *scene*.” There’s a long and very confused silence.', { wit: 1, nerve: 1, end: 'curtain' }, (c) => c.has('actor') || c.stat('wit') >= 2],
      ] },
  },
  endings: {
    testify: { title: 'The Whole Truth', tone: 'bright', text: (c) => `It takes eleven minutes to say and four years to finish, in courtrooms and newspapers and a great many cold corridors. You never once change your story, because it’s true.\n\nOn the day it ends, ${c.A.first} is waiting on the steps with ${c.A.quirk}. “You could’ve just forgotten,” ${c.A.sub} ${c.A.v('says', 'say')}.\n\n“I tried that,” you say. “It didn’t suit me.”` },
    bluffed: { title: 'The Best Lie Ever Told', tone: 'bittersweet', text: (c) => `You don’t remember a thing, so you make it up. By sheer bad luck for them, you get it almost exactly right. They go white. They say far too much. ${c.B.first}’s recorder catches every word.\n\nLater ${c.B.first} asks how you knew. You think about it for a long time. “I didn’t,” you say. “But I think somebody I used to be was helping.”` },
    haunted: { title: 'A Quiet Life', tone: 'dark', text: () => `They believe you. They pat your cheek, finish their drink and leave, and you’re safe.\n\nYou take a house by the sea and a job among books. It’s a good life. But every year on the same night, you wake at midnight and you see that face, and you know that somewhere it’s sleeping perfectly well.` },
    free: { title: 'Clean Slate', tone: 'strange', text: (c) => `It’s the easiest thing you’ve ever said, because it’s true. They study you for a full minute, then laugh with relief and go down in the lift, out of your life.\n\n${c.A.first} finds you there at dawn. You’ve pushed the vial, or what’s left of the question, off the edge of the roof. “Who do you want to be, then?” ${c.A.sub} ${c.A.v('asks', 'ask')}. And you realise that you get to choose.` },
    together: { title: 'Lights Out', tone: 'bright', text: (c) => `${c.A.first} hits the switch. In the dark there’s a scuffle, a shout, the crash of two glasses, and the click of one very satisfying pair of handcuffs.\n\nWhen the lights come up, ${c.B.first} is smiling for possibly the first time ever, and ${c.A.first} is holding your hand and hasn’t noticed. You decide not to mention it.` },
    partner: { title: 'Nine Years and a Handshake', tone: 'bright', text: (c) => `The necklace is back in its case by morning. Nobody can explain how. There’s a small paper swan where the thief ought to be.\n\nThree weeks later a letter comes from ${c.B.name}. “We’re opening an agency,” it says. “We find things that clever people have stolen. I need somebody who thinks like you. Bring your own passports.”` },
    honest: { title: 'The Honest Thief', tone: 'bittersweet', text: (c) => `${c.B.first} looks at the necklace, then at you. “They’ll still want to charge the person who took it,” ${c.B.sub} ${c.B.v('says', 'say')}. “But I’ve been looking at you all week, and I don’t think that person’s here any more.”\n\nYou’re given until sunrise. You take one suitcase and no names at all. It’s the lightest you’ve ever felt.` },
    legend: { title: 'Gone by Morning', tone: 'strange', text: (c) => `By dawn there are three stories about how you got off that roof, and all of them are impossible. ${c.B.first} keeps a photograph of an empty flagpole on the office wall.\n\nEvery year on the same date, a postcard arrives there from somewhere warm. It never says anything. It’s just a drawing of a pair of hands, waving.` },
    caught: { title: 'One Step Short', tone: 'dark', text: (c) => `You nearly make it. That’s what you tell people later, in the visiting room: you very nearly did.\n\n${c.B.first} comes on the first Sunday of every month and brings a crossword. “Seven letters,” ${c.B.sub} ${c.B.v('says', 'say')}. “*Undone by haste*.” You both know that it isn’t in the puzzle.` },
    understudy: { title: 'Top of the Bill', tone: 'bright', text: (c) => `The gun swings to you, and that’s the half-second ${c.A.first} needs. The fire extinguisher makes a noise like a very large full stop.\n\n“You were going to die for me,” says your double, shaking. You think about it. “No,” you say. “I was going to be *convincing*.” They tell you your real name then. It suits you. Six months later it’s in lights.` },
    curtain: { title: 'Curtain Call', tone: 'strange', text: () => `Nobody has ever applauded this person before. They lower the gun an inch to think about it, and an inch is all it takes: your double dives left, you dive right, and suddenly there are two of you running in opposite directions, both laughing.\n\nYou never see the other one again. Sometimes, though, there’s a stranger’s reflection in a shop window who tips a hat at you.` },
    mirrorend: { title: 'Which Is Which', tone: 'dark', text: (c) => `They can’t decide. By the time the police arrive, summoned by ${c.A.first}, nobody can, and that includes the police.\n\nTwo people give two identical statements. One of them goes home to a big house, and the other to a small one. Late at night, brushing your teeth, you sometimes look up and wonder if you got into the right taxi.` },
  },
};
