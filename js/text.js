// Unwritten — play-by-play and flavor text. Split out of engine.js.
var UW = globalThis.UW = globalThis.UW || {};

(function () {
  UW.PBP = {
    '1B': ['singles to left', 'bloops one into shallow center', 'grounds one through the hole', 'slaps a single to right',
      'chops one over the mound for a single', 'flares one down the line', 'beats out a slow roller', 'lines a single up the middle',
      'dunks one in front of the right fielder', 'finds a seeing-eye single'],
    '2B': ['rips a double into the gap', 'doubles down the line', 'hammers one off the wall for two', 'drives one into the corner for a double',
      'splits the outfielders for two', 'pulls a double past the diving third baseman'],
    '3B': ['legs out a triple', 'triples into the corner', 'lashes one to the wall and slides into third'],
    HR: ['CRUSHES one to left!', 'launches a no-doubter!', 'sneaks one over the wall!', 'hits one into the parking lot!',
      'sends one into the second deck!', 'wraps one around the foul pole — FAIR!', 'hits a moonshot!', 'clears the bullpen with room to spare!'],
    K: ['strikes out swinging', 'goes down looking', 'whiffs on a slider in the dirt', 'chases a high fastball for strike three',
      'freezes on a curveball', 'swings through a changeup', 'takes a borderline strike three and stares at nobody in particular'],
    BB: ['draws a walk', 'works a walk', 'takes ball four', 'walks on four pitches', 'fouls off five and then walks'],
    GB: ['grounds out to short', 'chops one to third, out at first', 'bounces out to second', 'rolls over one to first',
      'hits a routine grounder to short', 'grounds back to the pitcher'],
    FB: ['flies out to center', 'pops up to the catcher', 'lifts a lazy fly to right', 'skies one to shallow left',
      'flies out to the warning track', 'pops out in foul territory'],
    LO: ['lines out sharply to second', 'lines out to short', 'scorches a liner right at the third baseman', 'lines out to a diving center fielder']
  };
  // v17: the pools were thin for lines read hundreds of times a season; and some lines only show
  // late in a close game, or for your hitters against a pitcher who is falling apart
  Object.entries({"1B": ["singles sharply to right", "bloops a single into shallow right", "pokes a single the other way to left", "grounds a single up the middle", "lines a single into left field", "bounces a single over the second baseman into right", "slaps a single past the diving shortstop into left", "fists a single into shallow center", "beats out a chopper to short", "drops a bunt single down the third-base line", "finds a seeing-eye single through the right side", "loops a single into short left", "rifles a single to center", "pulls a single through the left side"], "2B": ["lines a double into the left-field corner", "one-hops the wall in center for a double", "slices a double down the right-field line", "hustles into second with a double into the gap", "bounces one into the stands for a ground-rule double", "splits the gap in right-center for two", "pulls a double into the left-field corner", "drills a double off the base of the wall in left-center"], "3B": ["races into third with a triple into the right-field corner", "triples off the wall in left-center", "legs out a triple down the left-field line", "cruises into third with a stand-up triple into the right-center gap"], "HR": ["hammers one into the left-field seats!", "hits one so far the outfielders don't even turn around!", "parks one in the right-field bleachers!", "golfs one over the center-field wall!", "sends a towering drive into the night!", "yanks one just inside the foul pole!", "drives one over the fence in right-center!", "takes him deep to dead center!"], "K": ["strikes out on three pitches", "waves at a curveball in the dirt for strike three", "is caught looking at a fastball on the black", "fans on a high heater", "goes down swinging at a changeup in the dirt", "takes a called third strike and argues with no one in particular", "whiffs at a slider that finishes in the other batter's box", "strikes out looking and stares at the scoreboard for a while", "swings through a fastball up and in", "is frozen by a backdoor slider", "strikes out on a pitch he will think about all winter"], "BB": ["walks on a full count", "draws a five-pitch walk", "takes a walk and a long look at the pitcher", "earns a walk after a nine-pitch battle", "walks, and takes his time getting there", "walks on a pitch nowhere near the zone", "takes four straight balls"], "GB": ["grounds out to second", "grounds a slow roller to third, out at first", "grounds sharply to short, out by a step", "bounces out to the pitcher", "grounds out to first unassisted", "chops one to second, out at first", "grounds out to third on a nice backhand", "rolls over one to short", "hits a grounder up the middle, and the shortstop ranges over to throw him out", "grounds a tapper back to the mound"], "FB": ["flies out to left", "lifts a high fly to center", "skies one to right, an easy out", "pops up to second", "pops out to short", "flies out to the track in left", "lofts a lazy fly to center", "flies out to right on the first pitch", "skies a popup that the catcher squeezes"], "LO": ["lines out to the pitcher", "lines out hard to first", "scorches a liner to short", "lines out to left", "lines out to the second baseman", "lines out right at the center fielder"]}).forEach(([k, v]) => { UW.PBP[k] = UW.PBP[k].concat(v); });
  UW.PBP_LATE = {"1B": ["singles to left, and the whole place is on its feet", "pokes a single into right as the crowd rises"], "2B": ["rips a double into the gap and the dugout empties onto the top step"], "HR": ["CRUSHES one in a big spot, and the stadium shakes!", "hits the kind of home run people talk about for years!"], "K": ["strikes out with the crowd on its feet", "goes down swinging, and the air leaves the building"], "GB": ["grounds out to short, and the tension holds"], "FB": ["flies out to center, a long way short of the wall"]};
  UW.PBP_RATTLED = {"BB": ["walks on four pitches that weren't close", "takes ball four as the pitcher stares at the sky"], "1B": ["jumps on a hanging slider and singles to left", "punishes a meatball with a single up the middle"], "2B": ["hammers a hanger for a double into the gap"], "HR": ["punishes a pitch that never should have been thrown!"]};
  UW.FLAVOR = {
    sweet: ['{b} steps out to adjust his gloves. Both of them. Twice.', '{b} takes a leisurely stroll around the box.',
      '{b} calls time. Doesn\'t say why.', '{b} re-taps the plate with the solemnity of a priest.',
      '{b} retightens his elbow guard, which was already tight.', '{b} draws something in the dirt with his bat. It might be a map.',
      '{b} checks the third-base coach for signs. There are no signs. He checks again.', '{b} asks for a new bat. Then asks for the old one back.'],
    umpire: ['{b} looks back at {u} after a borderline strike.', '{b} sighs audibly at a pitch on the corner.',
      '{b} politely asks {u} where, exactly, that pitch was.', '{b} draws a line in the dirt where the strike zone "should" be.',
      '{b} turns around and asks {u} if everything is okay at home.', '{b} holds his pose on a called strike for a very long time.'],
    admire: ['{b} stands. And watches. And FLIPS THE BAT.', '{b} admires it like a painting in the Louvre, then begins the slowest trot of the season.',
      '{b} watches it fly with his arms out like he\'s receiving a blessing.', '{b} drops the bat, points at the pitcher, then points at the sky.',
      '{b} takes a selfie at home plate. Nobody knows where the phone came from.', '{b} jogs the bases in a full 41 seconds. Somebody timed it.'],
    mound: ['{b} scores and walks directly over the mound on his way back.', '{b} touches home, then takes the scenic route across the rubber.',
      '{b} crosses the mound and kicks a little dirt onto it. Gently. Lovingly.', '{b} pauses on the rubber to tie his shoe.'],
    chorus: ['Your dugout erupts like they just won the pennant.', 'Your dugout performs a choreographed bit. There are kazoos.',
      'Thirty grown men scream "YIKES" in unison.', 'Your dugout does the wave. Just your dugout.',
      'Your bullpen holds up scorecards. They\'re all 3s.', 'Your dugout plays a sad trombone sound from somewhere.'],
    chirp: ['Your dugout offers {p} some thoughts on his haircut.', 'Someone in your dugout yells "nice mechanics!" with alarming sincerity.',
      'Your bench begins a slow clap every time {p} touches the rosin bag.', 'Your dugout asks {p} if his mom knows he\'s pitching like this.',
      'Your bench chants the ERA of {p}. Loudly. With decimals.', 'Your dugout wonders aloud whether {p} has considered accounting.'],
    earnDP: ['{b} goes in hard at second. The throw sails!', '{b} slides in late and enthusiastically. Throw is wild!',
      '{b} arrives at second base like a delivery truck. The throw goes into the dugout.'],
    stare: ['{b} holds the stare all the way to the dugout.', '{b} doesn\'t blink. The hitter does.',
      '{b} watches the hitter walk away, then nods slowly, like he knows something.', '{b} stares. The cameraman looks away first.'],
    inside: ['{b} buzzes one under the chin.', '{b} paints the inside corner of the hitter\'s soul.', '{b} backs the hitter off the plate with a fastball at the letters.'],
    rosin: ['{b} picks up the rosin bag. Puts it down. Picks it up again.', '{b} shakes off four signs, then steps off.',
      '{b} calls his catcher out to discuss, as far as anyone can tell, lunch.'],
    signs: ['Your runner on second touches his helmet. Then his belt. Then his helmet.', 'Your runner on second appears to be doing semaphore.'],
    runup: ['{b} steals second while you\'re up {n}. The crowd boos. Your coach claps.', '{b} takes off for second while you\'re up {n}. Sacrilege.',
      '{b} breaks for second on the first move while you\'re up {n}. Their manager throws his hat.']
  };

})();
