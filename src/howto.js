// One source for the instructions: start screen, in-game Help and guide.html all use this.
export const STEPS = [
  ['Explore', 'Walk up to places with a dot on the map. Each new one gives a fuksi point and a short story.'],
  ['Go inside', 'Red dots are labs, the sauna and games. Stand by a red-roofed door and press E, or tap the black button.'],
  ['Follow a walk', 'Press Walks for a guided route, or pick a place on the map and choose Walk there. Follow the red line on the ground.'],
  ['Change the season', 'Drag along the year at the bottom. Click a red dot on it to jump to a festival such as Wappu.'],
  ['Earn your cap', 'Collect 12 points, go to 30 April, and stand in front of Amfi to receive your teekkari cap.'],
];
export const KEYS = [['W A S D', 'Move. Hold Shift to go faster'], ['Drag', 'Look around. Scroll to zoom'], ['Q R, T G', 'Turn and tilt the view without a mouse'], ['1 2 3', 'Walk, glide, bike'], ['Space', 'Jump. Hold it in the air to glide'], ['Space, C', 'Climb and dive in Glide'], ['E', 'Enter, play, look, talk to students'], ['M', 'Map: pick a place to jump there'], ['P, H, Esc', 'Photo view, help, close or leave']];
export const TOUCH = [['Left circle', 'Move'], ['Drag the view', 'Look around'], ['Up', 'Jump. Hold it in the air to glide, or to climb in Glide'], ['Black button', 'Enter, play, look'], ['Small map', 'Tap it, then pick a place to jump there']];
export const GAMES = [['Hidden pranks', 'Six jäynä are hidden around campus, some of them on roofs. Students drop hints.'], ['Sitsit', 'At Smökki. Press E on the beat to raise your glass. Seven of twelve beats is enough.'], ['Otatarhan ajot', 'Starts at Alvarinaukio. Ride through 12 rings: W pedals, A and D steer, Shift sprints.'], ['Kyykkä', 'On the sports field. Press E once to lock your aim and again to set the power. You get four throws.'], ['Model icebreaker', 'In the Ice Tank. W and S are throttle, A and D rudder. Break 10% of the ice in 60 seconds.']];
const dl = a => '<dl>' + a.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('') + '</dl>';
export const howto = (touch, h = 'h3') => `<ol>${STEPS.map(([a, b]) => `<li><b>${a}.</b> ${b}</li>`).join('')}</ol>` + (touch !== false ? `<${h}>On a phone or tablet</${h}>${dl(TOUCH)}` : '') + (touch !== true ? `<${h}>With a keyboard</${h}>${dl(KEYS)}` : '') + `<${h}>Games</${h}>${dl(GAMES)}`;
