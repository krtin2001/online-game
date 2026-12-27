/**
 * Hand-built meaning graph. One line per hub: "hub: neighbour neighbour …".
 * The heading says what the link *means*, so the game can explain every step.
 */

/** hub + neighbour = one word or fixed phrase ("sun" + "flower"). */
export const COMPOUND_AFTER = `
sun: flower light day rise burn glasses set shine beam screen
moon: light beam stone walk
rain: bow coat drop fall forest water storm
snow: ball man flake storm drop board
star: fish light dust ship
fire: place work fly man wood engine side ball
water: fall melon colour proof wheel mill lily
air: port plane craft line ship
book: worm shop case mark shelf keeper
butter: fly cup milk scotch
door: bell step way knob mat
foot: ball print step path note bridge
hand: bag shake writing made stand cuff ball
head: line light band ache phone master stone
eye: lash brow ball lid
ear: ring phone drum wig ache
tooth: paste brush pick ache
finger: nail print tip
hair: cut brush pin style dresser
back: pack ground bone yard gammon
base: ball
basket: ball
bed: room time spread rock side
bath: room tub robe
birth: day place mark stone
black: bird board berry smith mail
blue: bell bird berry print
green: house
bull: dog frog
cat: walk fish nap
cup: cake board
day: light dream break time
dragon: fly fruit
earth: quake worm
egg: shell plant cup
farm: house yard land
finger: print nail
gold: fish smith mine
grand: father mother stand
grass: hopper land
honey: comb moon bee suckle
horse: shoe power back radish
house: boat work hold wife plant
ice: berg cream skate box
jelly: fish bean
key: board hole ring stone
lady: bird
life: boat guard time style
light: house bulb year
lip: stick
milk: shake man maid tooth
news: paper letter
night: mare gown fall club
over: coat board time
pan: cake
paper: clip back weight
pea: nut cock
pine: apple cone
play: ground time house mate wright
pop: corn
post: card man box office
sand: castle paper box stone storm
sea: side weed horse shell shore gull food
shoe: lace horn box
silk: worm
skate: board
soft: ware ball
space: ship suit craft
spider: web man
straw: berry
sweet: heart corn
table: cloth spoon tennis
tea: pot cup spoon bag
thunder: storm bolt
time: table piece
tooth: brush
tree: house top
wall: paper flower
watch: man dog tower
wheel: chair barrow
wild: life flower cat
wind: mill screen sock surf
wood: pecker land work
work: shop man
church: yard bell
clock: work tower
cross: word road bow
drum: stick beat
gate: way keeper
ghost: writer town
hot: dog house plate
lamp: shade post
lock: smith
note: book pad
pass: port word
pin: ball wheel
pocket: watch
ring: master leader
road: side block
rose: bud
sail: boat
school: teacher yard bag
ship: wreck yard mate
silver: smith ware fish
sky: line lark scraper diving
stair: case way
steam: boat roller
stone: wall
sword: fish
fox: glove trot
gum: drop
card: board
candle: light stick
cheese: cake cloth
dish: cloth washer
fairy: tale
false: hood
finger: tip
tug: boat
tip: toe
toad: stool
trap: door
under: ground
up: stairs
draw: bridge
motor: cycle way
mush: room
off: spring
turtle: neck dove
hedge: hog row
`;

/** Things that naturally belong together. */
export const ASSOCIATED = `
bee: honey hive flower sting queen wax
queen: king crown palace chess castle
king: crown throne castle palace chess
castle: moat tower knight dragon drawbridge
knight: sword armour horse shield dragon
dragon: fire cave treasure scale
treasure: gold map pirate chest island
pirate: ship parrot island rum hook flag
island: palm beach ocean coconut
ocean: wave whale salt ship shark tide coral
beach: sand sun wave towel shell
desert: camel sand cactus oasis heat
winter: snow ice coat frost scarf
summer: sun holiday beach heat
autumn: leaf harvest pumpkin rake
spring: flower rain lamb blossom
snow: sled ski mountain penguin
mountain: goat climb peak snow valley
forest: tree owl mushroom deer fox
tree: leaf root branch apple bark bird
garden: flower rose hedge spade gnome
flower: petal bee rose vase scent
rose: thorn garden love red
bird: nest feather wing egg song
owl: night wisdom barn feather
egg: hen nest omelette bacon
farm: cow tractor barn hen hay
cow: milk grass farm bell
milk: cream cheese cereal cow
cheese: mouse cracker milk pizza
mouse: cheese cat trap hole
cat: whisker mouse milk purr
dog: bone lead kennel bark
bone: skeleton dog dinosaur
skeleton: bone skull museum
museum: painting statue dinosaur history
dinosaur: fossil egg bone museum
bread: butter toast baker crumb
baker: oven bread flour cake
cake: candle icing birthday party
candle: flame wax birthday wick
party: balloon music cake guest dance
balloon: helium party string sky
music: piano song dance violin band
piano: key music pedal concert
guitar: string rock band
violin: bow string orchestra
orchestra: conductor violin concert
dance: ballet music floor shoe
theatre: stage curtain actor ticket
actor: film stage script costume
film: camera popcorn screen star
camera: photo lens flash film
photo: frame album camera memory
artist: paint brush canvas easel
paint: brush colour wall artist
school: pupil desk lesson bell teacher
teacher: chalk lesson pupil school
book: page library story author chapter
library: book silence shelf
story: fairy author dragon hero
author: pen story novel
pen: ink paper letter
letter: stamp envelope post pen
detective: clue mystery hat pipe
clue: detective crossword mystery
magic: wand wizard spell rabbit
wizard: wand spell beard tower
witch: broom cauldron cat spell
rabbit: carrot burrow hat ear
carrot: rabbit soup snowman orange
kitchen: chef oven spoon knife
chef: knife kitchen recipe hat
soup: spoon bowl bread
tea: biscuit kettle lemon cup
coffee: bean mug morning
lemon: sour tea juice yellow
breakfast: egg toast cereal morning
picnic: basket blanket sandwich ant
hospital: nurse doctor bed ambulance
doctor: nurse medicine hospital patient
space: rocket planet alien star astronaut
astronaut: rocket moon helmet space
rocket: launch moon space fuel
planet: orbit ring moon telescope
telescope: star lens planet
moon: night tide wolf rocket
wolf: moon howl pack forest
night: owl moon dream star
dream: pillow sleep night cloud
sleep: pillow bed dream snore
bed: pillow blanket sheet
cloud: rain sky silver
rain: umbrella puddle cloud
umbrella: rain handle beach
storm: thunder lightning wind
wind: kite sail flag
kite: string wind tail
train: track station ticket whistle
station: platform train clock
airport: plane suitcase passport pilot
suitcase: holiday lock passport
bicycle: wheel pedal bell helmet
car: wheel engine road garage
road: map car bridge
map: compass treasure road
compass: north map needle
needle: thread haystack pine sewing
thread: needle button spool
button: shirt thread coat
shoe: lace sock heel foot
bank: money river robber
money: coin purse bank wallet
gold: ring crown coin medal
ring: finger diamond wedding bell
wedding: bride ring cake dress
diamond: ring jewel mine
clock: tick hand alarm tower
alarm: clock bell fire
bridge: river troll toll
river: bridge boat fish bank
boat: oar sail anchor river
anchor: chain ship boat
fish: hook river scale fin
circus: clown tent acrobat ring
clown: nose circus balloon
nose: smell clown face
football: goal referee boot whistle
tennis: racket net ball serve
chess: pawn king board bishop
puzzle: jigsaw piece crossword maze
ghost: sheet haunted house chain
spider: web leg silk fly
bat: cave vampire ball wing
vampire: garlic fang bat cape
hero: cape villain medal
volcano: lava ash eruption island
elephant: trunk tusk memory ear
monkey: banana tree tail
banana: peel monkey yellow
penguin: ice waddle fish
frog: pond leap lily
pond: duck frog lily
duck: pond feather bread
sheep: wool lamb shepherd
wool: jumper knit sheep
glass: window mirror bottle
mirror: reflection glass bathroom
window: curtain glass view
fire: smoke ash flame match
pizza: cheese oven slice
apple: core pie tree orchard
grape: wine vine raisin
wine: cork grape glass cellar
football: stadium
judge: court wig hammer
hammer: nail toolbox judge
nail: hammer finger polish
computer: mouse keyboard screen code
robot: metal future factory
soldier: army uniform medal
garage: car
scarecrow: field crow straw
crow: feather black
`;

/** neighbour is a kind of hub. */
export const KIND_OF = `
fruit: apple banana grape lemon cherry peach mango pear plum
vegetable: carrot potato onion pea cabbage pumpkin
flower: rose tulip daisy lily orchid
tree: oak pine palm willow maple
bird: owl eagle parrot penguin duck crow robin
insect: bee ant butterfly beetle moth
fish: shark salmon trout tuna
instrument: piano guitar violin drum flute harp trumpet
colour: red blue green yellow purple orange pink
metal: gold silver iron copper tin
weather: rain snow wind storm fog
furniture: chair table bed desk sofa
jewel: diamond ruby pearl emerald
drink: tea coffee juice wine milk
dessert: cake pie jelly trifle
clothing: shirt coat dress sock scarf
sport: tennis football golf boxing
dance: ballet tango waltz
shape: circle square triangle star
planet: earth mars saturn venus
reptile: snake lizard turtle crocodile
tool: hammer saw spade drill
building: castle church barn palace school
vehicle: car train bicycle boat bus
season: winter summer spring autumn
emotion: love anger joy fear
game: chess tag poker
`;

/** neighbour is part of hub. */
export const PART_OF = `
house: roof door window chimney wall
face: nose eye mouth chin
hand: finger thumb palm
foot: toe heel ankle
tree: leaf root branch trunk
flower: petal stem
bird: wing beak feather
fish: fin gill scale
car: wheel engine seat
ship: mast deck anchor sail
book: page chapter cover spine
guitar: string neck
shirt: collar sleeve button
clock: hand face
castle: tower gate dungeon
bicycle: pedal chain wheel saddle
play: act scene
week: day monday friday
year: month week
crown: jewel
sandwich: bread
body: leg arm knee heart
leg: knee ankle
elephant: trunk
`;

export const MAKES = `
bee: honey
spider: web
cow: milk
hen: egg
baker: bread
oven: heat
cloud: rain
sheep: wool
grape: wine
milk: cheese butter
flour: bread
sand: glass
wood: paper
author: novel
sun: heat
fire: ash smoke
artist: painting
volcano: lava
seed: plant
caterpillar: butterfly
egg: omelette
potato: chip
apple: cider
wax: candle
gold: ring
`;

export const OPPOSITES = `
day night
hot cold
sun moon
king queen
winter summer
spring autumn
black white
heaven hell
love hate
sweet sour
light dark
north south
east west
city country
hero villain
laugh cry
soft hard
wet dry
fire ice
young old
fast slow
war peace
friend enemy
open shut
rich poor
sharp blunt
clean dirty
early late
empty full
heavy light
high low
loud quiet
mountain valley
question answer
begin end
buy sell
give take
floor ceiling
truth lie
arrive leave
land sea
win lose
push pull
awake asleep
giant dwarf
joy sorrow
smooth rough
wild tame
brave timid
`;

export const SYNONYMS = `
ocean sea
road street
stone rock
coat jacket
infant baby
present gift
forest wood
rabbit hare
boat ship
doctor physician
jewel gem
error mistake
angry cross
happy glad
quick fast
silent quiet
story tale
begin start
cap hat
sofa couch
pupil student
shout yell
fear terror
enormous giant
puzzle riddle
journey trip
wealthy rich
smart clever
bucket pail
garbage rubbish
harbour port
scent smell
dirt mud
leap jump
sorrow grief
joy delight
ghost spirit
peak summit
path trail
film movie
photo picture
jumper sweater
robber thief
thief burglar
`;
