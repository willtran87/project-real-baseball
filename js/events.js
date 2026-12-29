// Unwritten — between-game events (hearings + clubhouse drama). Split out of engine.js.
var UW = globalThis.UW = globalThis.UW || {};

(function () {
  const { clamp, pick, randint, chance } = UW.util;
  const batter = UW.makeBatter;
  const ARCH_POOL = UW.ARCH_POOL;
  const headline = (S, text) => UW._headline(S, text);

  function replacementPlayer(old) {
    return batter({ pos: old.pos, contact: randint(46, 54), power: randint(44, 54), speed: randint(40, 60), arch: pick(ARCH_POOL) });
  }
  const objectorOf = S => S.roster.find(p => p.arch === 'none' && p.injured <= 0 && p.rules.length) || S.roster.find(p => p.arch === 'none');

  UW.EVENTS = {
    hearing: {
      title: S => `${UW.COMMISSIONER} has opened an investigation`,
      text: (S, c) => `The league is formally investigating <b>${UW.RULES[c.rule].name}</b>. If heat reaches 100, it gets written into the official rulebook. You've been summoned to a hearing.`,
      options: (S, c) => [
        { id: 'deny', label: 'Plead plausible deniability', desc: `${UW.denyOf(S, c.rule)}% chance the case is dropped (−15 heat). Fail: +10 heat.` },
        { id: 'pay', label: 'Pay a settlement ($0.60M)', desc: 'Case closed. −25 heat.', disabled: S.money < 0.6 },
        { id: 'defy', label: 'Defy the Commissioner', desc: '+10 villainy, +5 heat. The case stays open.' }
      ],
      resolve: (S, c, o) => {
        if (o === 'deny') {
          if (chance(UW.denyOf(S, c.rule) / 100)) { S.heat = Math.max(0, S.heat - 15); S.investigation = null; headline(S, `League drops ${UW.RULES[c.rule].name} inquiry: "We could not establish intent. We could establish vibes."`); return 'Case dropped. Nobody could prove a thing.'; }
          S.heat += 10; headline(S, `${S.teamName} GM testifies that his players "just like being slow." Commissioner unconvinced.`); return 'The panel did not believe you. +10 heat.';
        }
        if (o === 'pay') { S.money -= 0.6; S.heat = Math.max(0, S.heat - 25); S.investigation = null; return 'Settled. The Commissioner bought a boat.'; }
        S.villainy = clamp(S.villainy + 10, 0, 100); S.heat += 5;
        headline(S, `${S.teamName} GM skips hearing, sends a fruit basket "with a note we can't print"`);
        return 'You sent a fruit basket instead. Villainy +10.';
      }
    },
    objector: {
      can: S => !!objectorOf(S),
      title: () => 'A conscientious objector',
      text: S => `<b>${objectorOf(S).name}</b> (a Ballplayer) tells the clubhouse that "the system" is embarrassing and he got into baseball to play baseball.`,
      options: S => [
        { id: 'speech', label: 'Give a speech about winning', desc: S.morale >= 45 ? 'Morale is decent: +6 morale.' : 'Morale is low. This could backfire (−6).' },
        { id: 'clean', label: 'Let him play it clean', desc: 'His rules are cleared. +6 morale.' },
        { id: 'release', label: 'Release him', desc: '+$0.3M. A random replacement-level player takes his spot.' }
      ],
      resolve: (S, c, o) => {
        const p = objectorOf(S);
        if (o === 'speech') { const d = S.morale >= 45 ? 6 : -6; S.morale = clamp(S.morale + d, 0, 100); return d > 0 ? 'He nods slowly. He\'s in. For now.' : 'He leaks the speech to the press.'; }
        if (o === 'clean') { p.rules = []; S.morale = clamp(S.morale + 6, 0, 100); return `${p.name} will just play baseball. The clubhouse respects it.`; }
        const i = S.roster.indexOf(p); const r = UW.distinctName(S, replacementPlayer(p)); S.roster[i] = r; S.money += 0.3;
        headline(S, `${S.teamName} release ${p.name}, who "wanted to play baseball." Replaced by ${r.name}.`);
        return `${p.name} released. ${r.name} (${UW.ARCHETYPES[r.arch].name}) joins.`;
      }
    },
    documentary: {
      can: () => true,
      title: () => 'A documentary crew wants access',
      text: () => 'A streaming service wants to follow your team for a docuseries called <i>Bush League</i>.',
      options: () => [
        { id: 'yes', label: 'Roll cameras', desc: '+10 villainy, +$0.40M, +8 heat.' },
        { id: 'no', label: 'Decline', desc: 'Nothing happens. Secrets stay secret.' }
      ],
      resolve: (S, c, o) => {
        if (o === 'no') return `You decline. The crew films the ${UW.teamById('crabs').name} instead.`;
        S.villainy = clamp(S.villainy + 10, 0, 100); S.money += 0.4; S.heat += 8;
        headline(S, `Trailer for "Bush League" shows ${S.teamName} coach whiteboard titled "THINGS THAT MAKE PEOPLE SAD"`);
        return 'Cameras rolling. The coach is a natural.';
      }
    },
    raise: {
      can: S => UW.allPlayers(S).some(p => p.arch === 'villain'),
      title: () => 'Your Villain wants a raise',
      text: S => `<b>${UW.allPlayers(S).find(p => p.arch === 'villain').name}</b> points out that he sells more jerseys than anyone on the roster and is "booed professionally."`,
      options: S => [
        { id: 'pay', label: 'Pay him ($0.50M)', desc: '+5 morale.', disabled: S.money < 0.5 },
        { id: 'no', label: 'Refuse', desc: '−10 morale. He sulks.' }
      ],
      resolve: (S, c, o) => {
        if (o === 'pay') { S.money -= 0.5; S.morale = clamp(S.morale + 5, 0, 100); return 'Paid. He celebrates by being insufferable.'; }
        S.morale = clamp(S.morale - 10, 0, 100); return 'He sulks. Loudly. In the shower.';
      }
    },
    truce: {
      can: S => UW.TEAMS.some(t => S.opps[t.id].rivalry >= 50),
      title: () => 'A truce offer',
      text: S => { const t = UW.TEAMS.filter(x => S.opps[x.id].rivalry >= 50)[0]; return `The <b>${t.city} ${t.name}</b> GM calls. He'd like to "bury the hatchet, preferably not in anyone's ribs."`; },
      options: () => [
        { id: 'accept', label: 'Accept the truce', desc: '−30 rivalry with them, −10 heat, −5 villainy.' },
        { id: 'decline', label: 'Hang up on him', desc: '+10 rivalry, +5 villainy.' }
      ],
      resolve: (S, c, o) => {
        const t = UW.TEAMS.filter(x => S.opps[x.id].rivalry >= 50)[0]; const O = S.opps[t.id];
        if (o === 'accept') { O.rivalry = Math.max(0, O.rivalry - 30); O.grudges = {}; S.heat = Math.max(0, S.heat - 10); S.villainy = Math.max(0, S.villainy - 5); return `Truce with the ${t.name}. Grudges cleared.`; }
        O.rivalry = clamp(O.rivalry + 10, 0, 100); S.villainy = clamp(S.villainy + 5, 0, 100);
        headline(S, `${t.name} GM says ${S.teamName} counterpart "hung up mid-sentence, then called back to hang up again"`);
        return 'You hung up. Twice.';
      }
    },
    sponsor: {
      can: S => S.villainy >= 25,
      title: () => 'A sponsor wants in',
      text: () => 'RAGE™ Energy Drink wants your team in a campaign: "Drink Angry."',
      options: () => [
        { id: 'yes', label: 'Take the money', desc: '+$0.80M, +10 heat.' },
        { id: 'no', label: 'Decline', desc: '+3 morale. Your players have some standards.' }
      ],
      resolve: (S, c, o) => {
        if (o === 'yes') { S.money += 0.8; S.heat += 10; headline(S, `RAGE™ Energy signs ${S.teamName}; League "reviewing the commercial where a bat is set on fire"`); return 'Cash in. Your catcher is now on a can.'; }
        S.morale = clamp(S.morale + 3, 0, 100); return 'Declined. The clubhouse is quietly relieved.';
      }
    },
    cooler: {
      can: S => UW.allPlayers(S).some(p => p.arch === 'hothead'),
      title: () => 'Property damage',
      text: S => `<b>${UW.allPlayers(S).find(p => p.arch === 'hothead').name}</b> destroyed the dugout water cooler. Witnesses say it "looked at him."`,
      options: S => [
        { id: 'pay', label: 'Buy a new cooler ($0.10M)', desc: 'Problem solved.', disabled: S.money < 0.1 },
        { id: 'bench', label: 'Suspend him 1 game', desc: '+4 morale. Discipline!' }
      ],
      resolve: (S, c, o) => {
        if (o === 'pay') { S.money -= 0.1; return 'New cooler. Reinforced.'; }
        UW.allPlayers(S).find(p => p.arch === 'hothead').suspended += 1; S.morale = clamp(S.morale + 4, 0, 100); return 'Suspended one game. He takes it well. The new cooler does not.';
      }
    },
    experiment: {
      can: () => true,
      title: () => 'The coach has an idea',
      text: () => 'The coach wants to run "a little experiment" at practice involving fake crowd noise, a megaphone, and your own players as test subjects.',
      options: () => [
        { id: 'yes', label: 'Approve it', desc: '+4 research points, −5 morale.' },
        { id: 'no', label: 'Absolutely not', desc: 'Nothing happens.' }
      ],
      resolve: (S, c, o) => {
        if (o === 'no') return 'The coach puts the megaphone away. For now.';
        S.rp += 4; S.morale = clamp(S.morale - 5, 0, 100); return '+4 RP. Two players now flinch at whistles.';
      }
    }
  };
})();
