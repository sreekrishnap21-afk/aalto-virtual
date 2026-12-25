import { doy } from './season.js';
// Points of interest: x east, z south (metres). Facts are kept to what the listed sources say.
export const PLACES = [
  ['amfi', 'Amfi', 32, -62, 'The amphitheatre of the Undergraduate Centre, designed by Alvar Aalto. Fuksis usually receive their teekkari caps here on the morning of 30 April.', 'TEK; OpenStreetMap'],
  ['library', 'Learning Centre', 33, 58, 'The Harald Herlin Learning Centre, the campus library by Alvar Aalto. It also houses the Aalto Makerspace.', 'OpenStreetMap'],
  ['vare', 'Väre and A Bloc', -48, -28, 'Väre is home to the School of Arts, Design and Architecture. A Bloc and the metro station are under the same cluster of roofs.', 'Aalto University'],
  ['dipoli', 'Dipoli', 262, 28, 'Designed by Raili and Reima Pietilä and completed in 1966, all copper, pine and boulders. Now Aalto’s main building. Caps are lowered here on 30 September. The shiny Käpy (pine cone) is by the path.', 'TEK; Aalto University'],
  ['smokki', 'Servin mökki (Smökki)', 545, -345, 'The student union’s party house from 1952. The Declaration of Wappu Rowdiness is read from its roof on 30 April.', 'Aalto University; TEK'],
  ['tower', 'Water tower', -394, 450, 'Otaniemi’s concrete landmark, tagged at 52 m tall. Fly to the top, switch to Walk and jump: hold Space to glide.', 'OpenStreetMap'],
  ['chapel', 'Otaniemi Chapel', 567, -458, 'The Sirens’ brick-and-pine chapel from the 1950s. Its altar window looks out at a cross standing among the trees behind.', 'OpenStreetMap; Wikimedia Commons'],
  ['silma', 'Jämerän silmä', 506, -311, 'A granite eye in Teekkarikylä. The village streets and sculptures keep the legend of Jämerä alive.', 'OpenStreetMap'],
  ['ossin', 'Ossinlampi', 262, -335, 'The campus pond. It freezes in winter and catches the yellow birches in autumn.', 'OpenStreetMap'],
  ['shore', 'Rantasauna pier', 701, -350, 'The student union’s shore sauna, with a pier on Laajalahti bay.', 'AYY'],
  ['alvar', 'Alvarinaukio', 246, 172, 'The square where Otatarhan ajot, the race of home-made human-powered vehicles, runs every 30 September.', 'AYY'],
  ['metro', 'Metro and light rail', -22, 44, 'The metro opened in 2017. The Raide-Jokeri light rail follows its real mapped track past the square.', 'Wikipedia; OpenStreetMap'],
  ['museum', 'Museum of Student Life', 505, -272, 'Formerly the Teekkari Museum. New students can visit it as one way of earning the cap after their first Wappu.', 'TEK'],
  ['park', 'Alvar Aalto park', 128, -8, 'The open green heart of campus between the Undergraduate Centre and the library.', 'Aalto University campus map'],
  ['village', 'Teekkarikylä', 480, -292, 'Built by students from 1949. During the 1952 Helsinki Olympics it served as an athletes’ village.', 'Aalto University'],
  ['laajalahti', 'Laajalahti nature reserve', -425, -497, 'Reed beds and water birds right beside campus. The nearby old woods are flying squirrel habitat, which is why you are one.', 'Aalto University'],
  ['startup', 'Startup Sauna', -128, -318, 'An old industrial hall that became a home for student entrepreneurship.', 'OpenStreetMap; campus map'],
];
export const LABS = [
  ['cryo', 'Low Temperature Laboratory', 'Nanotalo', -130, -262, 'Cryohall'],
  ['quantum', 'Quantum computer and cleanroom', 'Aalto VTT Micronova', -455, 30, 'Micronova'],
  ['ice', 'Ice and Wave Tank', 'Aalto Meritekniikka', -335, -64, 'Ice Tank'],
  ['design', 'Design studio and overalls', 'Väre', -52, -62, 'Väre studio'],
  ['sound', 'Anechoic chamber Lampio', 'Aalto-yliopisto A Grid', 200, -396, 'Acoustics'],
  ['sauna', 'Rantasauna', 'Rantasauna', 699, -357, 'Sauna'],
  ['books', 'Inside the Learning Centre', 'Aalto-yliopisto Harald Herlin -oppimiskeskus', 36, 66, 'Library'],
  ['hall', 'Inside Dipoli', 'Dipoli', 262, 22, 'Dipoli'],
  ['guild', 'Guild room', 7244238, -180, -255, 'Kiltahuone'],
  ['sitsit', 'Sitsit at Smökki', 'Servin mökki', 540, -386, 'Sitsit'],
];
export const EVENT_TEXT = {
  kyykka: ['Kyykkä season', 'Teams in overalls practise throwing bats at wooden skittles in the snow. The academic world championships are in Hervanta, Tampere, in February.', 'Play kyykkä', 'kyykka'],
  wappu: ['Wappu!', 'The biggest celebration of the teekkari year. Caps are handed out in the morning, and just before two o’clock the Declaration of Wappu Rowdiness is read from the Smökki roof.', 'Go to Smökki', 'smokki'],
  juhannus: ['Midsummer', 'The sun barely sets. A kokko (midsummer bonfire) burns on the bay. The raft is our addition.', 'Go to the shore', 'shore'],
  fuksit: ['The new fuksis arrive', 'Autumn begins with guild events and fuksi points: attend things, collect points, and you earn your cap next spring.', 'Start at Amfi', 'amfi'],
  otatarha: ['Otatarhan ajot', 'Home-made human-powered vehicles race by day. At midnight in Dipoli, the caps are lowered for their winter rest.', 'Go to the start line', 'alvar'],
  perinne: ['Teekkari tradition week', 'The first full week of November: sitsit dinners, songs and the tradition party.', 'Go to Smökki', 'smokki'],
};
export { doy };
