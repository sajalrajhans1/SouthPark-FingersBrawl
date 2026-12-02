/* ============================================================
   FingersBrawl — game.js
   Settings · Audio · Boot · Select/Settings/Lobby UI · Fight engine · Online multiplayer
   One requestAnimationFrame loop drives every timer, animation and countdown.
   ============================================================ */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick1 = arr => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ================= DATA ================= */
  const NAMES = { 1: "KENNY", 2: "BUTTERS", 3: "KYLE", 4: "CARTMAN", 5: "STAN" };
  const FULLNAMES = { 1: "KENNY MCCORMICK", 2: "BUTTERS STOTCH", 3: "KYLE BROFLOVSKI", 4: "ERIC CARTMAN", 5: "STAN MARSH" };
  const STYLE = { 1: "SPEED DEMON", 2: "LUCKY CHAOS", 3: "PRECISION FIGHTER", 4: "HEAVY HITTER", 5: "BALANCED FIGHTER" };
  const ACCENT = { 1: "#e67a22", 2: "#e6c200", 3: "#2fa35a", 4: "#d62828", 5: "#2d6fbf" };
  const SPECIAL = { 1: "PARKA PUMMEL", 2: "PROFESSOR CHAOS CHOP", 3: "JERSEY FURY RUSH", 4: "CHEESY POOF CRUSHER", 5: "BUS STOP BEATDOWN" };
  const STATS = { 1: [5, 2, 3, 4], 2: [3, 2, 2, 3], 3: [4, 3, 4, 5], 4: [2, 5, 4, 2], 5: [4, 4, 3, 3] }; // speed, power, defense, combo
  const THUMB = id => "./thumb" + id + ".webp";
  const FULL = id => "./full" + id + ".webp";
  const FRAMES = { idle: 4, jab: 4, heavy: 6, kick: 6, hit: 4, block: 4, upper: 4, fly: 4, down: 3, win: 2 };
  const FALLBACK = { upper: "heavy", fly: "kick", down: "hit", win: "idle" };
  const ROUNDS = [
    { name: "ROUND 1", sub: "WARM UP", diff: "lowercase sentences", ann: "round1" },
    { name: "ROUND 2", sub: "GET SERIOUS", diff: "Capital letters", ann: "round2" },
    { name: "ROUND 3", sub: "FINAL ROUND", diff: "Caps + Punctuation!", ann: "round3" }
  ];
  const ROUND_TIME = 25;
  // personality: idle fps, attack speed, AI interval, AI dmg, AI block, hit weight, AI move mix
  const P = {
    1: { idle: 7, atk: 1.05, ai: [2.5, 3.9], dmg: 1.0, block: .12, weight: 1.0, mix: { jab: 3, chop: 1, kick: 2, sweep: 1, heavy: 1, upper: 1, fly: 1, knee: 1, spin: 1, frontflip: 1 } },
    2: { idle: 9, atk: .95, ai: [2.9, 4.5], dmg: .85, block: .07, weight: .9, mix: { jab: 3, chop: 1, kick: 2, sweep: 1, palm: 1, heavy: 1, upper: 1, fly: 1, backflip: 1 } },
    3: { idle: 8, atk: 1.2, ai: [2.3, 3.5], dmg: 1.0, block: .18, weight: 1.0, mix: { jab: 3, chop: 2, kick: 2, palm: 1, upper: 1, knee: 1, flurry: 1, spin: 1 } },
    4: { idle: 6, atk: .85, ai: [3.0, 4.6], dmg: 1.35, block: .10, weight: 1.6, mix: { jab: 2, chop: 1, kick: 1, sweep: 1, palm: 2, heavy: 2, upper: 1, axe: 1 } },
    5: { idle: 8, atk: 1.1, ai: [2.4, 3.7], dmg: 1.05, block: .14, weight: 1.1, mix: { jab: 3, kick: 2, sweep: 1, heavy: 1, upper: 1, fly: 1, spin: 1, backflip: 1, frontflip: 1 } }
  };
  // reach = centre distance at contact (× fighter size); knock = push (× size); lift = pop-up (× arena height)
  const MOVES = {
    jab:   { anim: "jab",   fps: 17, imp: 2, dmg: 3.4, reach: .60, knock: .18, lift: 0,   tier: 0, sfx: "light", swing: "whoosh" },
    kick:  { anim: "kick",  fps: 13, imp: 3, dmg: 4.9, reach: .68, knock: .35, lift: 0,   tier: 1, sfx: "kick",  swing: "whoosh" },
    heavy: { anim: "heavy", fps: 12, imp: 3, dmg: 6.8, reach: .60, knock: .70, lift: 0,   tier: 2, sfx: "heavy", swing: "whoosh_big" },
    upper: { anim: "upper", fps: 12, imp: 2, dmg: 6.2, reach: .50, knock: .15, lift: 1.0, tier: 2, sfx: "heavy", swing: "whoosh_big" },
    fly:   { anim: "fly",   fps: 11, imp: 2, dmg: 6.4, reach: .70, knock: .60, lift: .35, tier: 2, sfx: "kick",  swing: "whoosh_big", jump: .55, name: "JUMP KICK" },
    // martial-arts moves built from the same poses + procedural motion (flip = z-rotation, spin = y-rotation)
    chop:  { anim: "heavy", fps: 17, imp: 3, dmg: 3.8, reach: .58, knock: .25, lift: 0,   tier: 0, sfx: "light", swing: "whoosh", jump: .16, name: "KARATE CHOP" },
    sweep: { anim: "kick",  fps: 13, imp: 3, dmg: 4.6, reach: .66, knock: .20, lift: .45, tier: 1, sfx: "kick",  swing: "whoosh", crouch: true, name: "LEG SWEEP" },
    palm:  { anim: "heavy", fps: 13, imp: 3, dmg: 5.4, reach: .62, knock: 1.0, lift: 0,   tier: 1, sfx: "heavy", swing: "whoosh_big", lunge: true, name: "PALM STRIKE" },
    knee:  { anim: "upper", fps: 12, imp: 2, dmg: 5.8, reach: .50, knock: .30, lift: .70, tier: 2, sfx: "heavy", swing: "whoosh_big", jump: .45, name: "FLYING KNEE" },
    spin:  { anim: "kick",  fps: 10, imp: 4, dmg: 6.2, reach: .70, knock: .80, lift: 0,   tier: 2, sfx: "kick",  swing: "whoosh_big", jump: .3, spin: .36, name: "TORNADO KICK" },
    frontflip: { anim: "fly", fps: 6, imp: 2, dmg: 7.0, reach: .66, knock: .50, lift: .30, tier: 2, sfx: "kick",  swing: "whoosh_big", jump: .75, flip: 1, flipT: .32, name: "FRONT FLIP KICK" },
    axe:   { anim: "heavy", fps: 7,  imp: 3, dmg: 7.2, reach: .60, knock: .30, lift: 0,   tier: 2, sfx: "heavy", swing: "whoosh_big", jump: .7, flip: 1, flipT: .4, name: "FLIP AXE KICK" },
    backflip: { anim: "kick", fps: 8, imp: 3, dmg: 6.6, reach: .60, knock: .20, lift: 1.1, tier: 2, sfx: "kick", swing: "whoosh_big", jump: .65, flip: -1, flipT: .36, name: "SOMERSAULT KICK" },
    flurry: { anim: "jab",  fps: 24, imp: 2, dmg: 1.6, reach: .58, knock: .04, lift: 0,   tier: 0, sfx: "light", swing: "whoosh", chain: ["fist", "fist", "fist", "fistEnd"], name: "HUNDRED FISTS" },
    fist:  { anim: "jab",   fps: 26, imp: 2, dmg: 1.4, reach: .56, knock: .04, lift: 0,   tier: 0, sfx: "light", swing: "whoosh" },
    fistEnd: { anim: "heavy", fps: 16, imp: 3, dmg: 2.6, reach: .60, knock: .80, lift: 0, tier: 2, sfx: "heavy", swing: "whoosh_big" },
    spike: { anim: "heavy", fps: 8, imp: 3, dmg: 3.6, reach: .32, knock: .15, lift: 0, tier: 2, sfx: "heavy", swing: "whoosh_big", slam: true }
  };
  const WORDS_FX = ["pow", "bam", "wham", "crack", "smack", "bonk"];
  const LINES = {
    1: { intro: "Mmph! Let's go!", combo: "Mmph mmph! Too fast!", taunt: "Heh heh! Mmph!", win: "I won! Woohoo!", lose: "Aw... not again...", finisher: "Take this!" },
    2: { intro: "Oh hamburgers! I'm gonna fight real good!", combo: "Gee whiz, I'm really doing it!", taunt: "Oh, sorry! I didn't mean it!", win: "Wow, I won? My dad's gonna ground me!", lose: "Aw, nuts.", finisher: "Here comes the big one, fellas!" },
    3: { intro: "Alright dude, let's settle this fairly.", combo: "Precision, dude!", taunt: "Seriously, dude?", win: "See? Accuracy wins, dude!", lose: "Dude, this is so lame.", finisher: "This one's for everybody!" },
    4: { intro: "Respect my typing skills!", combo: "Hehe, I'm a typing genius!", taunt: "Hehe, sweet!", win: "I am the champion! Hehehe!", lose: "Screw you guys, I'm going home!", finisher: "Time for my ultimate move!" },
    5: { intro: "Okay dude, let's just get this over with.", combo: "Dude, I'm on fire!", taunt: "Come on, man!", win: "Dude. That was awesome.", lose: "Aw, man, this sucks.", finisher: "Alright. Finishing move!" }
  };
  const ROASTS = {"1": ["Mmph mmph! (Is that all you got?)", "Mmmph! (My grandma types faster!)", "Mmph mmph! (You fight like you're asleep!)", "Heh heh, mmph! (Stay down!)", "Mmph? (Typo city, huh?)"], "2": ["Oh geez, I'm sorry, but you kinda type like a turtle!", "Gee, fellas, am I actually winning this?", "Golly, you're getting beat by me! That's embarrassing!", "My dad says never kick a guy when he's down. Oops!", "Wow, you're slower than my hamster!"], "3": ["Dude, learn to use a keyboard!", "Wow, your accuracy is seriously terrible.", "Is that it? I've seen better typing from my little brother!", "Facts don't care about your typos, dude!", "You're getting schooled, and it's not even a school day!"], "4": ["Hehe, you are so weak, it's hilarious!", "Ha! Look at you! Poor, sad, slow little typer!", "Whatever! I'm awesome, you're not.", "Seriously? You call that typing? Hehehe!", "Cry about it! Go home to your mommy!"], "5": ["Dude, you're getting destroyed right now.", "Come on, man, at least try to keep up.", "Wow. That was actually kinda sad.", "Dude, maybe stick to video games.", "Your fingers are frozen, man. Just give up."]};
  const SENTENCES = [
    ["the snow is falling on the bus stop again", "cheesy poofs are the best snack in town", "type fast and punch even faster", "the bus is late so we fight in the snow", "my mittens are wet but my fingers are fast", "nobody beats me at recess", "you cannot dodge my keyboard combo", "the whole town is watching this fight", "hot cocoa tastes better after a victory", "i trained all winter for this moment", "snowballs are for amateurs", "every word i type is another punch", "this is the greatest fight in school history", "the teacher said no fighting but here we are", "keep calm and type faster", "the snowman is my coach", "you just got typed on", "this keyboard has seen things", "my fingers are warmed up now", "go home and practice your typing", "the lunch lady gave me extra tater tots", "we missed the bus again so whatever", "my dad says i should stop fighting at the bus stop", "the snow plow buried my bike last night", "i can type with my eyes closed", "the school computer lab is my dojo", "recess is the best time to settle beef", "you type like a penguin in mittens", "i had chili for lunch and i am unstoppable", "that was a lucky punch and you know it", "my combo game is getting stronger", "the principal is watching from the window", "i got detention for typing too loud", "snow pants make you slower dude", "i drank three hot chocolates for this", "this fight is going on my permanent record", "i practiced on my grandmas old typewriter", "the creek froze over so we fight here", "my keyboard is sticky from cheesy poofs", "you should have stayed home today", "i will type you into next week", "the wifi at school is terrible", "we are not friends until this fight is over", "my backpack is full of snowballs", "the counselor says talk it out but i say type it out", "your fingers are frozen solid", "the town meeting is about this fight", "i learned this move from a video game", "everybody at school is betting on me", "i can hear the bus coming so hurry up", "my mom packed me a sandwich for strength", "this is for the last slice of pizza", "i never lose a typing contest", "the snow day is not a day off for me", "my little brother types faster than you", "you blinked and i landed three punches", "winter break is for training", "the gym teacher would be proud of me"],
    ["Kenny never takes off his orange parka", "Cartman ate all the Cheesy Poofs again", "Kyle practiced typing all winter long", "Stan just wants to go home before dinner", "Butters is grounded for the whole weekend", "Welcome to the FingersBrawl championship", "The bus stop is the best arena in Colorado", "Mr Garrison said no fighting at recess", "Snow day means Kenny and Stan fight all day", "Cartman thinks his keyboard is a weapon", "Kyle says accuracy beats speed every time", "Butters brought cookies to the fight", "The whole town of South Park is watching", "My mom says I type faster than Stan", "Never bring mittens to a keyboard fight", "Hot cocoa from Tweek Bros keeps me warm", "Kenny types fast but nobody knows how", "This fight is bigger than the Super Bowl", "Randy thinks this fight is about him", "Sharon told Stan to come home early", "Chef would have loved to see this fight", "Principal Victoria is calling our parents", "Tweek drank too much coffee before the fight", "Craig is watching from the bleachers", "Wendy is keeping score for the whole school", "Token brought snacks for everybody", "Jimmy is announcing the fight on the radio", "Timmy cheered louder than anyone", "Mr Mackey says fighting is bad", "Officer Barbrady is directing traffic again", "Kyle and Cartman have been rivals forever", "Stan wants to settle this like a gentleman", "Butters says his parents will be so mad", "Kenny says nothing but his fists talk", "The kids at South Park Elementary love a good fight", "Cartman made a betting pool behind the school", "Kyle typed his homework in record time", "Stan beat Kenny at keyboard tennis once", "Mrs Cartman made pot pies for the winner", "The Broflovskis live on a quiet snowy street", "Mr Hankey shows up every Christmas", "Starks Pond froze over last night", "City Wok has the best food in town", "The Colorado Rockies are covered in snow", "Professor Chaos is planning something evil", "Mysterion protects the town at night", "Coon and Friends meet in the basement", "Terrance and Phillip are on TV tonight", "Butters met Professor Chaos in the mirror", "Cartman wants to be the Coon forever", "Kenny came back again like nothing happened", "Ike kicked a ball across the playground", "Shelly told Stan to get lost", "Kyle wrote a long speech about friendship", "Cartman says he is just big boned", "Kenny saved the world and nobody noticed", "Butters loves his little hamster", "This round is for everybody in South Park"],
    ["Oh no, the bus is leaving!", "Wait, who ate my Cheesy Poofs?", "Kenny, put the parka down!", "Hey! That's not fair, dude.", "Ready? Set. Type!", "Is that your best combo?", "Snow day! No school, just fighting.", "Mom, I'm busy. Winning!", "Dude, your typing is weak.", "Seriously? Again?", "That's it, I'm going home!", "Okay, okay... one more round.", "Butters, stop apologizing!", "Whatever, I do what I want!", "Type faster, the teacher is coming!", "Wow, nice combo, dude!", "Respect my keyboard skills!", "No way! Rematch, right now.", "Hey, Kyle! Your typing is weak.", "Stan, why are you just standing there?", "Ouch! That one actually hurt.", "Kenny? Are you still alive?", "Cartman, give back the Cheesy Poofs!", "Fighting is bad, okay?", "Oh hamburgers, I messed up again!", "Dude! Did you see that uppercut?", "Hold on, my mittens are stuck.", "Who invited Butters? Seriously.", "Wait... is that Mr Hankey?", "Hello? Is anyone even typing?", "You call that a punch? Ha!", "Sweet! Kickin' rad, dude.", "I'm not fat, I'm big boned!", "Ugh, my fingers are freezing.", "Don't tell my mom, okay?", "Hey, no fair! You cheated!", "Come on, man. Focus!", "Oh my God, you hit Kenny!", "Well, that escalated quickly.", "Ready or not, here I come!", "Phew, that was close!", "Okay, fine. You win this round.", "Not bad... for a beginner.", "Ha! Too slow, slowpoke!", "What? How did you type that?", "Hey! Watch the hat, dude!", "Really? A kick to the face?", "Bring it on, tough guy!", "Uh oh. Somebody call Chef.", "Wait, what's the score again?", "Nope. Not today, buddy!", "Hey, Wendy! Are you watching this?", "Dude, this is pretty messed up.", "Okay! Time for my special move.", "Yes! Combo, combo, combo!", "Go home, you're tired.", "Ugh... I need hot cocoa.", "Aw, man! My keyboard froze.", "Fine! Let's go again."]
  ];
  const TIPS = ["Every finished WORD is an attack. Long words hit harder.", "Clean words build your COMBO and fill your SPECIAL meter.",
    "When SPECIAL is full, your next word unleashes your signature move!", "Keep typing cleanly to block - your typing rhythm is your guard. Typos drop it!",
    "Too many typos and the opponent punishes you. Accuracy first!", "Round 2 needs Capitals. Round 3 adds punctuation too.",
    "Win the round on the clock and your fighter finishes it with a special move."];

  /* ================= SETTINGS ================= */
  const DEF = { music: 60, sfx: 85, voice: 90, shake: true, fx: "normal", diff: "normal" };
  const S = Object.assign({}, DEF, (() => { try { return JSON.parse(localStorage.getItem("fb_settings") || "{}"); } catch (e) { return {}; } })());
  function saveSettings() { try { localStorage.setItem("fb_settings", JSON.stringify(S)); } catch (e) {} applySettings(); }
  function applySettings() { document.body.classList.toggle("noshake", !S.shake); Snd.setVolumes(); }

  /* ================= AUDIO ================= */
  const VIDS = new Set(/*VID_LIST*/["roast_1", "roast_2", "roast_3", "roast_4", "roast_5", "special_1", "special_2", "special_3", "special_4", "special_5"]);
  const ROAST_TXT = { 1: "Mmph mmph! (Translation: you type like a snail!)", 2: "Gee fellas, I don't wanna be mean, but you type like my grandma!",
    3: "Dude, you type with two fingers. Seriously?", 4: "Your typing is weak! Respect my keyboard skills!", 5: "Dude, you type slower than the school bus." };
  // end-of-match finisher cutscenes: fin_<winner>_<loser>
  [1, 2, 3, 4, 5].forEach(w => [1, 2, 3, 4, 5].forEach(l => { if (w !== l) VIDS.add("fin_" + w + "_" + l); }));
  const vidBlob = {};
  function loadVideo(name) {
    if (!VIDS.has(name)) return Promise.resolve();
    if (vidBlob[name]) return Promise.resolve();
    return fetch("./assets/video/" + name + ".mp4").then(r => r.ok ? r.blob() : null).then(b => { if (b) vidBlob[name] = URL.createObjectURL(b); }).catch(() => {});
  }
  const VO = new Set(/*VO_LIST*/["ann_challenger", "ann_choose", "ann_combo", "ann_draw", "ann_fight", "ann_ko", "ann_matchcomplete", "ann_n1", "ann_n2", "ann_n3", "ann_n4", "ann_n5", "ann_nextround", "ann_perfect", "ann_ready", "ann_round1", "ann_round2", "ann_round3", "ann_special", "ann_time", "ann_waiting", "ann_welcome", "ann_youlose", "ann_youwin", "vo_1_combo", "vo_1_finisher", "vo_1_intro", "vo_1_lose", "vo_1_pity", "vo_1_roast1", "vo_1_roast2", "vo_1_roast3", "vo_1_roast4", "vo_1_roast5", "vo_1_taunt", "vo_1_win", "vo_2_combo", "vo_2_finisher", "vo_2_intro", "vo_2_lose", "vo_2_pity", "vo_2_roast1", "vo_2_roast2", "vo_2_roast3", "vo_2_roast4", "vo_2_roast5", "vo_2_taunt", "vo_2_win", "vo_3_combo", "vo_3_finisher", "vo_3_intro", "vo_3_lose", "vo_3_pity", "vo_3_roast1", "vo_3_roast2", "vo_3_roast3", "vo_3_roast4", "vo_3_roast5", "vo_3_taunt", "vo_3_win", "vo_4_combo", "vo_4_finisher", "vo_4_intro", "vo_4_lose", "vo_4_pity", "vo_4_roast1", "vo_4_roast2", "vo_4_roast3", "vo_4_roast4", "vo_4_roast5", "vo_4_taunt", "vo_4_win", "vo_5_combo", "vo_5_finisher", "vo_5_intro", "vo_5_lose", "vo_5_pity", "vo_5_roast1", "vo_5_roast2", "vo_5_roast3", "vo_5_roast4", "vo_5_roast5", "vo_5_taunt", "vo_5_win"]);
  const SFX = ["light", "heavy", "whoosh", "whoosh_big", "kick", "block", "fall", "charge", "ko", "slap", "click", "hover", "beep", "key", "go", "bell", "combo", "error", "fanfare", "sadtrombone"];
  const Snd = {
    ctx: null, buf: {}, music: null, musicName: "", voiceEl: null, annEl: null, unlocked: false,
    unlock() {
      if (this.unlocked) return; this.unlocked = true;
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
      SFX.forEach(n => fetch("./assets/audio/sfx/" + n + ".mp3").then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b)).then(d => { this.buf[n] = d; }).catch(() => {}));
    },
    sfx(n, vol = 1, rate = 1) {
      if (!this.ctx || !this.buf[n] || !S.sfx) return;
      const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
      s.buffer = this.buf[n]; s.playbackRate.value = rate; g.gain.value = vol * S.sfx / 100;
      s.connect(g).connect(this.ctx.destination); s.start();
    },
    playMusic(name) {
      if (!this.unlocked || this.musicName === name) return;
      this.musicName = name;
      const old = this.music;
      if (old) { const o = old; let v = o.volume; const t = setInterval(() => { v -= .06; if (v <= 0) { clearInterval(t); o.pause(); } else o.volume = v; }, 40); }
      if (!name) { this.music = null; return; }
      const a = new Audio("./assets/audio/" + name + ".mp3"); a.loop = true; a.volume = 0; a.preload = "auto";
      a.play().catch(() => {}); this.music = a;
      const target = () => S.music / 100 * (name === "music_fight" ? .55 : .7);
      let v = 0; const t = setInterval(() => { v += .05; if (v >= target()) { clearInterval(t); a.volume = target(); } else a.volume = v; }, 50);
    },
    setVolumes() { if (this.music) this.music.volume = S.music / 100 * (this.musicName === "music_fight" ? .55 : .7); },
    // every spoken line (narrator or character) goes through ONE queue and plays to the end;
    // a line that waited longer than `wait` seconds is dropped instead of being said late
    q: [], cur: null, held: false,
    voice(char, key, wait = 2.5) { if (VO.has("vo_" + char + "_" + key)) this._q("./assets/audio/vo/vo_" + char + "_" + key + ".mp3", wait); },
    ann(key, wait = 4) { if (VO.has("ann_" + key)) this._q("./assets/audio/vo/ann_" + key + (key === "ko" ? "_big.mp3" : ".mp3"), wait); },
    _q(url, wait) { if (!this.unlocked || !S.voice) return; this.q.push({ url, t: performance.now(), wait: wait * 1000 }); this._next(); },
    _next() {
      if (this.cur || this.held) return;
      while (this.q.length) {
        const it = this.q.shift(); if (performance.now() - it.t > it.wait) continue;
        let a; try { a = new Audio(it.url); a.volume = S.voice / 100; } catch (e) { continue; }
        this.cur = a;
        const done = () => { if (this.cur !== a) return; this.cur = null; setTimeout(() => this._next(), 110); };
        a.onended = done; a.onerror = done; a.play().catch(done); setTimeout(done, 9000);
        return;
      }
    },
    hold(on) { this.held = on; if (!on) this._next(); },   // paused while a cutscene with its own voice plays
    hush() { this.q.length = 0; if (this.cur) { try { this.cur.pause(); } catch (e) {} this.cur = null; } }
  };

  /* ================= BOOT / PRESS START ================= */
  function boot() {
    const el = $("boot"); if (!el) return;
    const urls = ["./background.webp", "./logo.webp", "./hall.webp", "./vs.webp", "./round-sign.webp", "./assets/ui/loading_bg.webp", "./assets/fx/impact_star_01.webp",
      ...[1, 2, 3, 4, 5].map(THUMB)];
    let done = 0; const bar = el.querySelector(".bar i");
    Promise.all(urls.map(u => new Promise(r => { const i = new Image(); i.onload = i.onerror = () => { done++; bar.style.width = (done / urls.length * 100) + "%"; r(); }; i.src = u; })))
      .then(() => setTimeout(() => el.classList.add("ready"), 250));
    const go = e => {
      if (!el.classList.contains("ready")) return;
      if (e && e.type === "keydown") e.preventDefault();
      Snd.unlock(); el.classList.add("gone"); setTimeout(() => el.remove(), 600);
      setTimeout(() => ["./vs-bg.webp", ...[1, 2, 3, 4, 5].flatMap(n => [FULL(n), "./" + n + "_1.webp", "./" + n + "_2.webp"])].forEach(u => { const i = new Image(); i.src = u; }), 300);
      removeEventListener("keydown", go, true); removeEventListener("pointerdown", go, true);
      setTimeout(() => { Snd.playMusic("music_menu"); Snd.ann("welcome"); }, 120);
      // deep link: ?join=CODE
      const code = new URLSearchParams(location.search).get("join");
      if (code) setTimeout(() => MP.openLobby(code), 400);
    };
    addEventListener("keydown", go, true); addEventListener("pointerdown", go, true);
  }

  /* ================= MENU / SELECT HOOKS ================= */
  function hookMenus() {
    document.querySelectorAll(".item").forEach(b => { b.addEventListener("mouseenter", () => Snd.sfx("hover", .6)); b.addEventListener("click", () => Snd.sfx("click")); });
    document.addEventListener("keydown", e => { if (!FB.active() && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) Snd.sfx("hover", .5); if (!FB.active() && e.key === "Enter") Snd.sfx("click"); });
    document.addEventListener("click", e => { if (e.target.closest && e.target.closest(".nav-btn, .back, .cbtn, .vs-start, .card")) Snd.sfx("click"); }, true);
    // select screen: rebuild the side cards into stats + bio cards
    const left = $("leftPanel"), right = $("rightPanel");
    if (left && right) {
      left.innerHTML = '<div class="panel-kicker">FIGHTER STATS</div><div class="card-body"><div class="style-title" id="styleTitle"></div>' +
        ["SPEED", "POWER", "DEFENSE", "COMBO"].map((k, i) => '<div class="stat-row"><span>' + k + '</span><div class="stat-bar"><i id="stb' + i + '"></i></div></div>').join("") +
        '<div class="stat-row" style="grid-template-columns:auto 1fr"><span>SPECIAL</span><b id="stSpecial" style="font-weight:400;color:var(--red);text-align:right"></b></div>' +
        '<p class="fight-copy" id="fightCopy"></p></div>';
      right.innerHTML = '<div class="panel-kicker">CHARACTER BIO</div><div class="card-body"><div class="bio-name" id="cname"></div><div class="bio-sub" id="bioSub"></div><p class="bio-story" id="story"></p></div>';
    }
    window.FBSelect = function (i) {
      const id = i + 1, st = STATS[id];
      st.forEach((v, n) => { const b = $("stb" + n); if (b) b.style.width = (v * 20) + "%"; });
      const sp = $("stSpecial"); if (sp) sp.textContent = SPECIAL[id];
      setTimeout(() => warm(id), 150); // start downloading this fighter's frames early
      Snd.sfx("hover", .7);
    };
    // settings modal
    const set = $("settings");
    if (set) {
      set.querySelector(".panel").innerHTML = '<h2 id="setTitle">SETTINGS</h2>' +
        rng("MUSIC", "music") + rng("SOUND EFFECTS", "sfx") +
        seg("CPU DIFFICULTY", "diff", [["easy", "EASY"], ["normal", "NORMAL"], ["hard", "HARD"]]) +
        seg("HIT EFFECTS", "fx", [["low", "LOW"], ["normal", "NORMAL"]]) +
        seg("SCREEN SHAKE", "shake", [[true, "ON"], [false, "OFF"]]) +
        '<label class="row">FULLSCREEN <span class="toggle"><input type="checkbox" id="fs" /> ON</span></label>' +
        '<button class="back" data-close="settings">BACK</button>';
      set.querySelectorAll("input[type=range]").forEach(r => r.addEventListener("input", () => { S[r.dataset.k] = +r.value; saveSettings(); if (r.dataset.k === "sfx") Snd.sfx("light"); }));
      set.querySelectorAll(".seg button").forEach(b => b.addEventListener("click", () => {
        const k = b.parentNode.dataset.k; let v = b.dataset.v; if (v === "true") v = true; if (v === "false") v = false;
        S[k] = v; saveSettings(); b.parentNode.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); Snd.sfx("click");
      }));
      set.querySelector("[data-close]").addEventListener("click", () => { if (typeof closeOverlays === "function") closeOverlays(); });
      $("fs").addEventListener("change", async e => { try { if (e.target.checked) await document.documentElement.requestFullscreen(); else if (document.fullscreenElement) await document.exitFullscreen(); } catch (_) {} });
    }
    function rng(label, k) { return '<label class="row">' + label + ' <input type="range" min="0" max="100" value="' + S[k] + '" data-k="' + k + '" /></label>'; }
    function seg(label, k, opts) { return '<div class="row">' + label + ' <span class="seg" data-k="' + k + '">' + opts.map(([v, t]) => '<button type="button" data-v="' + v + '" class="' + (S[k] === v ? "on" : "") + '">' + t + "</button>").join("") + "</span></div>"; }
  }

  /* ================= FIGHT ENGINE ================= */
  const frameUrl = (id, anim, i) => "./assets/chars/" + id + "_" + anim + "_" + String(i + 1).padStart(2, "0") + ".webp";
  const fxUrl = n => "./assets/fx/" + n + ".webp";
  const missing = {}; // id -> {anim:true}
  const cache = new Map();
  function load(url) {
    if (cache.has(url)) return cache.get(url).p;
    const im = new Image(); im.decoding = "async";
    // decode() can stall while the tab is in the background, so never wait on it for more than 1.5 s
    const p = new Promise(res => { im.onload = () => Promise.race([im.decode ? im.decode().catch(() => {}) : null, new Promise(r => setTimeout(r, 1500))]).then(() => res(true)); im.onerror = () => res(false); });
    im.src = url; cache.set(url, { im, p }); return p;
  }
  function preload(a, b, onProgress) {
    const jobs = [];
    ["fight_arena_background", "fight_hud_frame", "typing_panel_frame", "typing_input_frame", "round_transition_burst", "hud_combo_badge", "loading_bg"].forEach(n => jobs.push(load("./assets/ui/" + n + ".webp")));
    ["pow", "bam", "wham", "crack", "smack", "bonk", "impact_star_01", "impact_star_02", "dust_puff", "hit_spark_small", "impact_burst_large"].forEach(n => jobs.push(load(fxUrl(n))));
    [a, b].forEach(id => { jobs.push(load(THUMB(id)), load(FULL(id))); for (const an in FRAMES) for (let i = 0; i < FRAMES[an]; i++) jobs.push(load(frameUrl(id, an, i)).then(ok => { if (!ok) { (missing[id] = missing[id] || {})[an] = true; } })); });
    [a, b].forEach(id => jobs.push(loadVideo("roast_" + id)));
    let done = 0; jobs.forEach(j => j.then(() => { done++; onProgress && onProgress(done / jobs.length); }));
    // never let one slow file hold the match hostage: go after 20 s whatever is left
    return Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, 20000))]);
  }
  function warm(id) { for (const an in FRAMES) for (let i = 0; i < FRAMES[an]; i++) load(frameUrl(id, an, i)).then(ok => { if (!ok) (missing[id] = missing[id] || {})[an] = true; }); }
  const animOf = (id, an) => (missing[id] && missing[id][an]) ? animOf(id, FALLBACK[an] || "idle") : an;

  const el = {};
  function grabEls() {
    Object.assign(el, { root: $("fight"), arena: $("fArena"), cam: $("fCam"), fx: $("fFx"), banner: $("fBanner"), bnBig: $("bnBig"), bnSub: $("bnSub"), flash: $("fFlash"),
      speed: $("fSpeed"), vig: $("fVig"), cut: $("fCutin"), cutImg: $("cutImg"), cutName: $("cutName"), tape: $("fTape"), ticker: $("fTicker"), label: $("fLabel"),
      combo: $("fCombo"), comboN: $("fComboN"), guard: $("fGuard"), wpm: $("stWpm"), acc: $("stAcc"), words: $("stWords"), timer: $("hudTimer"), round: $("hudRound"),
      hud: $("fHud"), panel: $("fPanel"), dim: $("fDim"), card: $("fCard"), loading: $("fLoading"), loadBar: $("ldBar"), ldStatus: $("ldStatus"),
      ncL: $("ncL"), ncR: $("ncR"), spL: $("spL"), spR: $("spR"), world: $("fWorld"), bg: $("fBg") });
  }
  function mkF(node) {
    return { el: node, img: node.querySelector("img"), bubble: node.querySelector(".bubble"), id: 0, anim: "idle", frame: 0, acc: 0, fps: 8, loop: true, onFrame: null, onEnd: null,
      holdAt: -1, holding: false, cur: "", x: 0, y: 0, vy: 0, kx: 0, dashTo: null, state: "idle", hp: 100, meter: 0, windup: 0, move: null, bubbleT: 0, air: false };
  }
  let opp, ply;
  const fxPool = []; let fxI = 0;

  const G = { on: false, mode: "cpu", state: "off", paused: false, round: 0, timeLeft: ROUND_TIME, t: 0, tl: null, tlI: 0, hitstop: 0, timeScale: 1, slowT: 0,
    text: "", pos: 0, wordStart: 0, wordErr: false, wordStarted: false, combo: 0, rng: Math.random, seed: 1, ai: 0, guard: 1, lastKey: -9, guardOn: false, errHeat: 0,
    r: null, rounds: [], W: 1, H: 1, fs: 200, lastCd: -1, camX: 0, camY: 0, chase: null, chaseCool: 0, streak: { f: null, n: 0 }, lastTalk: 0, gt: 0, lowTalk: [false, false], fxCool: 0, cine: false, seq: null, remoteBlock: false, wordsFxT: 0, specialReady: false, pendingStart: null };
  const newStats = () => ({ correct: 0, incorrect: 0, words: 0, attempted: 0, active: 0, best: 0, dealt: 0, taken: 0 });
  const isAuth = () => G.mode !== "guest";

  /* ---------- animation ---------- */
  function setFrame(f) { const u = frameUrl(f.id, f.anim, f.frame); if (f.cur !== u) { f.cur = u; f.img.src = u; } }
  function play(f, an, o = {}) {
    f.anim = animOf(f.id, an); f.frame = 0; f.acc = 0; f.fps = o.fps || 8; f.loop = !!o.loop;
    f.onFrame = o.onFrame || null; f.onEnd = o.onEnd || null; f.holdAt = o.holdAt == null ? -1 : o.holdAt; f.holding = o.holdAt != null; setFrame(f);
  }
  function toIdle(f) { f.state = "idle"; f.move = null; f.dashTo = null; play(f, "idle", { fps: P[f.id].idle, loop: true }); }
  function stepAnim(f, dt) {
    if (f.holding && f.frame === f.holdAt) return;
    f.acc += dt * f.fps;
    while (f.acc >= 1) {
      f.acc -= 1;
      if (f.frame + 1 >= FRAMES[f.anim]) {
        if (f.loop) f.frame = 0;
        else { const cb = f.onEnd; f.onEnd = null; f.acc = 0; if (cb) cb(); return; }
      } else f.frame++;
      setFrame(f); if (f.onFrame) f.onFrame(f.frame);
      if (f.holding && f.frame === f.holdAt) return;
    }
  }

  /* ---------- layout & motion ---------- */
  function layout() {
    const r = el.arena.getBoundingClientRect(); G.W = r.width; G.H = r.height;
    const baseH = el.root.getBoundingClientRect().height * (innerWidth <= 760 ? .64 : .69); // fighter size stays the same in full-screen moments
    G.fs = Math.round(Math.min(baseH * .72, r.width * (r.width < 700 ? .46 : .33)));
    [opp, ply].forEach(f => f.el.style.setProperty("--fs", G.fs + "px"));
  }
  addEventListener("resize", () => { if (G.on) layout(); });
  const dir = f => f === opp ? 1 : -1;
  const other = f => f === opp ? ply : opp;
  const homeGap = () => G.fs * .92;
  const camR = () => G.W * .32; // how far the world extends past each screen edge
  const bounds = () => [-camR() + G.fs * .42, G.W + camR() - G.fs * .42];
  const scr = x => x - G.camX + G.W / 2; // world x -> screen x
  // camera move: translate + scale `box` so the centre of `target` lands in the middle of the screen
  function focusOn(box, target, s) {
    box.style.transformOrigin = "0 0";
    const b = box.getBoundingClientRect(), t = target.getBoundingClientRect(), root = el.root.getBoundingClientRect();
    const px = t.left - b.left + t.width / 2, py = t.top - b.top + t.height / 2;      // target centre in box space (box is unscaled here)
    const cx = root.width / 2 - (b.left - root.left), cy = root.height / 2 - (b.top - root.top);
    // never pan past the edge of the box: the scaled box must still cover the whole screen
    const tx = clamp(cx - s * px, root.width - (b.left - root.left) - s * b.width, -(b.left - root.left));
    const ty = clamp(cy - s * py, root.height - (b.top - root.top) - s * b.height, -(b.top - root.top));
    box.style.transform = "translate(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px) scale(" + s + ")";
  }
  function spinStart(f, axis, amt, dur) { f.spin = { axis, amt, dur, t: 0 }; }
  function spinStop(f) { f.spin = null; f.el.style.setProperty("--rot", "0deg"); f.el.style.setProperty("--ry", "0deg"); }
  function motion(dt) {
    // the pair is free to drift around the wider world; only a gentle pull back toward the centre
    const [blo, bhi] = bounds(), mid0 = (opp.x + ply.x) / 2;
    const mid = clamp(mid0, blo + homeGap() / 2, bhi - homeGap() / 2);
    const midT = mid + (G.W / 2 - mid) * Math.min(1, dt * .45);
    for (const f of [opp, ply]) {
      const [lo, hi] = bounds();
      if (f.dashTo != null) f.x += (f.dashTo - f.x) * Math.min(1, dt * 22);
      else if (!f.air && ["idle", "block", "windup", "hit"].includes(f.state) && G.state !== "intro0") {
        const home = midT - dir(f) * homeGap() / 2;
        f.x += (home - f.x) * Math.min(1, dt * (f.state === "hit" ? 1.2 : 3));
      }
      if (f.kx) { f.x += f.kx * dt; f.kx *= Math.exp(-7 * dt); if (Math.abs(f.kx) < 5) f.kx = 0; }
      f.x = clamp(f.x, lo, hi);
      if (f.air || f.y > 0 || f.vy) {
        f.vy -= G.H * 4.2 * dt; f.y += f.vy * dt;
        if (f.y <= 0) { f.y = 0; f.vy = 0; if (f.air) { f.air = false; land(f); } }
      }
      f.el.style.setProperty("--x", f.x.toFixed(1) + "px");
      f.el.style.setProperty("--y", f.y.toFixed(1) + "px");
      f.el.style.setProperty("--ss", (1 - Math.min(.5, f.y / G.H)).toFixed(2));
      if (f.spin) {
        f.spin.t += dt; const p = Math.min(1, f.spin.t / f.spin.dur), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        f.el.style.setProperty(f.spin.axis === "y" ? "--ry" : "--rot", (e * f.spin.amt).toFixed(1) + "deg");
        if (p >= 1) spinStop(f);
      }
    }
    // camera follows the fight
    const cT = clamp(mid0, G.W / 2 - camR(), G.W / 2 + camR());
    G.camX += (cT - G.camX) * Math.min(1, dt * 3.2);
    const off = G.W / 2 - G.camX;
    const top = Math.max(opp.y, ply.y), cyT = (G.chase || opp.air || ply.air) ? clamp(top - G.H * .22, 0, G.H * .55) : 0; // tilt up to keep airborne fighters in frame
    G.camY += (cyT - G.camY) * Math.min(1, dt * (cyT > G.camY ? 5 : 7));
    el.world.style.transform = "translate3d(" + off.toFixed(1) + "px," + G.camY.toFixed(1) + "px,0)";
    el.bg.style.transform = "translate3d(" + (off * .6).toFixed(1) + "px," + G.camY.toFixed(1) + "px,0)";
    if (G.chaseCool > 0) G.chaseCool -= dt;
    if (G.chase && G.chase.wait != null && (G.chase.wait -= dt) <= 0) { const c = G.chase; c.wait = null; chase(c.att, c.def); }
    if (G.chase && G.chase.wait == null && (G.chase.life = (G.chase.life || 0) + dt) > 2.6) G.chase = null; // safety
    // attacks frozen on their impact pose: steer into the target, land the moment they touch
    for (const f of [opp, ply]) {
      const w = f.hitWait; if (!w) continue;
      const d = other(f); w.t += dt;
      if (f.state !== "attack") { cancelHit(f); continue; }
      f.dashTo = d.x - dir(f) * G.fs * w.reach;
      if (w.t > .22 && Math.abs(f.y - d.y) >= G.fs * .26) { f.y += (d.y - f.y) * Math.min(1, dt * 9); f.vy *= Math.exp(-6 * dt); if (f.y > 1) f.air = true; }
      if (touching(f, d, w.reach)) w.fire(); else if (w.t > 1.2) cancelHit(f);
    }
    // keep fighters from passing through each other
    const minGap = G.fs * .34;
    if (ply.x - opp.x < minGap) { const c = (ply.x + opp.x) / 2; opp.x = c - minGap / 2; ply.x = c + minGap / 2; }
  }
  function land(f) {
    if (G.on) { spawnFx("dust_puff", f.x, G.H * .95, G.fs * .32, { rot: 0, dur: .5 }); Snd.sfx("fall", .45); }
    if (f.state === "down") { if (animOf(f.id, "down") === "down") { play(f, "down", { fps: 1, holdAt: 2 }); f.frame = 2; setFrame(f); } else { f.el.classList.add("ko"); play(f, "hit", { fps: 1, holdAt: 3 }); f.frame = 3; setFrame(f); } return; }
    if (f.slammed) { // spiked into the ground
      f.slammed = false; spawnFx("impact_burst_large", f.x, G.H * .9, G.fs * .8, { dur: .5 }); spawnFx("dust_puff", f.x, G.H * .95, G.fs * .6, { rot: 0, dur: .6 });
      shake(true); flash(); Snd.sfx("ko", .7); pop("SLAM!", f.x, true, "ultdmg"); G.chase = null;
    }
    if (f.state === "airhit") { f.state = "hit"; play(f, "hit", { fps: 10, onEnd() { if (f.state === "hit") toIdle(f); } }); }
  }
  // launched opponent -> attacker leaps after them -> spikes them back down (camera tilts up to follow)
  function chase(att, def) {
    if (!G.on || G.state !== "playing" || G.cine || !def.air || def.state !== "airhit" || def.hp <= 0) { G.chase = null; return; }
    G.chase = { att, def, life: 0 };
    att.pendingHit = null; att.state = "attack";
    startAttack(att, "spike", { auth: isAuth(), chase: true });
    const g = G.H * 4.2, top = def.y + Math.max(0, def.vy) ** 2 / (2 * g); // where they'll peak
    att.air = true; att.vy = Math.sqrt(2 * g * Math.max(G.fs * .3, top + G.fs * .2 - att.y)); // leap up to meet them
    att.dashTo = def.x - dir(att) * G.fs * .3; spinStart(att, "z", 360 * dir(att), .32);
    Snd.sfx("whoosh_big", .8); pop("AIR CHASE!", att.x, false, "move");
  }

  /* ---------- fx ---------- */
  function spawnFx(name, x, y, size, o = {}) {
    const im = fxPool[fxI++ % fxPool.length];
    im.classList.remove("pop"); void im.offsetWidth; im.src = fxUrl(name);
    im.style.left = x + "px"; im.style.top = y + "px";
    im.style.setProperty("--sz", size + "px"); im.style.setProperty("--rot", (o.rot ?? rand(-12, 12)).toFixed(1) + "deg"); im.style.setProperty("--dur", (o.dur || .4) + "s");
    im.classList.add("pop");
  }
  function contact(def) { return [def.x - dir(def) * G.fs * .1, G.H * .96 - G.fs * .56 - def.y]; }
  function shake(big) { if (!S.shake) return; el.arena.classList.remove("shake", "shake-big"); void el.arena.offsetWidth; el.arena.classList.add(big ? "shake-big" : "shake"); }
  function flash() { el.flash.classList.remove("on"); void el.flash.offsetWidth; el.flash.classList.add("on"); }
  function ghost(f) { // short afterimage on dashes
    const g = document.createElement("img"); g.className = "ghost" + (f === opp ? " flip" : ""); g.src = f.cur;
    g.style.width = g.style.height = G.fs + "px"; g.style.left = (f.x - G.fs / 2) + "px"; g.style.bottom = "4%"; g.style.transform = (f === opp ? "scaleX(-1) " : "") + "translateY(" + (-f.y) + "px)";
    el.world.appendChild(g); g.animate([{ opacity: .45 }, { opacity: 0 }], { duration: 260, easing: "ease-out" }).onfinish = () => g.remove();
  }
  function bubble(f, text, dur = 2) { if (!text) return; f.bubble.textContent = text; f.bubble.classList.add("on"); f.bubbleT = dur; }
  function say(f, key) { bubble(f, LINES[f.id][key], 2.2); Snd.voice(f.id, key); }
  // situational trash talk: whoever is dominating roasts the other (never the same line twice in a row)
  function roast(f) {
    const L = ROASTS[f.id]; if (!L || !G.on || G.state !== "playing") return;
    let k; do { k = Math.floor(Math.random() * L.length); } while (L.length > 1 && k === f.lastRoast); f.lastRoast = k;
    bubble(f, L[k], 2.6); Snd.voice(f.id, "roast" + (k + 1), 1.2);
  }
  function talkCheck(att, def) {
    const now = G.gt;
    if (G.streak.f === att) G.streak.n++; else G.streak = { f: att, n: 1 };
    const low = def.hp < 35 && !G.lowTalk[def === ply ? 1 : 0];
    if ((G.streak.n >= 3 || low) && now - G.lastTalk > 6.5 && !G.cine) {
      if (low) G.lowTalk[def === ply ? 1 : 0] = true;
      G.lastTalk = now; G.streak.n = 0; setTimeout(() => roast(att), 380);
    }
  }
  function pop(text, x, bad, kind) { const d = document.createElement("div"); d.className = "combo-pop" + (bad ? " bad" : "") + (kind ? " " + kind : ""); d.textContent = text; d.style.left = scr(x) + "px"; d.style.top = "24%"; el.arena.appendChild(d); setTimeout(() => d.remove(), 1000); }

  /* ---------- hud ---------- */
  function setHp(f) {
    const box = f === opp ? $("hpOpp") : $("hpPly"); const v = clamp(f.hp, 0, 100);
    box.querySelector(".fill").style.width = v + "%"; box.querySelector(".lag").style.width = v + "%";
    box.classList.toggle("low", v <= 50 && v > 25); box.classList.toggle("crit", v <= 25);
  }
  function setMeter(f) { const m = f === opp ? el.spL : el.spR; m.querySelector("i").style.height = (f.meter * 100) + "%"; m.classList.toggle("full", f.meter >= 1); }
  function setPips() {
    const n = who => G.rounds.filter(r => r.winner === who).length;
    [["pipsPly", "ply"], ["pipsOpp", "opp"]].forEach(([id, who]) => { const k = n(who); $(id).querySelectorAll("b").forEach((b, i) => b.classList.toggle("won", i < k)); });
  }
  const wpm = (c, a) => a > 2 ? Math.round((c / 5) / (a / 60)) : 0;
  const acc = (c, i) => c + i ? Math.round(c / (c + i) * 100) : 100;
  function updStats() { const r = G.r; el.wpm.textContent = wpm(r.correct, r.active); el.acc.textContent = acc(r.correct, r.incorrect) + "%"; el.words.textContent = r.words; }
  function setCombo(bump) { el.comboN.textContent = G.combo; el.combo.classList.toggle("hot", G.combo >= 5); if (bump) { el.combo.classList.remove("bump"); void el.combo.offsetWidth; el.combo.classList.add("bump"); } }
  function banner(big, sub, noBurst) { el.bnBig.textContent = big; el.bnSub.textContent = sub || ""; el.banner.classList.toggle("nob", !!noBurst); el.banner.classList.remove("on"); void el.banner.offsetWidth; el.banner.classList.add("on"); }
  const hideBanner = () => el.banner.classList.remove("on");

  /* ---------- sentences / ticker ---------- */
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const recent = (() => { try { return JSON.parse(localStorage.getItem("fb_recent") || "[]"); } catch (e) { return []; } })();
  function nextSentence() {
    let pool = SENTENCES[G.round].filter(x => G.mode !== "cpu" || !recent.includes(x));
    if (pool.length < 6) pool = SENTENCES[G.round]; if (!G.bag || !G.bag.length) { G.bag = pool.map((s, i) => i); for (let i = G.bag.length - 1; i > 0; i--) { const j = Math.floor(G.rng() * (i + 1)); [G.bag[i], G.bag[j]] = [G.bag[j], G.bag[i]]; } }
    const out = pool[G.bag.pop()];
    if (G.mode === "cpu") { recent.push(out); while (recent.length > 120) recent.shift(); try { localStorage.setItem("fb_recent", JSON.stringify(recent)); } catch (e) {} }
    return out;
  }
  function refill() { while (G.text.length - G.pos < 90) G.text += (G.text ? " " : "") + nextSentence(); }
  function renderTape() {
    const a = Math.max(0, G.pos - 30), b = Math.min(G.text.length, G.pos + 70); let h = "";
    for (let i = a; i < b; i++) {
      const ch = G.text[i], cls = i < G.pos ? "ok" : i === G.pos ? "cur" + (ch === " " ? " space" : "") : "";
      h += '<span' + (cls ? ' class="' + cls + '"' : "") + ">" + (ch === " " ? (i >= G.pos ? '<u class="sp">_</u>' : "&nbsp;") : ch === "<" ? "&lt;" : ch === "&" ? "&amp;" : ch) + "</span>";
    }
    el.tape.innerHTML = h;
    const cur = el.tape.querySelector(".cur");
    const off = cur ? cur.offsetLeft : el.tape.scrollWidth;
    el.tape.style.setProperty("--tx", (el.ticker.clientWidth * .3 - off) + "px");
  }
  function markBad() {
    const c = el.tape.querySelector(".cur"); if (c) { c.classList.add("bad"); setTimeout(() => c.classList.remove("bad"), 220); }
    el.ticker.classList.remove("shake"); void el.ticker.offsetWidth; el.ticker.classList.add("shake");
  }

  /* ---------- combat ---------- */
  function chooseMove(word, clean) {
    const L = word.replace(/[^A-Za-z]/g, "").length;
    const r = Math.random();
    if (clean && G.combo > 0 && G.combo % 10 === 0) return pick1(["frontflip", "backflip", "axe", "flurry"]);
    if (clean && G.combo > 0 && G.combo % 5 === 0) return pick1(["upper", "spin", "knee", "fly"]);
    if (L <= 3) return r < .65 ? "jab" : "chop";
    if (L <= 5) return r < .45 ? "jab" : r < .8 ? "kick" : "sweep";
    if (L <= 7) return r < .35 ? "kick" : r < .55 ? "palm" : r < .75 ? "fly" : r < .9 ? "knee" : "spin";
    return r < .3 ? "heavy" : r < .5 ? "upper" : r < .65 ? "spin" : r < .8 ? "flurry" : pick1(["frontflip", "backflip", "axe"]);
  }
  // starts an attack animation; `auth` resolves the hit locally at the impact frame
  // fighters are really touching: close enough sideways AND at the same height
  function touching(att, def, reach) { return Math.abs(att.y - def.y) < G.fs * .26 && Math.abs(att.x - def.x) < G.fs * ((reach || .6) + .4); }
  // an attack that hasn't connected yet: land it only if they're touching, otherwise it whiffs
  function flushHit(f) {
    const p = f.pendingHit; if (!p) return;
    if (touching(f, other(f), MOVES[f.move] && MOVES[f.move].reach)) p(); else cancelHit(f);
  }
  function cancelHit(f) { f.pendingHit = null; f.hitWait = null; if (f.holding && f.holdAt >= 0 && f.state === "attack") { f.holding = false; f.holdAt = -1; } }
  function startAttack(att, mv, o = {}) {
    const def = other(att), m = MOVES[mv];
    flushHit(att);
    att.state = "attack"; att.move = mv; att.el.classList.add("front"); def.el.classList.remove("front");
    att.dashTo = def.x - dir(att) * G.fs * m.reach;
    if (Math.abs(att.dashTo - att.x) > G.fs * .2) ghost(att);
    if (m.jump) { att.air = true; att.vy = G.H * m.jump * 2.4; }
    // opponent is up in the air: jump up after them so the hit visibly lands in the air
    if (def.air && def.state === "airhit" && !def.slammed && !m.slam) {
      const dy = def.y + Math.max(0, def.vy) * .2 - att.y; // only ever jump UP to meet them, never past them
      if (dy > 0) { att.air = true; att.vy = Math.max(att.vy || 0, Math.sqrt(2 * G.H * 4.2 * (dy + G.fs * .1))); }
    }
    if (m.flip) spinStart(att, "z", 360 * m.flip * dir(att), m.flipT / P[att.id].atk);
    if (m.spin) spinStart(att, "y", 360, m.spin / P[att.id].atk);
    att.el.classList.toggle("crouch", !!m.crouch);
    if (m.lunge) { ghost(att); setTimeout(() => ghost(att), 60); el.speed.classList.add("on"); setTimeout(() => { if (!G.cine) el.speed.classList.remove("on"); }, 380); }
    if (m.name && !o.cine && !o.chainLeft && G.state === "playing") pop(m.name, att.x, false, "move");
    Snd.sfx(m.swing, .55, rand(.95, 1.08));
    const fire = () => { att.pendingHit = null; att.hitWait = null; if (att.holding) { att.holding = false; att.holdAt = -1; } if (o.auth) resolveHit(att, mv, o); };
    // the blow only lands when it physically reaches them: freeze on the impact pose until the fighters meet
    const hit = () => {
      if (o.cine || !G.on || touching(att, def, m.reach)) { fire(); return; }
      if (!att.hitWait) { att.hitWait = { fire, t: 0, reach: m.reach }; att.holding = true; att.holdAt = att.frame; }
    };
    att.pendingHit = hit;
    play(att, m.anim, { fps: m.fps * P[att.id].atk * (o.speed || 1), onFrame(fr) { if (fr === m.imp && att.pendingHit === hit) hit(); },
      onEnd() {
        if (att.pendingHit === hit) hit(); att.el.classList.remove("crouch");
        const left = o.chainLeft || (m.chain && m.chain.slice());
        if (left && left.length && att.state === "attack" && (G.state === "playing" || o.cine)) { startAttack(att, left[0], Object.assign({}, o, { chainLeft: left.slice(1) })); return; }
        att.dashTo = null; att.el.classList.remove("front"); if (att.state === "attack") { if (att.air) att.state = "idle"; else toIdle(att); } } });
  }
  function resolveHit(att, mv, o = {}) {
    if (!G.on || (G.state !== "playing" && !o.cine)) return;
    const def = other(att), m = MOVES[mv];
    let blocked = false;
    if (!o.cine) {
      if (def === ply) blocked = typingGuard();
      else if (G.mode === "cpu") blocked = def.state === "idle" && Math.random() < 1.6 * P[def.id].block * (G.combo >= 5 ? .3 : 1) * aiDiff().block;
      else blocked = G.remoteBlock && !def.air && !TOUGH.includes(def.state);
    }
    let dmg = m.dmg * (o.mult || 1);
    if (att === opp && G.mode === "cpu") dmg *= 1.75 * P[opp.id].dmg * [1, 1.12, 1.25][G.round] * aiDiff().dmg; // CPU hits are tuned to be a real threat
    if (blocked) dmg *= .2;
    if (o.dmg != null) dmg = o.dmg;
    dmg = Math.round(dmg * 10) / 10;
    const final = !o.noKo && def.hp - dmg <= 0;
    applyHit(att, mv, { dmg, blocked, final, cine: o.cine, last: o.last, big: o.big });
    if (G.mode === "host") Net.send({ t: "hit", a: att === ply ? "H" : "G", mv, dmg, blocked, final, hpH: ply.hp, hpG: opp.hp, cine: !!o.cine, last: !!o.last, big: !!o.big });
    if (final && !o.cine) endRound("ko");
  }
  // visuals + hp for a resolved hit (runs on every client)
  function applyHit(att, mv, h) {
    const def = other(att), m = MOVES[mv], heavy = m.tier >= 2 || h.cine;
    const [x, y] = contact(def);
    def.hp = Math.max(0, def.hp - h.dmg); setHp(def);
    if (G.r) { if (att === ply) G.r.dealt += h.dmg; else G.r.taken += h.dmg; }
    if (att === opp && !h.blocked && !h.cine) { ply.meter = Math.max(0, ply.meter - .04); setMeter(ply); opp.meter = Math.min(1, opp.meter + .05); setMeter(opp); }
    if (h.blocked) {
      Snd.sfx("block", .7); spawnFx("hit_spark_small", x, y, G.fs * .26);
      if (def === ply) { G.guard = Math.max(0, G.guard - .45); guardSync(); }
      if (G.mode !== "cpu" || def === ply) pop("BLOCKED!", def.x, false, "move");
      def.kx = dir(att) * G.fs * 1.2;
      if (def !== ply && def.state === "idle" && !def.air && Math.random() < .4) { // CPU dodges with a back flip
        def.kx = dir(att) * G.fs * 4; def.air = true; def.vy = G.H * .5 * 2.4; spinStart(def, "z", -360 * dir(def), .5); pop("DODGE!", def.x, false, "move"); Snd.sfx("whoosh_big", .5); return;
      }
      if (def.state === "idle") { def.state = "block"; play(def, "block", { fps: 16, onEnd() { if (def.state === "block") toIdle(def); } }); }
      return;
    }
    Snd.sfx(m.sfx, heavy ? .95 : .75, rand(.92, 1.06));
    if (def.spin) spinStop(def);
    if (!h.cine && !h.final) talkCheck(att, def);
    // effects used sparingly: a spark every hit, a comic word only on big hits (with cooldown)
    spawnFx("hit_spark_small", x, y, G.fs * (heavy ? .34 : .24));
    if (heavy && G.wordsFxT <= 0 && S.fx !== "low") { spawnFx(pick1(m.tier >= 2 ? ["wham", "crack", "pow"] : WORDS_FX), x + dir(att) * G.fs * .05, y - G.fs * .18, G.fs * .5); G.wordsFxT = 1.4; }
    if (h.final || h.last || h.big) { spawnFx("impact_burst_large", x, y, G.fs * .7, { dur: .5 }); flash(); }
    def.el.classList.add("hurt"); setTimeout(() => def.el.classList.remove("hurt"), 90);
    if (heavy) { G.hitstop = .075 * P[att.id].weight; shake(true); } else if (m.tier === 1) shake(false);
    // reaction
    if (def.state === "windup" && (heavy || h.final)) { def.windup = 0; def.el.classList.remove("tele"); G.ai = rand(...P[def.id].ai) * aiScale(); }
    if (def.state === "windup") { def.el.classList.add("hurt"); setTimeout(() => def.el.classList.remove("hurt"), 90); return; } // light hits don't stop a wind-up
    flushHit(def);
    if (def.state === "attack" && !heavy && !h.final) return; // light hits don't interrupt an attack
    def.dashTo = null; def.kx = dir(att) * G.fs * m.knock * 6;
    if (h.final || h.last) { knockdown(def, att); return; }
    if (m.slam) { att.vy = Math.min(att.vy, G.H * .45); def.state = "airhit"; def.air = true; def.slammed = true; def.vy = -G.H * 3.6; def.kx = dir(att) * G.fs * .8; play(def, "hit", { fps: 1, holdAt: 2 }); G.hitstop = .12; flash(); return; }
    if (m.lift || def.air) {
      def.state = "airhit"; def.air = true; def.vy = Math.max(def.vy, G.H * (m.lift || .35) * 2.6); play(def, "hit", { fps: 1, holdAt: 1 });
      if (m.lift > 0 && !h.cine && !G.chase && G.chaseCool <= 0 && G.state === "playing" && def.hp > 0) { G.chaseCool = 1.2; G.chase = { att, def, wait: .14 }; }
      return;
    }
    def.state = "hit"; play(def, "hit", { fps: 12, onEnd() { if (def.state === "hit") toIdle(def); } });
  }
  function knockdown(def, att) {
    def.state = "down"; def.air = true; def.vy = G.H * 1.25; def.kx = dir(att) * G.fs * 4.5;
    if (animOf(def.id, "down") === "down") play(def, "down", { fps: 7, holdAt: 1 }); else play(def, "hit", { fps: 7, holdAt: 2 }); slowmo(.9);
    Snd.sfx("ko", .9);
  }
  function slowmo(t) { G.slowT = t; G.timeScale = .3; }

  /* ---------- AI (cpu mode) ---------- */
  const aiScale = () => .74 * [1, .9, .8][G.round] * aiDiff().speed;
  const aiDiff = () => ({ easy: { speed: 1.3, dmg: .75, block: .6, meter: .7 }, normal: { speed: .92, dmg: 1.12, block: 1.15, meter: 1 }, hard: { speed: .45, dmg: 2.3, block: 2.6, meter: 1.4 } })[S.diff] || { speed: .92, dmg: 1.12, block: 1.15, meter: 1 };
  function aiPickMove() { const mix = P[opp.id].mix; let tot = 0; for (const k in mix) tot += mix[k]; let r = Math.random() * tot; for (const k in mix) { r -= mix[k]; if (r <= 0) return k; } return "jab"; }
  function aiStart(fast) {
    if (opp.meter >= 1 && !fast) { special(opp); return; }
    const mv = fast ? "kick" : aiPickMove();
    opp.state = "windup"; opp.move = mv; opp.windup = fast ? .18 : (MOVES[mv].tier >= 2 ? .7 : .5) * aiDiff().speed;
    opp.el.classList.add("tele"); play(opp, MOVES[mv].anim, { fps: 1, holdAt: 0 });
  }
  function aiRelease() { const mv = opp.move; opp.el.classList.remove("tele"); startAttack(opp, mv, { auth: true }); G.ai = rand(...P[opp.id].ai) * aiScale(); }

  /* ---------- cinematic video overlay ---------- */
  function playVideo(name, o = {}) {
    const box = $("fVideo"), v = $("fVid");
    $("vCap").className = "vcap" + (o.subs ? " subs" : "");
    $("vCap").innerHTML = (o.kicker ? "<small>" + o.kicker + "</small>" : "") + (o.title ? "<b>" + o.title + "</b>" : "") + (o.line ? "<i>" + o.line + "</i>" : "");
    box.style.setProperty("--accent", o.accent || "#e0241b"); box.classList.toggle("noskip", G.mode !== "cpu");
    v.muted = !o.audio; v.volume = S.voice / 100; v.currentTime = 0;
    v.src = vidBlob[name] || ("./assets/video/" + name + ".mp4");
    G.vid = { end: o.onEnd, lastT: -1, stall: 0 };
    // the clip always plays to its natural end; we only bail out if playback genuinely stalls
    const finish = () => { if (!G.vid) return; const cb = G.vid.end; G.vid = null; v.pause(); v.onended = null; if (!o.hold) box.classList.remove("on"); if (cb) cb(); };
    G.vid.finish = finish; v.onended = finish; v.onerror = finish;
    if (o.audio) { Snd.hush(); Snd.hold(true); G.vid.end = (cb => () => { Snd.hold(false); if (cb) cb(); })(o.onEnd); }
    box.classList.add("on"); v.play().catch(() => { v.muted = true; v.play().catch(finish); });
  }
  // slash-wipe transition: bars sweep in, `mid` runs while the screen is covered, bars sweep out
  function wipe(mid, accent, text) {
    const w = $("fWipe"); w.style.setProperty("--accent", accent || "#e0241b"); w.querySelector("b").textContent = text || "";
    w.classList.remove("go"); void w.offsetWidth; w.classList.add("go"); Snd.sfx("whoosh_big", .55);
    setTimeout(() => { if (G.on) mid(); }, 430);
    setTimeout(() => w.classList.remove("go"), 1000);
  }
  const hideVid = () => $("fVideo").classList.remove("on");
  function dropVid() { if (!G.vid) return; G.vid = null; const v = $("fVid"); v.pause(); v.onended = v.onerror = null; Snd.hold(false); hideVid(); }
  /* ---------- specials & finishers ---------- */
  function cutin(f) {
    el.cut.classList.toggle("right", f === ply); el.cut.style.setProperty("--accent", ACCENT[f.id]);
    el.cutImg.src = FULL(f.id); el.cutName.textContent = SPECIAL[f.id];
    el.cut.classList.remove("on"); void el.cut.offsetWidth; el.cut.classList.add("on");
  }
  function special(att, opts = {}) {
    const def = other(att), finisher = !!opts.finisher;
    att.meter = 0; G.cine = true; // the bar stays visually full until the camera has shown it off
    if (G.mode === "host" && !opts.remote) Net.send({ t: "special", a: att === ply ? "H" : "G", finisher });
    if (G.mode === "guest" && !opts.remote && att === ply) Net.send({ t: "special" });
    if (att.pendingHit) att.pendingHit = null;
    if (def.state === "windup") { def.windup = 0; def.el.classList.remove("tele"); }
    def.dashTo = null; if (!def.air && def.state !== "down") toIdle(def);
    const hasVid = VIDS.has("special_" + att.id);
    const meter = att === opp ? el.spL : el.spR;
    // build-up: panel drops -> "ULTIMATE METER FULL!" callout -> camera pushes in on the fighter -> strip -> cutscene -> hits
    Snd.sfx("charge", .9); el.vig.classList.add("on");
    el.root.classList.add("cine", "ultcam"); meter.classList.add("show", "burst");
    let hpBefore = 0;
    const auth = isAuth();
    const base = finisher ? null : [5, 6, 8];
    const steps = [
      [.75, () => { hpBefore = def.hp; ultRibbon(att, true); }],  // "ULTIMATE ATTACK" ribbon stays up while the hits land
      [1.05, () => { el.cut.classList.remove("on"); el.speed.classList.add("on"); el.cam.classList.add("zoom-s"); startAttack(att, "fly", { auth, cine: true, dmg: base ? base[0] : 0, noKo: true, speed: 1.2 }); }],
      [1.6, () => { startAttack(att, "upper", { auth, cine: true, dmg: base ? base[1] : 0, noKo: true, speed: 1.3 }); }],
      [2.15, () => { el.cam.classList.add("zoom"); startAttack(att, "heavy", { auth, cine: true, last: finisher || def.hp <= base[2], big: true, noKo: true, dmg: finisher ? Math.max(def.hp, 1) : base[2], speed: 1.2 }); }],
      [2.55, () => { const d = Math.round(hpBefore - def.hp); if (d > 0) pop("ULTIMATE −" + d + " HP", def.x, true, "ultdmg"); }],
      [2.9, () => {
        ultRibbon(att, false);
        el.speed.classList.remove("on"); el.cam.classList.remove("zoom", "zoom-s", "focus"); el.vig.classList.remove("on"); att.el.classList.remove("aura");
        if (G.state === "playing" && auth && def.hp <= 0) { G.cine = false; endRound("ko"); return; }
        if (G.state === "playing") el.root.classList.remove("cine"); // panel slides back up...
      }],
      [3.35, () => { // ...and typing resumes once it is fully back in view
        if (G.state === "playing") { G.cine = false; renderTape(); }
        if (opts.done) opts.done();
      }]
    ];
    const T = 3.1; // when the "ULTIMATE MOVE" strip slams in
    const build = [
      [.4, () => { ultCall(att); Snd.sfx("combo", .7); Snd.ann("special"); }],               // big callout: the meter fills to 100% -> FULL!
      [2.0, () => { $("fUlt").classList.add("out"); }],
      [2.2, () => {                                                                           // smooth push-in on the attacker
        $("fUlt").classList.remove("on", "out");
        focusOn(el.cam, att.img, 1.4); el.cam.classList.add("focus"); att.el.classList.add("aura"); Snd.sfx("whoosh_big", .6); say(att, "finisher");
      }],
      [T, () => { el.cam.classList.remove("focus"); el.cam.style.transform = ""; setMeter(att); meter.classList.remove("show", "burst"); el.root.classList.remove("ultcam"); cutin(att); Snd.sfx("whoosh_big", .7); }]
    ];
    const shift = (list, d) => list.map(([t, f]) => [t + d, f]);
    if (hasVid) { // 1) build-up  2) "ULTIMATE MOVE" strip  3) full-screen cutscene  4) the hits land
      G.seq = { t: 0, i: 0, steps: build.concat([[T + 1.25, () => {
        el.cut.classList.remove("on"); G.seq = null;
        playVideo("special_" + att.id, { kicker: "ULTIMATE MOVE", title: SPECIAL[att.id], accent: ACCENT[att.id], hold: true, onEnd: () => wipe(() => { hideVid(); G.seq = { t: .95, steps, i: 0 }; }, ACCENT[att.id]) });
      }]]) };
    } else G.seq = { t: 0, i: 0, steps: build.concat(shift(steps, T)) };
  }

  function ultCall(att) {
    const u = $("fUlt"), mine = att === ply;
    u.style.setProperty("--accent", ACCENT[att.id]);
    u.querySelector("img").src = THUMB(att.id);
    u.querySelector("small").textContent = (mine ? "YOUR" : NAMES[att.id] + "'S") + " ULTIMATE METER";
    u.querySelector(".uc-sub").textContent = mine ? "Your clean typing charged it up! Unleashing " + SPECIAL[att.id] + "!" : "Look out! " + NAMES[att.id] + " is unleashing " + SPECIAL[att.id] + "!";
    u.classList.remove("on", "out"); void u.offsetWidth; u.classList.add("on");
  }
  function ultRibbon(att, on) {
    const r = $("fUltRib"); if (on) { r.style.setProperty("--accent", ACCENT[att.id]); r.querySelector("b").textContent = SPECIAL[att.id]; }
    r.classList.toggle("on", on);
  }
  /* ---------- blocking: your typing is your guard ----------
     While you're typing steadily and cleanly (a correct key in the last moment, no typo in this word)
     you're guarded and incoming hits are blocked. Every block costs guard; clean keys refill it, typos drain it. */
  const TOUGH = ["hit", "airhit", "down"];
  function typingGuard() {
    return G.state === "playing" && !G.cine && G.gt - G.lastKey < .45 && !G.wordErr && G.guard >= .35 && !ply.air && !TOUGH.includes(ply.state);
  }
  function guardSync(force) {
    const on = typingGuard();
    if (on === G.guardOn && !force) return;
    G.guardOn = on; ply.el.classList.toggle("guard", on);
    if (G.mode !== "cpu") Net.send({ t: "blk", on });
  }
  function guardOff() { G.guardOn = false; G.remoteBlock = false; ply.el.classList.remove("guard"); opp.el.classList.remove("guard"); }

  /* ---------- typing ---------- */
  function typeChar(ch) {
    if (G.state !== "playing" || G.paused || G.cine) return;
    if (!G.wordStarted) { G.wordStarted = true; G.wordStart = G.pos; G.wordErr = false; G.r.attempted++; }
    const exp = G.text[G.pos];
    if (ch === exp) {
      G.pos++; G.r.correct++; G.lastKey = G.gt; G.guard = Math.min(1, G.guard + .02);
      if (G.pos % 3 === 0) Snd.sfx("key", .25, rand(.9, 1.15));
      const next = G.text[G.pos];
      if (exp !== " " && (next === " " || next === undefined)) completeWord(G.text.slice(G.wordStart, G.pos));
      if (next === " " || exp === " ") { if (exp === " ") { G.wordStarted = false; } }
      refill(); renderTape();
    } else {
      G.r.incorrect++; G.wordErr = true; G.guard = Math.max(0, G.guard - .2); Snd.sfx("error", .45); markBad();
      if (G.combo > 0) { G.combo = 0; setCombo(true); }
      if (G.mode === "cpu") {
        G.errHeat += 1;
        if (G.errHeat >= 2.4 && opp.state === "idle") { G.errHeat = 0; pop("SLOPPY!", ply.x, true); el.label.classList.remove("warn"); void el.label.offsetWidth; el.label.classList.add("warn"); aiStart(true); }
      }
    }
    updStats(); guardSync();
  }
  function completeWord(word) {
    G.wordStarted = false;
    const clean = !G.wordErr; G.r.words++;
    if (clean) {
      G.combo++; G.r.best = Math.max(G.r.best, G.combo); setCombo(true);
      ply.meter = Math.min(1, ply.meter + (G.combo >= 3 ? .034 : .02)); setMeter(ply); // ultimate must be earned with clean streaks
      if (G.combo >= 5 && G.combo % 5 === 0) { pop(G.combo + " HIT COMBO!", ply.x); Snd.sfx("combo", .6); if (G.combo % 10 === 0) { bubble(ply, LINES[ply.id].combo, 2.2); Snd.voice(ply.id, "combo", 1.2); } }
    }
    if (clean && ply.meter >= 1 && !G.cine) { special(ply); return; }
    const mv = chooseMove(word, clean), mult = (1 + Math.min(G.combo, 15) * .03) * (clean ? 1 : .6);
    if (G.chase && G.chase.att === ply && ply.pendingHit) return; // the air spike is already on its way
    if (G.mode === "guest") { startAttack(ply, mv, { auth: false }); Net.send({ t: "atk", mv, mult }); }
    else { startAttack(ply, mv, { auth: true, mult }); if (G.mode === "host") Net.send({ t: "anim", mv }); }
  }
  function onKey(e) {
    if (!G.on) return;
    // offline you can skip a cutscene; online both players always watch it through so neither gets ahead of the other
    if (G.vid) { e.preventDefault(); if (G.mode === "cpu" && ["Enter", " ", "Escape"].includes(e.key)) G.vid.finish(); return; }
    if (e.key === "Escape") { e.preventDefault(); if (G.paused) resume(); else if (["intro", "intro0", "playing", "ending"].includes(G.state)) pause(); return; }
    if (G.paused) return;
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); typeChar(e.key);
  }
  document.addEventListener("keydown", onKey, true);
  addEventListener("blur", () => { if (G.on && G.mode === "cpu" && !G.paused && ["intro", "playing"].includes(G.state)) pause(); });

  /* ---------- rounds ---------- */
  const f0slam = () => [opp, ply].forEach(f => { f.slammed = false; });
  function resetFighters(walkIn) {
    for (const f of [opp, ply]) {
      f.hp = 100; f.y = 0; f.vy = 0; f.kx = 0; f.air = false; f.dashTo = null; f.pendingHit = null; f.windup = 0; f.bubbleT = 0;
      f.el.classList.remove("tele", "hurt", "guard", "aura", "front", "ko", "crouch"); f.bubble.classList.remove("on"); setHp(f); setMeter(f); toIdle(f); spinStop(f);
      f.x = walkIn ? (f === opp ? G.W * .06 : G.W * .94) : G.W / 2 - dir(f) * homeGap() / 2;
    }
    G.camX = G.W / 2; G.camY = 0; G.chase = null; G.chaseCool = 0; f0slam(); G.streak = { f: null, n: 0 }; G.lowTalk = [false, false]; G.lastTalk = G.gt - 3;
  }
  function phaseIntro(i, seed) {
    G.round = i; G.timeLeft = ROUND_TIME; G.r = newStats(); G.combo = 0; G.bag = null; G.guard = 1; G.lastKey = -9; G.guardOn = false; G.remoteBlock = false; G.errHeat = 0; G.cine = false; G.seq = null;
    G.seed = seed; G.rng = mulberry(seed + i * 977); G.text = ""; G.pos = 0; G.wordStarted = false;
    hideCard(); resetFighters(i === 0); setCombo(false); updStats(); el.speed.classList.remove("on"); el.vig.classList.remove("on"); el.cam.classList.remove("zoom", "zoom-s", "focus"); el.cam.style.transform = el.arena.style.transform = ""; el.root.classList.remove("ultcam"); $("fUlt").classList.remove("on", "out"); $("fUltRib").classList.remove("on"); [el.spL, el.spR].forEach(m => m.classList.remove("show", "burst"));
    el.round.textContent = ROUNDS[i].name; el.timer.textContent = ROUND_TIME; el.timer.classList.remove("hurry");
    el.tape.innerHTML = ""; el.ticker.classList.add("off");
    G.t = 0; G.tlI = 0;
    if (i === 0 && !G.roasted && VIDS.has("roast_" + opp.id) && VIDS.has("roast_" + ply.id)) {
      G.roasted = true; G.state = "intro0"; el.hud.classList.add("hide"); el.root.classList.add("cine"); G.tl = []; 
      playVideo("roast_" + opp.id, { subs: true, line: "“" + ROAST_TXT[opp.id] + "”", accent: ACCENT[opp.id], audio: true, hold: true,
        onEnd: () => wipe(() => { if (G.state !== "intro0") return; playVideo("roast_" + ply.id, { subs: true, line: "“" + ROAST_TXT[ply.id] + "”", accent: ACCENT[ply.id], audio: true, hold: true,
          onEnd: () => wipe(() => { if (G.state !== "intro0") return; hideVid(); phaseIntro(0, seed); }, "#ffcf2e", "FIGHT!") }); }, ACCENT[ply.id], "VS") });
      return;
    }
    if (i === 0) {
      G.state = "intro0"; el.hud.classList.add("hide"); el.root.classList.add("cine");
      // Tekken-style walk-in with name cards and voice intros
      opp.dashTo = G.W / 2 - homeGap() / 2; ply.dashTo = G.W / 2 + homeGap() / 2;
      G.tl = [
        [0, () => { el.ncL.classList.add("on"); Snd.sfx("whoosh_big", .6); }],
        [1.9, () => { el.ncR.classList.add("on"); Snd.sfx("whoosh_big", .6); }],
        [3.9, () => { el.ncL.classList.remove("on"); el.ncR.classList.remove("on"); el.hud.classList.remove("hide"); opp.dashTo = ply.dashTo = null; }],
        [4.3, () => { banner(ROUNDS[i].name, ROUNDS[i].sub); Snd.ann(ROUNDS[i].ann); Snd.sfx("bell", .6); }],
        [5.6, () => { banner("FIGHT!"); Snd.ann("fight"); Snd.sfx("go", .8); flash(); }],
        [6.2, beginPlay]
      ];
    } else {
      G.state = "intro";
      G.tl = [[0, () => { banner(ROUNDS[i].name, ROUNDS[i].sub); Snd.ann(ROUNDS[i].ann); Snd.sfx("bell", .6); }], [1.4, () => { banner("FIGHT!"); Snd.ann("fight"); Snd.sfx("go", .8); flash(); }], [2.0, beginPlay]];
    }
  }
  // online guest whose intro ran slower than the host's (slow video load): skip to the fight so both start together
  function guestCatchUp() {
    if (G.vid || G.state === "intro0" && G.roasted && !G.tl.length) { dropVid(); G.state = "intro0"; }
    el.hud.classList.remove("hide"); el.ncL.classList.remove("on"); el.ncR.classList.remove("on");
    for (const f of [opp, ply]) { f.dashTo = null; f.x = G.W / 2 - dir(f) * homeGap() / 2; }
    G.tl = []; beginPlay();
  }
  function beginPlay() {
    hideBanner(); G.state = "playing"; G.ai = rand(...P[opp.id].ai) * aiScale() * .7; el.root.classList.remove("cine");
    el.ticker.classList.remove("off"); refill(); renderTape(); updStats();
    if (G.mode === "host") Net.send({ t: "go" });
  }
  function endRound(reason, forced) {
    if (G.state !== "playing") return;
    if (G.mode === "guest" && !forced) return; // host decides
    G.state = "ending"; G.t = 0; el.ticker.classList.add("off"); guardOff(); el.root.classList.add("cine"); opp.el.classList.remove("tele");
    if (opp.state === "windup") toIdle(opp);
    const winner = forced ? forced.winner : (ply.hp > opp.hp ? "ply" : opp.hp > ply.hp ? "opp" : "draw");
    const rec = { ...G.r, winner, plyHp: Math.round(ply.hp), oppHp: Math.round(opp.hp), reason };
    G.rounds.push(rec); setPips();
    if (G.mode === "host") Net.send({ t: "end", reason, winner: winner === "ply" ? "H" : winner === "opp" ? "G" : "D", hpH: ply.hp, hpG: opp.hp });
    const W = winner === "ply" ? ply : winner === "opp" ? opp : null;
    if (reason === "ko") {
      const L = W ? other(W) : null; if (L && L.state !== "down") knockdown(L, W);
      G.tl = [[.7, koSlam]].concat(roundEnd(W, 2.6));
    } else {
      Snd.sfx("bell", .8);
      G.tl = W
        ? [[0, () => { banner("TIME!", "", true); Snd.ann("time"); }], [1.1, () => { hideBanner(); special(W, { finisher: true, remote: G.mode === "guest" }); }], [4.4, koSlam]].concat(roundEnd(W, 5.8))
        : [[0, () => { banner("TIME!", "DRAW", true); Snd.ann("time"); }]].concat(roundEnd(null, 2.4));
    }
    G.tlI = 0;
  }
  // K.O.! graphic slams onto the screen: shake, flash, boom, the big announcer call
  function koSlam() {
    hideBanner(); const k = $("fKO");
    k.classList.remove("on"); void k.offsetWidth; k.classList.add("on");
    Snd.ann("ko", 2); Snd.sfx("ko", 1); setTimeout(() => { Snd.sfx("heavy", .9); shake(true); flash(); }, 170);
    clearTimeout(k._t); k._t = setTimeout(() => k.classList.remove("on"), 1900);
  }
  function winPose(W, quiet) { hideBanner(); W.state = "win"; play(W, "win", { fps: 3, loop: true }); if (!quiet) say(W, "win"); W.dashTo = null; }
  // who wins the match: most rounds, then most damage dealt
  function matchOutcome() {
    const R = G.rounds, pw = score("ply"), ow = score("opp"), dealt = R.reduce((s, r) => s + r.dealt, 0), taken = R.reduce((s, r) => s + r.taken, 0);
    return pw > ow ? "ply" : ow > pw ? "opp" : dealt > taken ? "ply" : taken > dealt ? "opp" : "draw";
  }
  function confetti() {
    const box = document.createElement("div"); box.className = "confetti";
    const cols = ["#ffcf2e", "#e0241b", "#2e9e4f", "#3a7bd5", "#ffffff", "#ff7a00"];
    for (let i = 0; i < 70; i++) {
      const c = document.createElement("i");
      c.style.left = rand(0, 100).toFixed(1) + "%"; c.style.background = cols[i % cols.length];
      c.style.animationDelay = rand(0, .9).toFixed(2) + "s"; c.style.animationDuration = rand(2.2, 3.6).toFixed(2) + "s";
      c.style.setProperty("--dx", rand(-80, 80).toFixed(0) + "px"); c.style.setProperty("--r", rand(360, 1080).toFixed(0) + "deg");
      box.appendChild(c);
    }
    el.root.appendChild(box); setTimeout(() => box.remove(), 5200);
  }
  // end-of-round beats; on the last round the celebration belongs to whoever won the MATCH
  function roundEnd(W, t) {
    if (G.round < 2) return W ? [[t, () => winPose(W)], [t + 1.8, afterRound]] : [[t, afterRound]];
    const m = matchOutcome(), M = m === "ply" ? ply : m === "opp" ? opp : null;
    if (!M) return W ? [[t, () => winPose(W)], [t + 1.8, afterRound]] : [[t, afterRound]];
    const fin = "fin_" + M.id + "_" + other(M).id;
    if (VIDS.has(fin)) return [[t, () => { if (W === M) winPose(M, true); }], [t + 1.1, () => finisherScene(M, fin)]];
    const crown = () => { hideBanner(); banner("WINNER!", NAMES[M.id] + " TAKES THE MATCH " + score(m) + "–" + score(m === "ply" ? "opp" : "ply")); confetti(); flash(); Snd.sfx("combo", .8); };
    if (W === M) return [[t, () => winPose(M)], [t + .4, crown], [t + 4.2, afterRound]];
    // the match winner lost this last round: they stay down on the ground, nobody celebrates, straight into the winner screen
    return [[t + 1.2, afterRound]];
  }
  // the match winner finishes the loser off in a full-screen cutscene, then fade into the winner screen
  function finisherScene(M, name) {
    fadeTo(() => {
      hideBanner(); $("fKO").classList.remove("on");
      playVideo(name, { audio: true, hold: true, accent: ACCENT[M.id], onEnd: () => fadeTo(() => { hideVid(); finalCard(); }) });
    });
  }
  function afterRound() {
    hideBanner();
    if (G.round < 2) roundCard(); else fadeTo(finalCard);
  }
  // fade to black, swap in the next screen, fade back out
  function fadeTo(fn) {
    const d = document.createElement("div"); d.className = "f-fade"; el.root.appendChild(d);
    void d.offsetWidth; d.classList.add("on");
    setTimeout(() => { fn(); d.classList.remove("on"); setTimeout(() => d.remove(), 800); }, 850);
  }
  function hideCard() { el.dim.classList.remove("on"); el.card.classList.remove("on", "final"); }
  function showCard(h, cls) { el.card.innerHTML = h; el.card.classList.toggle("final", cls === "final"); el.dim.classList.add("on"); el.card.classList.add("on"); }
  function roundCard() {
    const r = G.rounds[G.rounds.length - 1], i = G.round, me = r.winner === "ply", them = r.winner === "opp";
    showCard('<div class="c-kicker">' + ROUNDS[i].name + ' COMPLETE</div>' +
      '<div class="c-head ' + (me ? "win" : them ? "lose" : "draw") + '">' + (me ? "YOU WIN IT!" : them ? NAMES[opp.id] + " WINS IT" : "DRAW!") + "</div>" +
      '<div class="c-score"><img src="' + THUMB(ply.id) + '" class="' + (them ? "lost" : "") + '"><span>' + score("ply") + " – " + score("opp") + '</span><img src="' + THUMB(opp.id) + '" class="' + (me ? "lost" : "") + '"></div>' +
      '<div class="c-line"><span><small>WPM</small>' + wpm(r.correct, r.active) + '</span><span><small>ACC</small>' + acc(r.correct, r.incorrect) + '%</span><span><small>COMBO</small>' + r.best + "</span></div>" +
      '<div class="c-next"><div class="nx"><small>NEXT UP · ' + ROUNDS[i + 1].name + "</small><b>" + ROUNDS[i + 1].diff + "</b></div></div>");
    G.state = "card"; G.t = 5; G.lastCd = 6;
    if (G.mode === "guest") Net.send({ t: "stats", r });
  }
  const score = who => G.rounds.filter(r => r.winner === who).length;
  function finalCard() {
    const R = G.rounds, sum = k => R.reduce((s, r) => s + r[k], 0);
    const pw = score("ply"), ow = score("opp"), dealt = Math.round(sum("dealt")), taken = Math.round(sum("taken"));
    const out = matchOutcome();
    const head = out === "ply" ? ["VICTORY!", "win", pick1(["You typed them into the snow!", "Fingers of fury, dude!", "Absolutely brutal typing."])]
      : out === "opp" ? ["DEFEATED!", "lose", pick1(["Your fingers need a snow day.", "Maybe practice at recess?", "Get up. Type again."])] : ["DRAW!", "draw", "Nobody wins. Everybody's cold."];
    // full-screen winner screen: the match winner's art, their name, and a clear YOU WIN / YOU LOSE
    const MW = out === "ply" ? ply : out === "opp" ? opp : null;
    el.card.style.setProperty("--accent", MW ? ACCENT[MW.id] : "#ffffff");
    showCard('<div class="fw-hero">' + (MW ? '<img src="' + FULL(MW.id) + '" alt="' + NAMES[MW.id] + '"><span class="fw-crown">★ WINNER ★</span>' : '<div class="fw-draw">DRAW</div>') + "</div>" +
      '<div class="fw-info"><div class="c-kicker">MATCH COMPLETE · ' + pw + " – " + ow + "</div>" +
      (MW ? '<div class="fw-name">' + NAMES[MW.id] + '</div><div class="fw-wins">WINS THE MATCH!</div>' : '<div class="fw-name">NO WINNER</div>') +
      '<div class="fw-you ' + head[1] + '">' + (out === "ply" ? "YOU WIN!" : out === "opp" ? "YOU LOSE!" : "IT'S A DRAW") + "</div>" +
      '<div class="fw-tag">' + head[2] + "</div>" +
      '<div class="c-score"><img src="' + THUMB(ply.id) + '" class="' + (out === "opp" ? "lost" : "") + '"><span>' + pw + " – " + ow + '</span><img src="' + THUMB(opp.id) + '" class="' + (out === "ply" ? "lost" : "") + '"></div>' +
      '<div class="c-line"><span><small>WPM</small>' + wpm(sum("correct"), sum("active")) + '</span><span><small>ACC</small>' + acc(sum("correct"), sum("incorrect")) + '%</span><span><small>COMBO</small>' + Math.max(...R.map(r => r.best)) +
      '</span><span><small>WORDS</small>' + sum("words") + "</span>" + (G.oppWpm != null ? '<span><small>THEIR WPM</small>' + G.oppWpm + "</span>" : "") + "</div>" +
      '<div class="c-btns">' + (G.mode === "cpu" ? '<button class="cbtn red" id="cRematch">REMATCH</button><button class="cbtn" id="cSelect">FIGHTERS</button>' : "") + '<button class="cbtn dark" id="cMenu">MAIN MENU</button></div></div>', "final");
    G.state = "final"; if (out === "ply") confetti();
    Snd.ann(out === "ply" ? "youwin" : out === "opp" ? "youlose" : "draw"); Snd.sfx(out === "ply" ? "fanfare" : out === "opp" ? "sadtrombone" : "bell", .8);
    if ($("cRematch")) $("cRematch").onclick = () => startMatch(ply.id, opp.id, { mode: "cpu" });
    if ($("cSelect")) $("cSelect").onclick = () => { stop(); window.FBNav.toSelect(); };
    $("cMenu").onclick = () => { stop(); Net.close(); window.FBNav.toMenu(); };
    ($("cRematch") || $("cMenu")).focus();
  }

  /* ---------- loop ---------- */
  let last = 0;
  function loop(t) {
    requestAnimationFrame(loop);
    const raw = Math.min(.05, last ? (t - last) / 1000 : 0); last = t;
    tick(raw);
  }
  function tick(raw) {
    if (!G.on || G.paused) return;
    if (G.vid) { const v = $("fVid"); if (!v.paused && v.currentTime > G.vid.lastT) { G.vid.lastT = v.currentTime; G.vid.stall = 0; } else if ((G.vid.stall += raw) > 4) G.vid.finish(); return; }
    if (G.hitstop > 0) { G.hitstop -= raw; return; }
    if (G.slowT > 0) { G.slowT -= raw; if (G.slowT <= 0) G.timeScale = 1; }
    const dt = raw * G.timeScale;
    for (const f of [opp, ply]) { stepAnim(f, dt); if (f.bubbleT > 0) { f.bubbleT -= raw; if (f.bubbleT <= 0) f.bubble.classList.remove("on"); } }
    motion(dt);
    if (G.wordsFxT > 0) G.wordsFxT -= raw;
    if (G.seq) { G.seq.t += raw; const s = G.seq; while (s.i < s.steps.length && s.t >= s.steps[s.i][0]) s.steps[s.i++][1](); if (s.i >= s.steps.length && G.seq === s) G.seq = null; }
    if (G.tl && G.tlI < G.tl.length && ["intro0", "intro", "ending"].includes(G.state)) { G.t += dt; while (G.tl && G.tlI < G.tl.length && G.t >= G.tl[G.tlI][0]) G.tl[G.tlI++][1](); }
    if (G.state === "playing") {
      if (!G.cine) { G.timeLeft -= raw; G.r.active += raw; } G.gt += raw;
      G.guard = Math.min(1, G.guard + raw * .03); guardSync();
      el.guard.style.width = (G.guard * 100).toFixed(0) + "%"; el.guard.parentNode.classList.toggle("on", G.guardOn);
      G.errHeat = Math.max(0, G.errHeat - raw * .55);
      if (G.mode === "cpu" && !G.cine) {
        opp.meter = Math.min(1, opp.meter + raw * .009 * aiDiff().meter); setMeter(opp);
        if (opp.state === "idle" && !opp.air) { G.ai -= raw; if (G.ai <= 0) aiStart(); }
        else if (opp.state === "windup") { opp.windup -= raw; if (opp.windup <= 0) aiRelease(); }
      }
      const s = Math.max(0, Math.ceil(G.timeLeft));
      if (+el.timer.textContent !== s) { el.timer.textContent = s; el.timer.classList.toggle("hurry", s <= 5); if (s <= 5 && s > 0) Snd.sfx("beep", .35); updStats(); if (G.mode === "host") Net.send({ t: "tick", s }); }
      if (G.timeLeft <= 0 && isAuth() && !G.cine) { el.timer.textContent = 0; endRound("time"); }
    } else if (G.state === "card") {
      G.t -= raw; const n = Math.max(1, Math.ceil(G.t));
      if (n !== G.lastCd && G.t <= 3) G.lastCd = n;
      if (G.t <= 0 && isAuth()) { G.state = "between"; nextRound(); }
    }
  }
  function nextRound() { const s = G.seed; if (G.mode === "host") Net.send({ t: "intro", i: G.round + 1 }); phaseIntro(G.round + 1, s); }
  requestAnimationFrame(loop);

  /* ---------- pause ---------- */
  function pause() {
    if (G.mode !== "cpu") { showCard('<div class="c-kicker">ONLINE MATCH</div><div class="c-head draw">QUIT?</div><div class="c-btns"><button class="cbtn red" id="cResume">KEEP FIGHTING</button><button class="cbtn dark" id="cQuit">QUIT MATCH</button></div>'); G.paused = false; G.pauseCard = true; }
    else { G.paused = true; showCard('<div class="c-kicker">TIME OUT</div><div class="c-head draw">PAUSED</div><div class="c-btns"><button class="cbtn red" id="cResume">RESUME</button><button class="cbtn dark" id="cQuit">QUIT TO MENU</button></div>'); }
    $("cResume").onclick = resume; $("cQuit").onclick = () => { stop(); Net.close(); window.FBNav.toMenu(); }; $("cResume").focus();
  }
  function resume() { G.paused = false; G.pauseCard = false; hideCard(); last = 0; }

  /* ---------- match control ---------- */
  async function startMatch(pid, oid, o = {}) {
    Snd.hush(); Snd.hold(false);
    G.on = true; G.paused = false; G.state = "loading"; G.rounds = []; G.roasted = false; G.vid = null; G.mode = o.mode || "cpu"; G.oppWpm = null; G.seed = o.seed || Math.floor(Math.random() * 1e9);
    el.root.classList.add("on"); el.root.setAttribute("aria-hidden", "false"); hideCard(); hideBanner();
    ply.id = pid; opp.id = oid;
    $("nmPly").textContent = (G.mode === "cpu" ? "YOU · " : "YOU · ") + NAMES[pid]; $("nmOpp").textContent = (G.mode === "cpu" ? "" : "RIVAL · ") + NAMES[oid];
    $("nmPlyImg").src = THUMB(pid); $("nmOppImg").src = THUMB(oid);
    el.ncL.innerHTML = "<b>" + FULLNAMES[oid] + "</b><small>" + STYLE[oid] + "</small>"; el.ncL.style.setProperty("--accent", ACCENT[oid]);
    el.ncR.innerHTML = "<b>" + FULLNAMES[pid] + "</b><small>" + STYLE[pid] + "</small>"; el.ncR.style.setProperty("--accent", ACCENT[pid]);
    setPips(); Snd.playMusic("music_fight");
    // cinematic loading screen
    $("ldL").src = FULL(oid); $("ldR").src = FULL(pid); $("ldNameL").textContent = NAMES[oid]; $("ldNameR").textContent = NAMES[pid];
    $("ldTip").innerHTML = "<b>TIP</b>" + pick1(TIPS); el.loadBar.style.width = "0%"; el.ldStatus.textContent = "LOADING FIGHTERS";
    el.loading.classList.remove("go"); el.loading.classList.add("on"); void el.loading.offsetWidth; el.loading.classList.add("go");
    Snd.sfx("whoosh_big", .7); setTimeout(() => Snd.sfx("heavy", .7), 520); setTimeout(() => Snd.ann("ready"), 700);
    const t0 = performance.now();
    await preload(pid, oid, p => el.loadBar.style.width = Math.round(p * 100) + "%");
    await new Promise(r => setTimeout(r, Math.max(0, 2200 - (performance.now() - t0))));
    if (!G.on) return;
    loadVideo("special_" + pid); loadVideo("special_" + oid); // ultimates finish downloading in the background
    loadVideo("fin_" + pid + "_" + oid); loadVideo("fin_" + oid + "_" + pid); // either fighter's end-of-match finisher
    layout();
    if (G.mode === "cpu") { el.loading.classList.remove("on"); phaseIntro(0, G.seed); return; }
    // online: wait for both sides to finish loading
    el.ldStatus.innerHTML = 'WAITING FOR RIVAL<span class="dots"></span>';
    Net.send({ t: "loaded" }); G.state = "waitload";
    if (G.mode === "host") Net.tryBegin();
  }
  function beginOnline() { if (!G.on) return; el.loading.classList.remove("on"); phaseIntro(0, G.seed); }
  function stop() {
    G.on = false; G.state = "off"; G.paused = false; G.seq = null; G.cine = false; Snd.hush(); Snd.hold(false);
    hideCard(); hideBanner(); el.loading.classList.remove("on");
    el.root.classList.remove("on"); el.root.setAttribute("aria-hidden", "true");
    for (const f of [opp, ply]) { f.bubble.classList.remove("on"); f.el.classList.remove("tele", "hurt", "guard", "aura"); }
    Snd.playMusic("music_menu");
  }

  /* ================= ONLINE MULTIPLAYER (PeerJS, share code) ================= */
  const Net = {
    peer: null, conn: null, role: null, code: "", myPick: 0, theirPick: 0, myReady: false, theirReady: false, loadedMe: false, loadedThem: false,
    send(m) { try { if (this.conn && this.conn.open) this.conn.send(m); } catch (e) {} },
    close() { try { this.conn && this.conn.close(); } catch (e) {} try { this.peer && this.peer.destroy(); } catch (e) {} this.conn = this.peer = null; this.role = null; window.MP.active = false; },
    tryBegin() { if (this.role === "host" && G.state === "waitload" && this.loadedThem) { this.send({ t: "begin" }); beginOnline(); } }
  };
  const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const newCode = () => Array.from({ length: 5 }, () => ALPH[Math.floor(Math.random() * ALPH.length)]).join("");
  function loadPeer() {
    if (window.Peer) return Promise.resolve();
    return new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js"; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  function lobbyStatus(t, err) { const s = $("lobStatus"); if (s) { s.innerHTML = t; s.classList.toggle("err", !!err); } }
  function onConn(c) {
    Net.conn = c;
    c.on("data", onMsg);
    c.on("close", () => { if (G.on && G.round === 2 && (G.state === "ending" || G.state === "final")) { Net.conn = null; return; } if (G.on) { showCard('<div class="c-kicker">CONNECTION LOST</div><div class="c-head lose">RIVAL LEFT!</div><div class="c-btns"><button class="cbtn dark" id="cMenu2">MAIN MENU</button></div>'); $("cMenu2").onclick = () => { stop(); window.FBNav.toMenu(); }; G.state = "final"; } else { lobbyStatus("RIVAL DISCONNECTED", true); } Net.conn = null; });
    const ready = () => { Snd.ann("challenger"); Snd.sfx("go", .7); lobbyStatus("CONNECTED! PICK YOUR FIGHTER"); setTimeout(() => { closeMulti(); window.MP.active = true; window.FBNav.toSelect(); }, 900); };
    if (c.open) ready(); else c.on("open", ready);
  }
  function onMsg(m) {
    switch (m.t) {
      case "pick": Net.theirPick = m.id; renderReady(); break;
      case "ready": Net.theirReady = true; renderReady(); maybeGo(); break;
      case "unready": Net.theirReady = false; renderReady(); break;
      case "go_match": startMatch(Net.myPick, Net.theirPick, { mode: "guest", seed: m.seed }); closeReady(); break;
      case "loaded": Net.loadedThem = true; Net.tryBegin(); break;
      case "begin": beginOnline(); break;
      case "go": if (G.mode === "guest" && G.state !== "playing") guestCatchUp(); break;
      case "intro": if (G.mode === "guest") phaseIntro(m.i, G.seed); break;
      case "tick": if (G.mode === "guest") { G.timeLeft = m.s; el.timer.textContent = m.s; el.timer.classList.toggle("hurry", m.s <= 5); } break;
      case "blk": G.remoteBlock = m.on; opp.el.classList.toggle("guard", m.on); break; // their typing rhythm is their guard
      case "atk": if (G.mode === "host" && G.state === "playing" && !G.cine) startAttack(opp, m.mv, { auth: true, mult: m.mult }); break; // guest attacked
      case "anim": if (G.mode === "guest" && !G.cine) startAttack(opp, m.mv, { auth: false }); break; // host attacked
      case "hit": if (G.mode === "guest") { if (G.vid && G.state !== "ending") G.vid.finish(); const att = m.a === "H" ? opp : ply; applyHit(att, m.mv, { dmg: m.dmg, blocked: m.blocked, final: m.final, cine: m.cine, last: m.last, big: m.big }); ply.hp = m.hpG; opp.hp = m.hpH; setHp(ply); setHp(opp); } break;
      case "special":
        if (G.mode === "host" && m.a === undefined) { if (G.state === "playing" && !G.cine) special(opp, { remote: true }); }
        else if (G.mode === "guest") { const att = m.a === "H" ? opp : ply; if (!(m.finisher)) special(att, { remote: true }); }
        break;
      case "end": if (G.mode === "guest") { ply.hp = m.hpG; opp.hp = m.hpH; setHp(ply); setHp(opp); endRound(m.reason, { winner: m.winner === "G" ? "ply" : m.winner === "H" ? "opp" : "draw" }); } break;
      case "stats": G.oppWpm = wpm(m.r.correct, m.r.active); break;
    }
  }
  function maybeGo() {
    if (Net.role === "host" && Net.myReady && Net.theirReady && Net.myPick && Net.theirPick) {
      const seed = Math.floor(Math.random() * 1e9); Net.send({ t: "go_match", seed }); closeReady(); startMatch(Net.myPick, Net.theirPick, { mode: "host", seed });
    }
  }
  function openLobby(joinCode) {
    const m = $("multi"); if (!m) return;
    if (typeof overlayOpen !== "undefined") { /* use the page's overlay helper */ }
    m.innerHTML = '<div class="lobby"><h1>ONLINE BRAWL</h1><div class="lobby-cols">' +
      '<div class="lob-card"><h3>CREATE PARTY</h3><p>Get a code and send it to a friend.</p><div id="lobCode"></div><button class="cbtn red" id="lobCreate">CREATE</button></div>' +
      '<div class="lob-card"><h3>JOIN PARTY</h3><p>Type your friend\'s 5-letter code.</p><input class="code-in" id="lobInput" maxlength="5" placeholder="CODE" autocomplete="off" /><button class="cbtn" id="lobJoin">JOIN</button></div>' +
      '</div><div class="lob-status" id="lobStatus">READY TO BRAWL</div><button class="cbtn dark" id="lobBack" style="justify-self:center">BACK</button></div>';
    m.classList.add("active"); m.setAttribute("aria-hidden", "false"); window.FBNav.overlay(true);
    $("lobBack").onclick = () => { Net.close(); closeMulti(); window.FBNav.toMenu(); };
    $("lobCreate").onclick = createParty;
    $("lobJoin").onclick = () => joinParty($("lobInput").value);
    $("lobInput").addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Enter") joinParty(e.target.value); });
    if (joinCode) { $("lobInput").value = joinCode.toUpperCase(); joinParty(joinCode); }
  }
  function closeMulti() { const m = $("multi"); m.classList.remove("active"); m.setAttribute("aria-hidden", "true"); }
  async function createParty() {
    Net.close(); lobbyStatus('CONNECTING<span class="dots"></span>');
    try { await loadPeer(); } catch (e) { lobbyStatus("COULDN'T LOAD ONLINE MODE", true); return; }
    Net.code = newCode(); Net.role = "host";
    Net.peer = new Peer("fbrawl-" + Net.code.toLowerCase());
    Net.peer.on("open", () => {
      const link = location.origin + location.pathname + "?join=" + Net.code;
      $("lobCode").innerHTML = '<div class="code-big">' + Net.code + '</div><button class="cbtn" id="lobCopy" style="font-size:1rem;margin-bottom:10px">COPY INVITE LINK</button>';
      $("lobCopy").onclick = () => { navigator.clipboard && navigator.clipboard.writeText(link); $("lobCopy").textContent = "COPIED!"; };
      $("lobCreate").style.display = "none";
      lobbyStatus('WAITING FOR CHALLENGER<span class="dots"></span>'); Snd.ann("waiting");
    });
    Net.peer.on("connection", c => { if (Net.conn) { c.close(); return; } onConn(c); });
    Net.peer.on("error", e => lobbyStatus(e.type === "unavailable-id" ? "CODE CLASH, TRY AGAIN" : "ONLINE ERROR: " + String(e.type || "").toUpperCase(), true));
  }
  async function joinParty(code) {
    code = String(code || "").trim().toUpperCase(); if (code.length !== 5) { lobbyStatus("ENTER A 5-LETTER CODE", true); return; }
    Net.close(); lobbyStatus('JOINING ' + code + '<span class="dots"></span>');
    try { await loadPeer(); } catch (e) { lobbyStatus("COULDN'T LOAD ONLINE MODE", true); return; }
    Net.role = "guest"; Net.code = code; Net.peer = new Peer();
    Net.peer.on("open", () => { const c = Net.peer.connect("fbrawl-" + code.toLowerCase(), { reliable: true }); onConn(c); setTimeout(() => { if (!Net.conn || !Net.conn.open) lobbyStatus("NO PARTY WITH THAT CODE", true); }, 8000); });
    Net.peer.on("error", e => lobbyStatus(e.type === "peer-unavailable" ? "NO PARTY WITH THAT CODE" : "ONLINE ERROR: " + String(e.type || "").toUpperCase(), true));
  }
  // ready screen (after both picked)
  function pickChar(id) {
    Net.myPick = id; Net.myReady = false; Net.send({ t: "pick", id }); Net.send({ t: "unready" });
    const r = $("readyScreen"); r.classList.add("active"); r.setAttribute("aria-hidden", "false");
    document.getElementById("selectScreen").classList.remove("active");
    renderReady(); Snd.ann("ready");
  }
  let shownPick = 0;
  function renderReady() {
    const r = $("readyScreen"); if (!r || !r.classList.contains("active")) return;
    const reveal = Net.theirPick && Net.theirPick !== shownPick; if (reveal) { shownPick = Net.theirPick; Snd.sfx("heavy", .9); Snd.ann("challenger"); }
    r.innerHTML = '<div class="ready-wrap"><div class="ready-side opp"><div class="who">' + (Net.theirPick ? NAMES[Net.theirPick] : "RIVAL") + '</div>' +
      (Net.theirPick ? '<img class="' + (reveal ? "slam" : "") + '" src="' + FULL(Net.theirPick) + '" alt="">' : '<div class="who" style="top:40%">CHOOSING<span class="dots"></span></div>') +
      '<div class="tag ' + (Net.theirReady ? "ok" : "") + '">' + (Net.theirReady ? "READY!" : "NOT READY") + '</div></div>' +
      '<div class="ready-side me"><div class="who">YOU · ' + NAMES[Net.myPick] + '</div><img src="' + FULL(Net.myPick) + '" alt=""><div class="tag ' + (Net.myReady ? "ok" : "") + '">' + (Net.myReady ? "READY!" : "NOT READY") + "</div></div></div>" +
      '<img class="ready-vs" src="./vs.webp" alt="VS"><button class="cbtn red ready-btn" id="rdyBtn">' + (Net.myReady ? "WAITING" : "READY!") + '</button><button class="cbtn dark ready-back" id="rdyBack">CHANGE FIGHTER</button>';
    $("rdyBtn").onclick = () => { if (Net.myReady) return; Net.myReady = true; Net.send({ t: "ready" }); Snd.sfx("go", .7); renderReady(); maybeGo(); };
    $("rdyBack").onclick = () => { Net.myReady = false; Net.send({ t: "unready" }); closeReady(); window.FBNav.toSelect(); };
  }
  function closeReady() { const r = $("readyScreen"); r.classList.remove("active"); r.setAttribute("aria-hidden", "true"); }
  window.MP = { active: false, openLobby, pickChar };

  /* ---------- single player: opponent roulette ---------- */
  window.FBRoulette = function (oppId, plyId, done) {
    const box = $("roulette"), strip = $("rlStrip"), nm = $("rlName");
    const ids = [1, 2, 3, 4, 5].filter(n => n !== plyId);
    strip.innerHTML = ids.map(n => '<div class="rl-card" data-id="' + n + '" style="--accent:' + ACCENT[n] + '"><img src="' + THUMB(n) + '" alt=""><span>' + NAMES[n] + "</span></div>").join("");
    nm.textContent = ""; box.classList.remove("done"); box.classList.add("on");
    const cards = [...strip.children]; let i = 0, delay = 70, steps = 0;
    const target = ids.indexOf(oppId), total = 14 + ((target - 14 % ids.length) + ids.length) % ids.length;
    const step = () => {
      cards.forEach((c, k) => c.classList.toggle("hi", k === i % ids.length));
      Snd.sfx("hover", .7, 1 + steps * .02);
      if (steps >= total) {
        box.classList.add("done"); nm.textContent = NAMES[oppId] + "!"; Snd.sfx("heavy", .9); Snd.sfx("go", .6);
        setTimeout(() => { box.classList.remove("on", "done"); done && done(); }, 1300);
        return;
      }
      steps++; i++; delay *= 1.13; setTimeout(step, delay);
    };
    step();
  };

  /* ================= INIT ================= */
  function init() {
    grabEls(); opp = mkF($("fOpp")); ply = mkF($("fPly"));
    for (let i = 0; i < 10; i++) { const im = document.createElement("img"); im.className = "fx"; im.alt = ""; el.fx.appendChild(im); fxPool.push(im); }
    const kbd = $("fKbd");
    el.panel.addEventListener("pointerdown", () => { if (G.on) kbd.focus(); });
    kbd.addEventListener("input", () => { const v = kbd.value; kbd.value = ""; for (const ch of v) typeChar(ch); });
    el.arena.addEventListener("transitionend", e => { if (e.target === el.arena && G.on) layout(); });
    hookMenus(); applySettings(); boot();
  }
  window.FB = { startMatch, preload: (a, b) => preload(a, b), active: () => G.on, _G: G, _t: { typeChar, catchUp: () => guestCatchUp(), f: () => ({ ply, opp }), atk: (who, mv) => startAttack(who === "p" ? ply : opp, mv, { auth: true }), sim(sec) { for (let i = 0; i < sec * 60; i++) tick(1 / 60); } } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
