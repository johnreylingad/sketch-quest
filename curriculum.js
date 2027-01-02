/* Warm-ups for free practice and random prompts, and the badges. */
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

/* Badges. test(s) gets the summary stats object from the app. The old ones belonged to the 36-week journey: they can't be
   earned any more, and only show if you have them. */
const BADGES = [
  {id: 'first', name: 'First line', d: 'Finish your first session', test: s => s.sessions >= 1},
  {id: 's3', name: 'Warming up', d: 'Reach a 3-day streak', test: s => s.best >= 3},
  {id: 's7', name: 'One week strong', d: 'Reach a 7-day streak', test: s => s.best >= 7},
  {id: 's14', name: 'Two weeks', d: 'Reach a 14-day streak', test: s => s.best >= 14},
  {id: 's30', name: 'Month of lines', d: 'Reach a 30-day streak', test: s => s.best >= 30},
  {id: 's60', name: 'Habit formed', d: 'Reach a 60-day streak', test: s => s.best >= 60},
  {id: 's100', name: 'Century', d: 'Reach a 100-day streak', test: s => s.best >= 100},
  {id: 'gd1', name: 'Construction', d: 'Finish your first guided session', test: s => s.guided >= 1},
  {id: 'gdb', name: 'Boxed in', d: 'Finish every session in the Boxes stage', test: s => Guided.has(0)},
  {id: 'gde', name: 'On axis', d: 'Finish every session in the Ellipses stage', test: s => Guided.has(1)},
  {id: 'gdr', name: 'Room to draw', d: 'Finish every session in the Rooms stage', test: s => Guided.has(2)},
  {id: 'n10', name: 'Ten sessions', d: 'Finish 10 sessions', test: s => s.sessions >= 10},
  {id: 'n50', name: 'Fifty sessions', d: 'Finish 50 sessions', test: s => s.sessions >= 50},
  {id: 'n100', name: 'Hundred sessions', d: 'Finish 100 sessions', test: s => s.sessions >= 100},
  {id: 'h10', name: 'Ten hours', d: 'Draw for 10 hours in total', test: s => s.minutes >= 600},
  {id: 'g50', name: 'Quick hands', d: 'Draw 50 gestures', test: s => s.gestures >= 50},
  {id: 'g300', name: 'Gesture machine', d: 'Draw 300 gestures', test: s => s.gestures >= 300},
  {id: 'sc1', name: 'First scan', d: 'Scan your first drawing', test: s => s.scans >= 1},
  {id: 'sc30', name: 'Sketchbook', d: 'Scan 30 drawings', test: s => s.scans >= 30},
  {id: 'a5', old: true, name: 'Junior architect', d: 'Finish 5 architecture sessions', test: s => s.arch >= 5},
  {id: 'a25', old: true, name: 'Drafter', d: 'Finish 25 architecture sessions', test: s => s.arch >= 25},
  {id: 'life5', name: 'Real buildings', d: 'Sketch 5 real buildings from life', test: s => s.liveBuildings >= 5},
  {id: 'life20', name: 'Urban sketcher', d: 'Draw 20 times from life', test: s => s.life >= 20},
  {id: 'ms10', old: true, name: 'Milestone hunter', d: 'Tick 10 milestones', test: s => s.milestones >= 10},
  {id: 'gr1', old: true, name: 'Grade 1 done', d: 'Reach week 13', test: s => s.week >= 13},
  {id: 'gr2', old: true, name: 'Grade 2 done', d: 'Reach week 25', test: s => s.week >= 25},
  {id: 'gr3', old: true, name: 'Journey complete', d: 'Finish all 36 weeks', test: s => s.week > 36 || (s.week === 36 && s.milestones >= 36)},
  {id: 'pr1', name: 'Dice roller', d: 'Finish your first random prompt', test: s => s.prompts >= 1},
  {id: 'pr3', name: 'Stepping up', d: 'Finish a 3-star prompt', test: s => s.promptMax >= 3},
  {id: 'pr5', name: 'Five stars', d: 'Finish a 5-star prompt', test: s => s.promptMax >= 5},
  {id: 'prall', name: 'All-rounder', d: 'Finish 10 prompts in each category', test: s => s.promptCatMin >= 10},
  {id: 'early', name: 'Early bird', d: 'Finish a session before 8 AM', test: s => s.early >= 1},
  {id: 'owl', name: 'Night owl', d: 'Finish a session after 10 PM', test: s => s.late >= 1},
  {id: 'freeze', name: 'Saved by the freeze', d: 'Have a streak freeze save your streak', test: s => s.frozen >= 1}
];
