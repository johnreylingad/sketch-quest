/* "What should I draw?" prompts, by category and difficulty (1 to 5 stars).
   Each level is a list of subjects separated by "|". Twists are added on top. */
const PROMPTS = {
  object: {
    name: 'Objects',
    1: 'a closed book|a cardboard box|a coffee mug|a brick|a dice|a tissue box|a matchbox|a ball|a can of soda|a candle|a phone lying flat|a sugar cube stack|an egg|a wooden block|a jar with a lid|a bar of soap|a plain drinking glass',
    2: 'an electric kettle|a desk lamp|a wooden chair|a stool|a teapot|a stapler|a flashlight|a padlock|a bottle with a cork|a toaster|a hammer|a wine glass|a pencil sharpener|a rubber duck|a lunch box|a laptop half open|a speaker',
    3: 'a backpack|a pair of scissors|an open umbrella|a camera|a bicycle helmet|a guitar|a sewing machine|a pair of headphones|an alarm clock|a fan|a pot with a lid and handles|a game controller|a drill|a watering can|a folding chair|a microphone on a stand|an office chair',
    4: 'a sneaker|a houseplant in a pot|a crumpled paper bag|a leather boot|a bunch of keys|a jacket on a hanger|a pineapple|a bicycle|a motorcycle helmet|a pile of laundry|a knitted sweater|a bouquet of flowers|a stack of open books|a lobster or crab|a typewriter|a vintage radio|a cast iron pan with eggs',
    5: 'your hand holding a pen|a full bicycle with rider|a car from three-quarter view|a cat curled up|a dog sitting|a glass bottle with reflections|a drum kit|a vintage motorcycle|a messy kitchen sink|a shell collection|a crushed soda can|a reclining chair with a blanket|a horse|an owl on a branch|a pair of hands tying shoelaces|your own face in a mirror|a chess set mid-game'
  },
  scene: {
    name: 'Scenes',
    1: 'three boxes on a table|a cup and a book|a fruit bowl|your keyboard and mouse|a shelf with jars|two mugs side by side|a bed seen from the door|a stack of plates|a window and its frame|a table and one chair|a pencil cup and notebook',
    2: 'a corner of your room|your desk from above|a bathroom sink|your fridge door|a kitchen counter|a hallway with a door at the end|a doorway into the next room|your shoes by the door|a bookshelf|your bed with pillows|a laundry basket|a dining table set for two|a staircase at home',
    3: 'a café table with cups|a bus stop|a parked car on the street|a garden bench under a tree|a grocery shelf|a classroom or office desk row|a parking lot corner|a balcony with plants|a corridor in 1-point perspective|a kitchen in 2-point perspective|a playground slide|a market stall|a train platform',
    4: 'a street with parked cars|a park with paths and trees|a busy café interior|a convenience store from outside|a beach with umbrellas|a river with a bridge|a backyard with laundry hanging|a gas station|a library reading room|a gym with equipment|a bicycle rack with bikes|a rooftop with water tanks|a covered market',
    5: 'a crowded plaza|a train interior with passengers|a night street with lamp light|a festival or fair|a busy intersection from above|a restaurant kitchen in action|a harbour with boats|a mountain town on a slope|a rainy street with reflections|a stadium crowd|a forest path with light through the trees|a construction site with cranes|a market at night'
  },
  building: {
    name: 'Buildings',
    1: 'a garden shed|a dog house|a simple box house|a kiosk|a garage|a phone booth|a bus shelter|a water tank on legs|a mailbox on a post|a simple gable-roof cabin|a shipping container',
    2: 'a two-storey house|a corner shop|a small chapel|a beach hut row|a gas station canopy|a farmhouse with a porch|a lighthouse|a log cabin|a barn|a townhouse front|an apartment block from the front|a garden pavilion|a carport',
    3: 'a three-storey apartment with balconies|a school building|a fire station|a train station entrance|a modern house with a flat roof|a café with an awning|a row of townhouses in perspective|a bridge over a river|a stair tower|a parking garage|a windmill|a pagoda|a covered walkway',
    4: 'a church façade|a museum entrance|a skyscraper from street level|a stadium|a library with columns|a mall entrance with people|a Spanish colonial house|a temple with steps|a city hall|a glass office tower|a tree house|a hospital wing|an old stone castle wall',
    5: 'a cathedral façade with rose window|a street of old shophouses|a famous landmark in your city|a skyline at sunset|an exploded axonometric of a house|a sectional perspective of a two-storey house|a busy intersection with buildings|a mosque with domes and minarets|a Gothic arch interior|a stadium from above|a hillside village|an airport terminal interior|a bridge with cables'
  }
};

/* Twists by difficulty: easier levels get gentler twists. [text, extra minutes] */
const TWISTS = {
  1: [['from the front', 0], ['from above', 0], ['as simple boxes and cylinders first', 0], ['in 5 minutes', -5], ['with one light source', 2], ['three times, each from a new angle', 4], ['using only straight lines', 0], ['in line only, no shading', 0]],
  2: [['in 2-point perspective', 2], ['from below', 0], ['with cast shadows', 3], ['in 10 minutes', 0], ['with three line weights', 0], ['in 1-point perspective', 0], ['as a blind contour first, then properly', 3], ['in 3 values: white, gray and black', 3]],
  3: [['in 2-point perspective with shadows', 3], ['from a low angle', 0], ['with hatching for all values', 3], ['in two versions: 5 minutes and 15 minutes', 5], ['at night with one lamp', 3], ['from above at 45 degrees', 0], ['with a person for scale', 3], ['with textures on every surface', 4]],
  4: [['from a dramatic low angle', 0], ['in 3-point perspective', 3], ['with full value from light to dark', 5], ['as quick thumbnails first, then a finished drawing', 5], ['in morning light with long shadows', 3], ['with people and entourage', 4], ['from memory, then check against the real thing', 5], ['in ink with no erasing', 0]],
  5: [['in 3-point perspective with full value', 5], ['from a bird\'s-eye view', 3], ['with a strong focal point and quiet background', 4], ['as a presentation-quality drawing', 8], ['in two lighting conditions side by side', 6], ['on location, from life', 5], ['in ink with no erasing', 0], ['with dramatic light and deep shadow', 5]]
};
const PROMPT_MIN = {1: 8, 2: 12, 3: 15, 4: 20, 5: 25};

/* The levels that suit you, by the number of guided sessions you've done. */
function suggestedLevels(done) {
  if (done < 3) return [1, 2];
  if (done < 6) return [2, 3];
  return [3, 4, 5];
}

function rollPrompt(cat, level, done) {
  const cats = Object.keys(PROMPTS);
  const r = a => a[Math.floor(Math.random() * a.length)];
  const c = cat === 'any' ? r(cats) : cat;
  const lv = level === 'auto' ? r(suggestedLevels(done || 0)) : +level;
  const subject = r(PROMPTS[c][lv].split('|'));
  const tw = r(TWISTS[lv]);
  return {cat: c, level: lv, subject, twist: tw[0], min: Math.max(5, PROMPT_MIN[lv] + tw[1])};
}
