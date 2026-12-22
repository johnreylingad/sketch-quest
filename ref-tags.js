/* Starter tags for reference photos, and the scoring that turns a picture's vector into suggested tags.
   Each picture is compared with the `pos` phrases and the `neg` phrases. A tag is suggested when enough of
   the match goes to the pos phrases (`min`, from 0 to 1). `needs` limits a tag to pictures that already got
   one of the listed tags. The `min` values were tuned on 600 everyday photos (COCO val2017). The vectors of these phrases are in ref-vectors.js. After changing a phrase,
   rebuild that file with tools/build-vectors.html. */
const REF_GROUPS = ['Subject', 'People', 'Body part', 'Pose', 'Clothing', 'Architecture', 'Light and view', 'My tags'];
const REF_MODEL = 'Xenova/mobileclip_s0';
const REF_GENERIC = ['a photo', 'a photo of something', 'a picture', 'a photo of a person', 'a photo of an animal', 'a photo of an object', 'a photo of a building', 'a photo of a room', 'a photo of a landscape'];
const refPhrases = name => [`a photo of ${name}`, `${name}`];

const REF_TAGS = (() => {
  const T = (group, id, name, pos, neg, o) => Object.assign({id, name, group, pos, neg, min: .5, needs: null}, o || {});
  const subj = {
    human: ['a photo of a person', 'a photo of people', 'a close-up photo of a human hand or foot'],
    animal: ['a photo of an animal', 'a photo of a bird', 'a photo of a dog or a cat'],
    plant: ['a photo of a plant', 'a photo of flowers', 'a photo of a tree'],
    object: ['a photo of an object', 'a still life photo of household objects', 'a product photo of a tool'],
    food: ['a photo of food', 'a photo of fruit', 'a photo of a meal'],
    vehicle: ['a photo of a vehicle', 'a photo of a car', 'a photo of a motorcycle or a bicycle', 'a photo of a boat, a train or a plane'],
    building: ['a photo of a building', 'a photo of a house from outside', 'a photo of the outside of a church or a temple'],
    interior: ['a photo of the inside of a room', 'a photo of a living room', 'a photo of the inside of a large hall'],
    landscape: ['a photo of a landscape', 'a photo of mountains', 'a photo of the sea and a beach'],
    street: ['a photo of a city street', 'a photo of a street with shops and people']
  };
  const all = Object.values(subj).flat();
  const S = (id, min) => T('Subject', id, id, subj[id], all.filter(p => !subj[id].includes(p)), {min});
  const H = {needs: ['human']};
  const B = {needs: ['building', 'interior', 'street']};
  const parts = {
    portrait: ['a portrait photo of a face', 'a headshot of a person'],
    fullbody: ['a full body photo of a person from head to feet'],
    torso: ['a photo of a bare torso', 'a photo of the upper body of a person'],
    hands: ['a close-up photo of hands', 'a close-up photo of a hand'],
    feet: ['a close-up photo of feet', 'a close-up photo of a bare foot']
  };
  const allParts = Object.values(parts).flat();
  const Bp = (id, name, min) => T('Body part', id, name, parts[id], allParts.filter(p => !parts[id].includes(p)), {min, ...H});
  const poses = {
    standing: ['a photo of a person standing'],
    sitting: ['a photo of a person sitting', 'a photo of a person sitting on a chair'],
    lying: ['a photo of a person lying down'],
    crouching: ['a photo of a person crouching', 'a photo of a person kneeling'],
    action: ['a photo of a person running', 'a photo of a person jumping', 'an action photo of an athlete'],
    dance: ['a photo of a dancer dancing', 'a photo of a ballet dancer']
  };
  const allPoses = [...Object.values(poses).flat(), 'a close-up photo of a face', 'a close-up photo of hands'];
  const Po = (id, name, min) => T('Pose', id, name, poses[id], allPoses.filter(p => !poses[id].includes(p)), {min, ...H});
  return [
    S('human', .1), S('animal', .3), S('plant', .15), S('object', .5), S('food', .6), S('vehicle', .2), S('building', .1), S('interior', .2), S('landscape', .1), S('street', .1),
    T('People', 'female', 'female', ['a photo of a woman', 'a photo of a girl'], ['a photo of a man', 'a photo of a boy'], {min: .7, ...H}),
    T('People', 'male', 'male', ['a photo of a man', 'a photo of a boy'], ['a photo of a woman', 'a photo of a girl'], {min: .75, ...H}),
    T('People', 'child', 'child', ['a photo of a child', 'a photo of a baby'], ['a photo of an adult', 'a photo of a man', 'a photo of a woman'], {min: .85, ...H}),
    T('People', 'elderly', 'elderly', ['a photo of an elderly person', 'a photo of an old man', 'a photo of an old woman'], ['a photo of a young person', 'a photo of a man', 'a photo of a woman', 'a photo of a child'], {min: .95, ...H}),
    T('People', 'group', 'group', ['a photo of a group of people', 'a photo of a crowd'], ['a photo of one person', 'a photo of a person alone'], {min: .3, ...H}),
    Bp('portrait', 'portrait', .3), Bp('fullbody', 'full body', .3), Bp('torso', 'torso', .8), Bp('hands', 'hands', .6), Bp('feet', 'feet', .7),
    T('Body part', 'back', 'back view', ['a photo of a person seen from behind', "a photo of a person's back"], ['a photo of a person facing the camera', 'a photo of a face', 'a photo of a person seen from the side'], {min: .9, ...H}),
    Po('standing', 'standing', .2), Po('sitting', 'sitting', .25), Po('lying', 'lying down', .2), Po('crouching', 'crouching', .3), Po('action', 'action', .6), Po('dance', 'dance', .6),
    T('Clothing', 'clothes', 'clothes', ['a photo of a person wearing clothes', 'a fashion photo of an outfit'], ['a photo of a naked person', 'a close-up photo of a face', 'a close-up photo of hands', 'a close-up photo of feet'], {min: .6, ...H}),
    T('Clothing', 'drapery', 'drapery', ['a photo of draped fabric with folds', 'a photo of a flowing dress with many folds'], ['a photo of a person', 'a photo of a person wearing a t-shirt and jeans', 'a photo of an object', 'a photo of a room', 'a photo of a landscape', 'a photo of an animal', 'a photo of a building'], {min: .85}),
    T('Clothing', 'shoes', 'shoes', ['a photo of shoes', 'a photo of boots'], ['a photo of a person', 'a photo of an object', 'a photo of bare feet', 'a photo of a room', 'a photo of a landscape', 'a photo of an animal', 'a photo of a building'], {min: .9, ...H}),
    T('Clothing', 'hat', 'hat', ['a photo of a person wearing a hat', 'a photo of a hat'], ['a photo of a person', 'a photo of a person with bare hair', 'a photo of an object', 'a photo of a room', 'a photo of a landscape', 'a photo of an animal', 'a photo of a building'], {min: .85, ...H}),
    T('Architecture', 'facade', 'façade', ['a photo of the front facade of a building'], ['a photo of the inside of a room', 'a photo of a city skyline', 'a photo of a city street', 'a photo of a staircase', 'a photo of a roof'], {min: .3, ...B}),
    T('Architecture', 'staircase', 'staircase', ['a photo of a staircase', 'a photo of stairs'], ['a photo of a building', 'a photo of a room', 'a photo of a city street', 'a photo of a facade'], {min: .85, ...B}),
    T('Architecture', 'doors', 'doors and windows', ['a photo of a door', 'a photo of a window'], ['a photo of a building', 'a photo of a room', 'a photo of a city street', 'a photo of a city skyline'], {min: .9, ...B}),
    T('Architecture', 'roof', 'roof', ['a photo of a roof', 'a photo of rooftops'], ['a photo of a building', 'a photo of a room', 'a photo of a city street', 'a photo of a city skyline'], {min: .9, ...B}),
    T('Architecture', 'column', 'column', ['a photo of columns', 'a photo of a building with classical columns'], ['a photo of a building', 'a photo of a modern building', 'a photo of a room', 'a photo of a city street'], {min: .95, ...B}),
    T('Architecture', 'skyline', 'skyline', ['a photo of a city skyline', 'an aerial photo of a city'], ['a photo of a building', 'a photo of a room', 'a photo of a city street', 'a photo of a landscape', 'a photo of a facade'], {min: .2, needs: ['building', 'street', 'landscape']}),
    T('Light and view', 'shadows', 'strong shadows', ['a photo with strong dramatic shadows', 'a high contrast photo with hard light'], ['a photo with soft even light', 'a photo with flat light', 'a photo'], {min: .85}),
    T('Light and view', 'silhouette', 'silhouette', ['a photo of a dark silhouette against a bright background'], ['a photo with soft even light', 'a photo', 'a photo with strong dramatic shadows'], {min: .85}),
    T('Light and view', 'closeup', 'close-up', ['a close-up photo', 'a macro photo'], ['a wide angle photo', 'a photo taken from far away', 'a photo'], {min: .85}),
    T('Light and view', 'above', 'from above', ['a photo taken from above looking down', 'a top-down view'], ['a photo taken at eye level', 'a photo taken from below looking up', 'a photo'], {min: .85}),
    T('Light and view', 'below', 'from below', ['a photo taken from below looking up', 'a low angle photo'], ['a photo taken at eye level', 'a photo taken from above looking down', 'a photo'], {min: .9})
  ];
})();

const RefScore = (() => {
  const enc = f => { let m = 0; for (const x of f) m = Math.max(m, Math.abs(x)); let s = ''; for (const x of f) s += String.fromCharCode(Math.round(x / m * 127) + 128); return btoa(s); };
  const dec = b => { const s = atob(b), v = new Float32Array(s.length); let n = 0; for (let i = 0; i < s.length; i++) { v[i] = s.charCodeAt(i) - 128; n += v[i] * v[i]; } n = Math.sqrt(n) || 1; for (let i = 0; i < v.length; i++) v[i] /= n; return v; };
  const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  const cache = {};
  const phrase = p => cache[p] || (cache[p] = dec(REF_VECS.phrases[p]));
  const SCALE = 100;
  /* share of the match that goes to the positive vectors, from 0 to 1 */
  function share(img, pos, neg) {
    const P = pos.map(v => SCALE * dot(img, v)), N = neg.map(v => SCALE * dot(img, v)), m = Math.max(...P, ...N);
    const s = a => a.reduce((t, x) => t + Math.exp(x - m), 0);
    return s(P) / (s(P) + s(N));
  }
  const starter = (img, t) => share(img, t.pos.map(phrase), t.neg.map(phrase));
  const custom = (img, vecs) => share(img, vecs, REF_GENERIC.map(phrase));
  // searching ticks more pictures because you confirm them; new uploads need a stronger match
  const CUSTOM_MIN = .7, CUSTOM_AUTO = .9;
  /* tags: the live tag list ({id, vecs?}). Returns the ids to suggest for one picture. */
  function suggest(img, tags) {
    const live = new Set(tags.map(t => t.id)), hit = new Set();
    for (const t of REF_TAGS) {
      if (t.needs && !t.needs.some(n => hit.has(n))) continue;
      if (starter(img, t) >= t.min) hit.add(t.id);
    }
    for (const t of tags) if (t.vecs && custom(img, t.vecs) >= CUSTOM_AUTO) hit.add(t.id);
    return [...hit].filter(id => live.has(id));
  }
  return {enc, dec, dot, share, starter, custom, suggest, CUSTOM_MIN};
})();
