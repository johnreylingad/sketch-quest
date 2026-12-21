/* Sketch Quest curriculum.
   36 weeks in 3 grades. Each week has 5 main exercises (used Mon, Wed, Thu, Sat, Sun)
   and 2 architecture exercises (used Tue and Fri), plus one milestone for each track.
   Exercise format: [title, how to do it, minutes]. */
const GRADES = [
  {n: 1, name: 'Grade 1', sub: 'Lines, shapes and basic forms', color: '#ff5a36'},
  {n: 2, name: 'Grade 2', sub: 'Perspective, light and shading', color: '#f5a623'},
  {n: 3, name: 'Grade 3', sub: 'Gesture, figures, people and places', color: '#2bb673'}
];

const WEEKS = [
/* ---------------- Grade 1 ---------------- */
{t: 'Confident lines', f: 'Draw from the shoulder, not the wrist. Speed gives smooth lines.',
 ex: [
  ['Ghosted lines', 'Mark two dots. Hover the pen over the path 3 times, then draw one quick line through both. Fill a page with 40 lines in all directions.', 10],
  ['Lines through points', 'Scatter 3 dots in a row that are almost straight. Draw one confident line through all three. Do 30, and don\'t go over a line twice.', 10],
  ['Parallel hatching', 'Fill 10 small boxes with evenly spaced parallel lines. Keep the spacing even, then try each box at a different angle.', 10],
  ['Curves and arcs', 'Ghost then draw smooth C and S curves between two dots. 30 curves, from the shoulder.', 10],
  ['Line confidence page', 'Mix it all: straight lines, curves and hatching on one page. Circle your 5 best lines.', 10]
 ],
 ar: [
  ['Line weight', 'Draw 5 rectangles as if they were walls in a plan. Outline each with a heavy line, add doors and windows with medium lines and furniture with light lines.', 12],
  ['Architect lettering', 'Draw guide lines 5 mm apart. Write the alphabet in upright capitals, then the phrase "SKETCH QUEST PLAN 1:100" three times.', 12]
 ],
 ms: 'A page of 40 ghosted lines with almost no wobble',
 ma: 'Three line weights that are clearly different on one drawing'},

{t: 'Ellipses and circles', f: 'Circles are drawn, not traced. Go around 2 or 3 times, then commit.',
 ex: [
  ['Ghosted circles', 'Ghost the motion 2 or 3 times, then draw the circle in one go. Fill a page with 30 circles of different sizes.', 10],
  ['Ellipse ladder', 'Draw a vertical line and stack 8 ellipses on it, going from thin at the top to nearly round at the bottom. Keep the line through the middle of each.', 10],
  ['Ellipses in boxes', 'Draw 10 rectangles and fit an ellipse inside each one so that it touches all 4 sides.', 10],
  ['Tables of ellipses', 'Draw cups, bowls and plates from above at different angles. Focus only on the ellipses.', 10],
  ['Circles and lines mix', 'One page: 15 circles, 15 ellipses and 20 straight lines. Circle your best 3 of each.', 10]
 ],
 ar: [
  ['Material hatching 1', 'Draw 4 squares and fill them with brick, timber boards, concrete (dots and small triangles) and glass (diagonal streaks).', 12],
  ['Round things in plan', 'Draw a plan of a round table with 6 chairs, a spiral staircase and a round column grid. Use a light construction line first.', 12]
 ],
 ms: 'Ellipses that sit nicely on their center line',
 ma: 'A clear hatching legend for 4 materials'},

{t: 'Shapes and contours', f: 'Look at the object more than at the paper.',
 ex: [
  ['Blind contour', 'Draw your hand without looking at the paper for 2 minutes. Then do a shoe, then a mug. They will look odd, and that\'s the point.', 10],
  ['Modified contour', 'Draw your hand again, mostly looking at it and glancing at the paper only to place the pen. Keep one continuous line.', 10],
  ['Silhouettes', 'Choose 5 objects and fill in their outline as a solid dark shape. Get the shape right without any detail.', 10],
  ['Negative space', 'Draw the gaps between the legs of a chair instead of the chair itself. Then do the gaps between the leaves of a plant.', 10],
  ['Contour of a shoe', 'Draw one shoe in slow, careful contour lines, including the laces and seams.', 12]
 ],
 ar: [
  ['Door and window symbols', 'Draw plan symbols for a single door, double door, sliding door, window and stair (up arrow). Label each.', 12],
  ['Elevation of a door', 'Look at a real door and draw its front view: frame, panels, handle and hinges. Keep the lines straight and use line weight.', 12]
 ],
 ms: 'A blind contour and a modified contour of the same hand',
 ma: 'A sheet of plan symbols you could reuse'},

{t: 'Boxes in space', f: 'Everything is made of boxes. Draw through them and check that the edges converge.',
 ex: [
  ['Simple boxes', 'Draw 20 freehand boxes in rough perspective. Draw through them so you can see the hidden back edges.', 10],
  ['Box check', 'Draw 10 boxes, then extend their edges with a different color to see if they meet in sensible vanishing points.', 10],
  ['Rotated boxes', 'Draw a box, then the same box turned a little, 6 times in a row like a flip book.', 10],
  ['Stacked boxes', 'Stack 5 boxes of different sizes on top of each other, slightly out of line.', 10],
  ['Box objects', 'Draw a book, a phone, a microwave and a drawer, starting each one as a box.', 12]
 ],
 ar: [
  ['Furniture as boxes', 'Draw a bed, desk, wardrobe and sofa, each built from boxes first and refined after.', 12],
  ['Simple massing', 'Draw 3 boxes as building masses next to each other: one tall, one long and one small. Add the ground line.', 12]
 ],
 ms: '20 boxes with believable perspective',
 ma: 'A small group of building masses that feels solid'},

{t: 'Cylinders and cones', f: 'A cylinder is a box with ellipses at the ends. Match the ellipses to the axis.',
 ex: [
  ['Cylinder axis', 'Draw 15 cylinders at different angles. Draw the center axis first, then ellipses at 90 degrees to it.', 10],
  ['Cylinders in boxes', 'Draw a box, then fit a cylinder inside it. Do 8.', 10],
  ['Cones', 'Draw 10 cones, some pointing at you and some away, with correct ellipse bases.', 10],
  ['Bottles and cans', 'Draw 5 bottles and cans from life, built from cylinders.', 12],
  ['Forms mix', 'One page of boxes, cylinders and cones mixed together, overlapping.', 10]
 ],
 ar: [
  ['Columns', 'Draw 3 columns: a simple round one, one with a square base and capital, and one tapered. Use center lines.', 12],
  ['Round buildings', 'Draw a silo, a water tower and a round tower from your imagination using cylinders and cones.', 12]
 ],
 ms: 'Cylinders whose ellipses match the axis',
 ma: 'A column with a believable base and top'},

{t: 'Organic forms', f: 'Soft forms are still forms. Use contour lines that wrap around them.',
 ex: [
  ['Sausage forms', 'Draw 20 sausage shapes (bent tubes) and add contour lines that wrap around them.', 10],
  ['Spheres with contours', 'Draw 10 spheres and wrap each with 2 or 3 contour ellipses so it feels round.', 10],
  ['Fruit', 'Draw 3 pieces of fruit from life. Start with the simple form, then add details.', 12],
  ['Pillows and bags', 'Draw a pillow and a bag, showing how they sag and fold.', 12],
  ['Plants', 'Draw a houseplant. Leaves are flat, bent shapes, so draw the center vein first.', 12]
 ],
 ar: [
  ['Trees in plan', 'Draw 8 tree symbols for site plans, from a simple circle to a detailed canopy with a shadow.', 12],
  ['Trees in elevation', 'Draw 5 simple trees in side view: round, tall, spreading, palm and pine. Keep them light and simple.', 12]
 ],
 ms: 'Forms that clearly feel round thanks to contour lines',
 ma: 'A set of plan and elevation trees to reuse'},

{t: 'Combining forms', f: 'Break any object into simple forms, then join them.',
 ex: [
  ['Forms to objects', 'Draw a lamp, a kettle and a chair. Draw the simple forms lightly first, then the object over them.', 12],
  ['Intersections', 'Draw a cylinder going through a box, and a box going through a sphere. Find the line where they meet.', 10],
  ['Tools', 'Draw 3 tools (scissors, a hammer, pliers) from life, starting each with simple forms.', 12],
  ['Your shoe again', 'Draw your shoe again as forms first. Compare it with week 3.', 12],
  ['Free choice', 'Pick any object in the room and build it from forms.', 12]
 ],
 ar: [
  ['Building parts', 'Draw a pitched roof, a dormer window and a chimney as boxes and prisms joined together.', 12],
  ['Small house', 'Draw a small house from forms: the main box, the roof prism, the porch and the steps.', 12]
 ],
 ms: 'An object drawn over clear construction forms',
 ma: 'A small house that looks solid'},

{t: 'Measuring and proportion', f: 'Measure with your pencil at arm\'s length and compare.',
 ex: [
  ['Sight-size', 'Hold your pencil at arm\'s length to compare the width and height of a mug, then draw it with the same ratio.', 10],
  ['Angles', 'Hold the pencil along an edge of a table to read its angle, then copy that angle onto paper. Do 10 edges.', 10],
  ['Proportion check', 'Draw a chair, then check 3 proportions by measuring. Fix any that are off with a different color.', 12],
  ['Landmarks', 'Draw a window or a picture frame using key points first (corners and centers), then connect them.', 10],
  ['Still life layout', 'Arrange 3 objects. Block in only their size and position with light boxes.', 10]
 ],
 ar: [
  ['Measure a room', 'Pace out or measure your room, then draw its plan at a rough scale, including windows and doors.', 15],
  ['Facade proportions', 'Find a building (from a window or a photo) and draw its front elevation, measuring floor heights and window spacing by eye.', 12]
 ],
 ms: 'A chair drawn with correct proportions',
 ma: 'A room plan that matches the real room'},

{t: 'Still life in line', f: 'Overlap creates depth. Vary line weight so the near things are heavier.',
 ex: [
  ['Overlap', 'Arrange 3 objects that overlap. Draw them using only line, making the nearest one the heaviest.', 12],
  ['Kitchen still life', 'Draw a cup, a bowl and a spoon together in about 12 minutes.', 12],
  ['Desk still life', 'Draw whatever is on your desk right now in line only.', 12],
  ['Shoes and bag', 'Draw a pair of shoes and a bag together.', 12],
  ['Repeat still life', 'Draw Monday\'s setup again. It should feel easier.', 12]
 ],
 ar: [
  ['Interior corner', 'Draw a corner of your room as you see it: the floor line, the wall edges and one piece of furniture.', 12],
  ['Window detail', 'Draw a window up close: the frame, the sill and the glass reflections, with clear line weights.', 12]
 ],
 ms: 'A still life with clear overlap and line weight',
 ma: 'An interior corner that reads as 3D'},

{t: 'Value and hatching', f: 'Value is how light or dark something is. Hatching builds it up.',
 ex: [
  ['Value scale', 'Draw a strip of 7 boxes and fill them with pencil from white to black in even steps.', 10],
  ['Hatching scale', 'Draw the same 7-step scale using only hatching and cross-hatching.', 10],
  ['Stippling', 'Make a 5-step value scale using dots only.', 10],
  ['Shade a sphere', 'Draw a sphere with one light. Show the light side, shadow side and cast shadow.', 12],
  ['Value thumbnails', 'Draw 6 small boxes and put a quick 3-value sketch of a scene in each one.', 10]
 ],
 ar: [
  ['Material hatching 2', 'Draw stone, roof tiles, grass, water and metal panels in 5 squares. Use only line.', 12],
  ['Elevation with materials', 'Draw a small building elevation and fill each surface with its material hatching.', 15]
 ],
 ms: 'An even 7-step value scale in pencil and in hatching',
 ma: 'An elevation where materials are easy to tell apart'},

{t: 'Drawing from life', f: 'Real objects teach you more than photos. Draw what you see.',
 ex: [
  ['Plant study', 'Draw a houseplant or a branch from life in about 12 minutes.', 12],
  ['Hands holding things', 'Draw your hand holding a cup.', 12],
  ['Café or kitchen', 'Draw your kitchen or a café table as you see it.', 12],
  ['Shoes on the floor', 'Draw shoes lying on the floor at angles.', 10],
  ['Window view', 'Draw what you see out of a window, simply.', 12]
 ],
 ar: [
  ['Sketch a real building', 'Draw a real building from life or from your window. Spend 15 minutes and don\'t worry about it being perfect.', 15],
  ['Street furniture', 'Draw a bench, a lamp post, a bin and a bollard, the little things that make a street feel real.', 12]
 ],
 ms: 'Five drawings made from life this week',
 ma: 'Your first real building sketch'},

{t: 'Grade 1 review', f: 'Look back. You\'ve come further than you think.',
 ex: [
  ['Redraw Day 1', 'Find your first drawing in the gallery. Draw the same thing again and compare them side by side.', 12],
  ['Lines and ellipses test', 'A page of 20 ghosted lines and 20 ellipses. Compare it with week 1.', 10],
  ['Forms test', 'Draw 10 boxes, 5 cylinders and 5 cones on one page.', 12],
  ['Still life test', 'Draw a still life of 3 objects with value.', 15],
  ['Free drawing', 'Draw anything you like for 15 minutes. You\'ve earned it.', 15]
 ],
 ar: [
  ['Plan review', 'Draw a plan of your home with line weights, symbols and lettering.', 15],
  ['Elevation review', 'Draw the front of a house with materials and trees.', 15]
 ],
 ms: 'A Day 1 vs now comparison saved in the gallery',
 ma: 'A clean plan of your home'},

/* ---------------- Grade 2 ---------------- */
{t: '1-point perspective', f: 'One vanishing point on the horizon. Everything going into depth heads to it.',
 ex: [
  ['1-point boxes', 'Draw a horizon and one vanishing point. Draw 15 boxes above, below and on the horizon.', 10],
  ['Boxes with depth', 'Draw a row of boxes going back in 1-point perspective. Space them so they shrink correctly.', 10],
  ['Letters in 1-point', 'Write your name in block letters and extrude it to the vanishing point.', 12],
  ['Road to the horizon', 'Draw a road, fence posts and poles going back to one point.', 12],
  ['1-point objects', 'Draw a book, a table and a box straight on in 1-point.', 10]
 ],
 ar: [
  ['Room in 1-point', 'Draw your room as if looking straight at the back wall. Add a door, a window and a bed.', 15],
  ['Corridor', 'Draw a long corridor with doors on both sides, all going to one point.', 12]
 ],
 ms: 'Boxes that clearly share one vanishing point',
 ma: 'A believable room in 1-point perspective'},

{t: 'Spaces in 1-point', f: 'Use the horizon at eye level. Divide spaces using diagonals.',
 ex: [
  ['Tile floor', 'Draw a tile floor in 1-point perspective using a diagonal to space the rows correctly.', 12],
  ['Stairs in 1-point', 'Draw a staircase going straight back.', 12],
  ['Shelves', 'Draw a bookshelf in 1-point with books on it.', 12],
  ['Kitchen', 'Draw a kitchen counter going back in 1-point.', 12],
  ['From imagination', 'Invent a 1-point room: a shop, a library or a café.', 15]
 ],
 ar: [
  ['Street in 1-point', 'Draw a street seen down its middle, with buildings, windows and a vanishing point.', 15],
  ['Interior from a plan', 'Draw a simple room plan, then draw the 1-point view standing in the doorway.', 15]
 ],
 ms: 'A tile floor with rows that shrink correctly',
 ma: 'A 1-point street with consistent windows'},

{t: '2-point boxes', f: 'Two vanishing points far apart on the horizon. Keep the vertical lines vertical.',
 ex: [
  ['2-point boxes', 'Put 2 vanishing points far apart. Draw 15 boxes, above, on and below the horizon.', 10],
  ['Distortion check', 'Draw boxes near and far from the center. Notice the distortion when the points are too close.', 10],
  ['Dividing boxes', 'Draw a box and split each face in half using diagonals.', 10],
  ['Boxes into objects', 'Turn 5 boxes into objects: a crate, a TV, a dresser, a bed and a car body.', 12],
  ['Box city', 'Fill a page with boxes of all heights on a ground plane.', 12]
 ],
 ar: [
  ['Building in 2-point', 'Draw a simple 2-storey building corner in 2-point, with windows spaced by diagonals.', 15],
  ['Roof forms', 'Draw a gable roof, a hip roof and a flat roof in 2-point.', 12]
 ],
 ms: '2-point boxes with consistent vanishing points',
 ma: 'A building corner with evenly spaced windows'},

{t: '2-point objects and buildings', f: 'Use boxes as the base, then carve and add.',
 ex: [
  ['Furniture in 2-point', 'Draw a chair, a table and a bed in 2-point.', 12],
  ['Car', 'Draw a simple car from 2 boxes in 2-point.', 12],
  ['Room corner', 'Draw a room corner in 2-point with furniture.', 15],
  ['Doors and windows', 'Draw an open door and an open window in 2-point.', 12],
  ['Free 2-point', 'Draw anything you like in 2-point.', 12]
 ],
 ar: [
  ['House in 2-point', 'Draw a house with a porch, steps and a chimney in 2-point.', 15],
  ['Street corner', 'Draw a street corner where two streets meet, in 2-point.', 15]
 ],
 ms: 'Objects built from 2-point boxes',
 ma: 'A house that sits firmly on the ground'},

{t: '3-point and curves in perspective', f: 'Look up or down and the verticals converge too.',
 ex: [
  ['3-point boxes', 'Draw boxes looking up at them: the verticals meet at a point high above.', 12],
  ['Looking down', 'Draw boxes from above: the verticals meet below.', 12],
  ['Cylinders in perspective', 'Draw cylinders standing on a 2-point ground plane, with the ellipses getting rounder as they go lower.', 12],
  ['Arches', 'Draw an arch on a wall in 2-point by fitting a half ellipse into a box.', 12],
  ['Round objects', 'Draw a cup, a lamp and a wheel in perspective.', 12]
 ],
 ar: [
  ['Tall building', 'Draw a tower from street level in 3-point, looking up.', 15],
  ['Arched colonnade', 'Draw a row of arches going back in perspective.', 15]
 ],
 ms: 'Boxes that clearly use 3 points',
 ma: 'A tower that feels tall'},

{t: 'Light logic', f: 'One light. Every surface facing it is lighter, and every surface facing away is darker.',
 ex: [
  ['Box under light', 'Draw a box with a light from the top left. Give the top, front and side three different values.', 10],
  ['Sphere values', 'Draw a sphere with the light, halftone, core shadow, reflected light and cast shadow.', 12],
  ['Cylinder values', 'Shade a cylinder the same way.', 12],
  ['Simplify to 3 values', 'Shade a still life using only white, middle gray and dark.', 12],
  ['Light from different sides', 'Draw the same box 3 times with the light coming from 3 directions.', 12]
 ],
 ar: [
  ['Shadows on a facade', 'Draw a facade with a balcony and an overhang, and add the shadows from a 45-degree sun.', 15],
  ['Sun studies', 'Draw a simple box building 3 times, showing morning, noon and evening shadows.', 15]
 ],
 ms: 'A sphere with all 5 light zones',
 ma: 'A facade with believable shadows'},

{t: 'Cast shadows', f: 'Cast shadows follow the light direction across the ground.',
 ex: [
  ['Box shadows', 'Draw boxes with cast shadows from a light in front, behind and to the side.', 12],
  ['Pole shadows', 'Draw poles and their shadows on the ground with a sun to the side.', 10],
  ['Shadows on steps', 'Draw a pole\'s shadow falling across steps.', 12],
  ['Still life shadows', 'Draw a still life with one lamp. Focus on the cast shadows.', 15],
  ['Outdoor shadows', 'Draw a scene outdoors in sunlight and copy the real shadows.', 12]
 ],
 ar: [
  ['Shadow plan', 'Draw a site plan of a few buildings and cast their shadows at 45 degrees.', 12],
  ['Overhangs and recesses', 'Draw windows with deep recesses and overhangs, and their shadows.', 12]
 ],
 ms: 'Cast shadows that point in a consistent direction',
 ma: 'A shadow plan with consistent shadows'},

{t: 'Shading forms', f: 'Shade with direction. Hatching that follows the form makes it rounder.',
 ex: [
  ['Contour hatching', 'Shade a sphere and a cylinder with hatching lines that wrap around the form.', 12],
  ['Fabric', 'Draw and shade a cloth draped over a chair.', 15],
  ['Egg study', 'Draw an egg on a white sheet with one light.', 12],
  ['Fruit in value', 'Shade 3 pieces of fruit.', 15],
  ['Simple objects', 'Shade a mug, a book and a bottle.', 15]
 ],
 ar: [
  ['Shaded massing', 'Draw a group of building masses in 2-point and shade them with one sun.', 15],
  ['Section with shade', 'Draw a simple building section with poché (solid black cut walls) and shaded spaces.', 15]
 ],
 ms: 'Forms that look 3D through shading alone',
 ma: 'A shaded massing study'},

{t: 'Still life with value', f: 'Start with the big shapes of shadow, then add details last.',
 ex: [
  ['Still life 1', 'Arrange 3 objects with one light and shade them.', 15],
  ['Still life 2', 'Use a white object on a dark background.', 15],
  ['Glass', 'Draw a glass of water and its highlights.', 15],
  ['Metal', 'Draw a spoon or a pot with sharp reflections.', 15],
  ['Still life 3', 'Draw a more complex setup of 5 objects.', 18]
 ],
 ar: [
  ['Plan, elevation, section', 'Draw a small pavilion as a plan, an elevation and a section on one page.', 18],
  ['Stairs', 'Draw a stair in plan and in section, with risers and treads.', 15]
 ],
 ms: 'A still life with a full range of values',
 ma: 'A set of plan, elevation and section that match'},

{t: 'Texture in value', f: 'Show texture mostly where light meets shadow.',
 ex: [
  ['Wood', 'Draw a piece of wood with its grain.', 12],
  ['Stone', 'Draw a rock or a stone wall.', 12],
  ['Fabric texture', 'Draw a knitted sweater or a towel.', 12],
  ['Leaves', 'Draw a branch with shaded leaves.', 15],
  ['Mixed textures', 'Draw a still life that mixes 3 textures.', 15]
 ],
 ar: [
  ['Material facade', 'Draw a facade that combines brick, glass, wood and concrete, all shaded.', 18],
  ['Ground surfaces', 'Draw paving, grass, gravel and water in perspective.', 15]
 ],
 ms: '3 textures that are easy to tell apart',
 ma: 'A facade with clear, shaded materials'},

{t: 'Interiors with light', f: 'Light from a window falls in a clear shape on the floor and walls.',
 ex: [
  ['Window light', 'Draw the shape of window light on your floor.', 12],
  ['Lamp light', 'Draw a room lit by one lamp at night.', 15],
  ['Corner with light', 'Draw a corner of your room with shadows.', 15],
  ['Bathroom', 'Draw a bathroom with tiles and light.', 15],
  ['Imagined interior', 'Invent a room with dramatic light.', 18]
 ],
 ar: [
  ['Interior perspective', 'Draw a living room in 2-point with furniture, materials and light.', 18],
  ['Skylight', 'Draw a room lit from a skylight above.', 15]
 ],
 ms: 'An interior where the light direction is obvious',
 ma: 'A presentable interior perspective'},

{t: 'Grade 2 review', f: 'Perspective and light together. Compare it with Grade 1.',
 ex: [
  ['Perspective test', 'Draw a 2-point room with furniture.', 15],
  ['Light test', 'Draw a shaded still life.', 15],
  ['Redraw week 13', 'Draw your week 13 room again and compare.', 15],
  ['Outdoor scene', 'Draw an outdoor scene with perspective and shadows.', 18],
  ['Free drawing', 'Draw anything you like, in value.', 15]
 ],
 ar: [
  ['Building study', 'Draw a real building in 2-point with shadows.', 20],
  ['Concept house', 'Design a small house: draw a plan, an elevation and one perspective.', 20]
 ],
 ms: 'A Grade 1 vs Grade 2 comparison in the gallery',
 ma: 'A concept house with 3 drawings'},

/* ---------------- Grade 3 ---------------- */
{t: 'Gesture', f: 'Capture the action first. Use one line of action, fast.',
 ex: [
  ['30-second gestures', 'Use the gesture timer: 20 poses at 30 seconds. Draw one line of action first.', 12],
  ['1-minute gestures', 'Gesture timer: 10 poses at 1 minute.', 12],
  ['Line of action', 'Draw 20 stick figures showing different actions, each built on a single curve.', 10],
  ['People in public', 'Draw people around you in under 1 minute each.', 12],
  ['Mixed gestures', 'Gesture timer: 5 at 30s, 5 at 1 min, 2 at 2 min.', 15]
 ],
 ar: [
  ['Scale figures', 'Draw 20 tiny people (2 cm tall) standing, walking and sitting. Keep their heads on the horizon line.', 12],
  ['People in a plaza', 'Draw a simple plaza in 1-point and fill it with people at the correct scale.', 15]
 ],
 ms: '50 gestures with a clear line of action',
 ma: 'Scale figures that sit right in the space'},

{t: 'Mannequin and proportions', f: 'An adult is about 7.5 heads tall.',
 ex: [
  ['Proportion chart', 'Draw a figure 8 heads tall and mark the chest, waist, hips, knees and feet.', 12],
  ['Bean torso', 'Draw 15 bean shapes for the torso, twisting and bending.', 10],
  ['Mannequins', 'Use the gesture timer at 2 minutes: draw each pose as a mannequin made of boxes and cylinders.', 15],
  ['Balance', 'Draw 10 standing figures and check that their weight is over their feet.', 12],
  ['Mixed figures', 'Gesture timer: 10 poses at 1 minute, as mannequins.', 12]
 ],
 ar: [
  ['People and doors', 'Draw people standing next to doors, stairs and tables to check the scale.', 12],
  ['Sitting people', 'Draw 10 people sitting on benches and chairs.', 12]
 ],
 ms: 'A clear proportion chart from memory',
 ma: 'People that match the scale of the furniture'},

{t: 'Figure from forms', f: 'Build the body from boxes, cylinders and spheres, then add the contour.',
 ex: [
  ['Form figures', 'Gesture timer at 2 minutes. Build each figure from forms.', 15],
  ['Arms and legs', 'Draw 10 arms and 10 legs as connected cylinders.', 12],
  ['Twisting torso', 'Draw a torso as a box for the chest and one for the hips, twisting.', 12],
  ['Foreshortening', 'Draw an arm pointing at you, with overlapping forms.', 12],
  ['Longer pose', 'Gesture timer at 5 minutes, 3 poses.', 15]
 ],
 ar: [
  ['People in perspective', 'Draw people at different distances in a 2-point street.', 15],
  ['Activity', 'Draw a market scene with people shopping.', 15]
 ],
 ms: 'Figures that feel 3D',
 ma: 'People that shrink correctly with distance'},

{t: 'Hands', f: 'A hand is a box for the palm plus cylinders for the fingers.',
 ex: [
  ['Hand forms', 'Draw your hand as a box and cylinders in 5 poses.', 12],
  ['Hand gestures', 'Draw your hand in 10 quick positions, 1 minute each.', 12],
  ['Holding things', 'Draw your hand holding a pen, a cup and a phone.', 15],
  ['Fist and open hand', 'Draw a fist and an open hand from 3 angles.', 12],
  ['Hand study', 'Do a 15-minute shaded drawing of your hand.', 15]
 ],
 ar: [
  ['Trees in perspective', 'Draw trees along a street in perspective, with their trunks shrinking into the distance.', 15],
  ['Trees and shadows', 'Draw 3 trees in sunlight with their shadows.', 12]
 ],
 ms: 'A hand drawing that looks like your hand',
 ma: 'A street with trees in convincing perspective'},

{t: 'Head construction', f: 'Use a ball for the skull and cut it flat on the sides. The eyes are halfway down.',
 ex: [
  ['Head ball', 'Draw 10 heads as a ball with the sides cut flat, facing different directions.', 12],
  ['Face proportions', 'Draw a front-facing head and mark the eye line, nose and mouth.', 12],
  ['Head angles', 'Draw heads looking up, down and to the side.', 12],
  ['Profile', 'Draw 5 heads in profile.', 12],
  ['Portraits from life', 'Draw yourself in a mirror for 10 minutes.', 15]
 ],
 ar: [
  ['Cars', 'Draw 5 cars as boxes in 2-point, then add the wheels and windows.', 15],
  ['Street with cars', 'Draw a street with parked cars to show scale.', 15]
 ],
 ms: 'Heads in 3 angles that look correct',
 ma: 'Cars that sit right on the street'},

{t: 'Facial features', f: 'The features wrap around the head form.',
 ex: [
  ['Eyes', 'Draw 10 eyes from different angles. The eyeball is a sphere under the lids.', 12],
  ['Noses', 'Draw 10 noses as a wedge shape.', 12],
  ['Mouths', 'Draw 10 mouths, smiling and neutral.', 12],
  ['Ears', 'Draw 6 ears.', 10],
  ['Full face', 'Draw a full face from a photo or a mirror.', 15]
 ],
 ar: [
  ['Urban sketch 1', 'Go outside or use your window. Draw a street in 15 minutes: the buildings first, people and cars last.', 18],
  ['Thumbnails', 'Draw 6 small composition thumbnails of the same building from different angles.', 12]
 ],
 ms: 'A full face with features that line up',
 ma: 'Your first urban sketch'},

{t: 'Clothing and folds', f: 'Folds come from where the fabric is pulled or pinched.',
 ex: [
  ['Fold types', 'Draw the 7 types of folds: pipe, zigzag, spiral, half-lock, diaper, drop and inert.', 15],
  ['Sleeves', 'Draw your sleeve bent and straight.', 12],
  ['Clothed figures', 'Gesture timer at 2 minutes, then add simple clothes.', 15],
  ['Hanging cloth', 'Draw a towel hanging from one corner.', 12],
  ['Jacket on a chair', 'Draw a jacket draped over a chair.', 15]
 ],
 ar: [
  ['Awnings and canopies', 'Draw a café with an awning, umbrellas and tables.', 15],
  ['Axonometric 1', 'Draw your room as an axonometric (a 3D view with no vanishing points, angled at 45 degrees).', 18]
 ],
 ms: 'Folds that follow the body',
 ma: 'A clear axonometric of your room'},

{t: 'Figures in places', f: 'Put people in spaces. Use the horizon to place them.',
 ex: [
  ['Café people', 'Draw people sitting at a café or at home.', 15],
  ['People walking', 'Draw people walking on a street, from life or a photo.', 15],
  ['Figure and room', 'Draw a person in a room in 2-point.', 15],
  ['Group of people', 'Draw a group of 5 people talking.', 15],
  ['Scene from memory', 'Draw a scene from your day.', 15]
 ],
 ar: [
  ['Urban sketch 2', 'Draw a street corner with buildings, people, cars and trees.', 20],
  ['Axonometric 2', 'Draw an exploded axonometric of a small house: lift the roof and floors apart.', 18]
 ],
 ms: 'A scene with people in a believable space',
 ma: 'An exploded axonometric'},

{t: 'Nature and landscape', f: 'Simplify. Use big shapes for the landscape and small detail only up close.',
 ex: [
  ['Trees from life', 'Draw a real tree: the overall shape first, then the branches.', 15],
  ['Clouds', 'Draw clouds with soft shading.', 12],
  ['Landscape thumbnails', 'Draw 6 landscape thumbnails with 3 values each.', 12],
  ['Rocks and water', 'Draw rocks by water.', 15],
  ['Park scene', 'Draw a park with trees, paths and people.', 18]
 ],
 ar: [
  ['Site sketch', 'Draw a site plan of a park or a block with trees, paths and buildings.', 15],
  ['Building in landscape', 'Draw a small house in a landscape, with trees around it.', 18]
 ],
 ms: 'A landscape with clear near, middle and far ground',
 ma: 'A building that sits in its landscape'},

{t: 'Urban sketching', f: 'Draw on location. Speed beats detail.',
 ex: [
  ['Quick location sketch', 'Spend 10 minutes drawing on location.', 12],
  ['People and places', 'Draw a busy place with people.', 15],
  ['Details', 'Draw signs, lamps and windows from a street.', 12],
  ['Vehicles', 'Draw bikes, cars and buses.', 12],
  ['Long location sketch', 'Spend 20 minutes on one spot.', 20]
 ],
 ar: [
  ['Concept sketches', 'Do 3 quick 5-minute concept sketches of a building idea.', 15],
  ['Landmark', 'Draw a well-known building in your city in 2-point.', 20]
 ],
 ms: 'Five location sketches',
 ma: 'A landmark sketch you\'re proud of'},

{t: 'Composition and story', f: 'Choose what matters. Lead the eye with contrast and lines.',
 ex: [
  ['Rule of thirds', 'Draw 4 thumbnails placing the subject on thirds.', 12],
  ['Contrast focus', 'Draw a scene with the most contrast at the focal point.', 15],
  ['Leading lines', 'Draw a scene where the lines lead to the subject.', 15],
  ['Story drawing', 'Draw a moment from your week as a single picture.', 18],
  ['Master study', 'Copy a drawing by an artist you admire.', 18]
 ],
 ar: [
  ['Presentation sketch', 'Draw a polished perspective of your concept house with people and trees.', 20],
  ['Sheet layout', 'Lay out a sheet with a plan, section and perspective plus a title.', 20]
 ],
 ms: 'A drawing with a clear focal point',
 ma: 'A presentation sheet'},

{t: 'Final review', f: 'Look how far you\'ve come. Keep the streak going after this.',
 ex: [
  ['Redraw Day 1', 'Draw your very first drawing again and save it in the gallery.', 15],
  ['Self portrait', 'Draw a shaded self portrait.', 20],
  ['Figure test', 'Gesture timer: 10 at 1 min, 2 at 5 min.', 20],
  ['Scene test', 'Draw a full scene with people, perspective and light.', 20],
  ['Plan your next 36 weeks', 'Write down what you want to draw next, then draw it.', 15]
 ],
 ar: [
  ['Final building', 'Draw a real building on location, with people and trees.', 25],
  ['Final concept', 'Design and draw a small pavilion: plan, section and perspective.', 25]
 ],
 ms: 'A Day 1 vs Day 252 comparison',
 ma: 'A final architecture sheet'}
];

/* 2-minute warm-ups, shown before each session. */
const WARMUPS = [
  ['Ghosted lines', 'Fill half a page with quick straight lines between dots.'],
  ['Ellipses', 'Draw 20 ellipses of different widths. Go around twice and commit.'],
  ['Boxes', 'Draw 10 quick boxes in rough perspective, drawing through them.'],
  ['Hatching', 'Fill 6 small squares with even parallel hatching.'],
  ['Circles', 'Draw 20 circles in one stroke each.'],
  ['Spirals', 'Draw 5 spirals from small to large without lifting the pen.'],
  ['Curves', 'Draw 20 smooth S-curves.'],
  ['Line of action', 'Draw 10 quick stick figures that each have one strong curve.']
];

/* Badges. test(s) gets the summary stats object from the app. */
const BADGES = [
  {id: 'first', name: 'First line', d: 'Finish your first session', test: s => s.sessions >= 1},
  {id: 's3', name: 'Warming up', d: 'Reach a 3-day streak', test: s => s.best >= 3},
  {id: 's7', name: 'One week strong', d: 'Reach a 7-day streak', test: s => s.best >= 7},
  {id: 's14', name: 'Two weeks', d: 'Reach a 14-day streak', test: s => s.best >= 14},
  {id: 's30', name: 'Month of lines', d: 'Reach a 30-day streak', test: s => s.best >= 30},
  {id: 's60', name: 'Habit formed', d: 'Reach a 60-day streak', test: s => s.best >= 60},
  {id: 's100', name: 'Century', d: 'Reach a 100-day streak', test: s => s.best >= 100},
  {id: 'n10', name: 'Ten sessions', d: 'Finish 10 sessions', test: s => s.sessions >= 10},
  {id: 'n50', name: 'Fifty sessions', d: 'Finish 50 sessions', test: s => s.sessions >= 50},
  {id: 'n100', name: 'Hundred sessions', d: 'Finish 100 sessions', test: s => s.sessions >= 100},
  {id: 'h10', name: 'Ten hours', d: 'Draw for 10 hours in total', test: s => s.minutes >= 600},
  {id: 'g50', name: 'Quick hands', d: 'Draw 50 gestures', test: s => s.gestures >= 50},
  {id: 'g300', name: 'Gesture machine', d: 'Draw 300 gestures', test: s => s.gestures >= 300},
  {id: 'sc1', name: 'First scan', d: 'Scan your first drawing', test: s => s.scans >= 1},
  {id: 'sc30', name: 'Sketchbook', d: 'Scan 30 drawings', test: s => s.scans >= 30},
  {id: 'a5', name: 'Junior architect', d: 'Finish 5 architecture sessions', test: s => s.arch >= 5},
  {id: 'a25', name: 'Drafter', d: 'Finish 25 architecture sessions', test: s => s.arch >= 25},
  {id: 'life5', name: 'Real buildings', d: 'Sketch 5 real buildings from life', test: s => s.liveBuildings >= 5},
  {id: 'life20', name: 'Urban sketcher', d: 'Draw 20 times from life', test: s => s.life >= 20},
  {id: 'ms10', name: 'Milestone hunter', d: 'Tick 10 milestones', test: s => s.milestones >= 10},
  {id: 'gr1', name: 'Grade 1 done', d: 'Reach week 13', test: s => s.week >= 13},
  {id: 'gr2', name: 'Grade 2 done', d: 'Reach week 25', test: s => s.week >= 25},
  {id: 'gr3', name: 'Journey complete', d: 'Finish all 36 weeks', test: s => s.week > 36 || (s.week === 36 && s.milestones >= 36)},
  {id: 'pr1', name: 'Dice roller', d: 'Finish your first random prompt', test: s => s.prompts >= 1},
  {id: 'pr3', name: 'Stepping up', d: 'Finish a 3-star prompt', test: s => s.promptMax >= 3},
  {id: 'pr5', name: 'Five stars', d: 'Finish a 5-star prompt', test: s => s.promptMax >= 5},
  {id: 'prall', name: 'All-rounder', d: 'Finish 10 prompts in each category', test: s => s.promptCatMin >= 10},
  {id: 'early', name: 'Early bird', d: 'Finish a session before 8 AM', test: s => s.early >= 1},
  {id: 'owl', name: 'Night owl', d: 'Finish a session after 10 PM', test: s => s.late >= 1},
  {id: 'freeze', name: 'Saved by the freeze', d: 'Have a streak freeze save your streak', test: s => s.frozen >= 1}
];
