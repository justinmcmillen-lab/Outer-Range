# Outer Range — A Wild West Simulator

The home town is Dusty Gulch, which was also the game's name until December 2026. On Terminus the two are separate games: Dusty Gulch keeps its own folder, service, port (8080) and saved world, and Outer Range has its own (port 8084).

By Justin McMillen

A 3D Wild West game that runs in your web browser: ride, shoot, drink, hunt, build and survive the night in a frontier town under Scotts Bluff and Chimney Rock, with Gering, the North Platte and Lake Minatare to the south. It is also a showcase of historical firearms, each modelled and loaded the way the real one was.

![Guns of Outer Range](gun-showcase.jpg)

## Play on your own

Open `index.html` in a desktop browser (Chrome, Edge, Firefox or Safari). Keep every `.js` file beside it: the country, the wildlife and the far towns each live in their own file. Anything you build is saved in that browser.

## Host it on Terminus (multiplayer)

`server.js` serves the game and puts everyone who connects into the same Territory: you see each other, hear each other's shots, talk, and build in one shared world that the server saves. It needs nothing but Node.js.

On Terminus (Debian):

```bash
sudo apt update && sudo apt install -y nodejs git
sudo install -d -o "$USER" /opt/outer-range
git clone https://github.com/justinmcmillen-lab/Outer-Range.git /opt/outer-range
cd /opt/outer-range && PORT=8084 node server.js
```

Then, from any computer or phone on your network or your Tailscale, open **http://terminus:8084** (or Terminus's Tailscale address, e.g. `http://100.x.y.z:8084`). Each player types a name on the title screen and rides in. Press Ctrl+C to stop it.

To keep it running all the time and start it after a reboot:

```bash
sudo cp /opt/outer-range/outer-range.service /etc/systemd/system/
sudo systemctl enable --now outer-range
journalctl -u outer-range -f          # watch who joins and what they say
```

To update to the newest version: `cd /opt/outer-range && git pull && sudo systemctl restart outer-range`. Everything players have built is kept in `/var/lib/outer-range/world.json` and survives updates.

`three.min.js` (the three.js 3D library, MIT licence) is included, so the game still loads if Terminus has no internet connection.

**Shared between players:** positions, horses, gunshots, chat, everything built, felled trees and cabins, the time of day (so the full moon comes for everyone at once), claims staked on Cripple Creek and the record book at the Claims Office, and the quiet that follows when somebody stops the heart of the Blackwood. The train, the steamboat, the horsecars, the ball game and the gold strike all run off the server's clock, so everyone sees the same ones.
**Each player's own:** zombies, animals, weather, money and guns. Shots don't hurt other players.

## The country

**Tab** unrolls a map of all of it (hold **Create** on a controller). Wheel or R1 / L1 to look closer, drag or the left stick to move about, click a spot to mark it: the mark shows on the compass until you get there. The buffalo herds, the train and other riders are drawn where they are at that moment.

The country is a little over three miles across, about twelve times the ground it used to cover. The stage line runs between Dusty Gulch, Gering, Cripple Creek, Omaha and the Pacific for a few dollars, and there is a railroad east.

- **The prairie.** Hills, wildflowers and grass that bends to gusts you can see coming. Four herds of buffalo, some of them ninety strong, graze their way round it; go slow and they let you in among them, fire a gun and they run. Elk, pronghorn, and a band of mustangs you can swing up on and gentle, if you stay on.
- **West.** The Oregon Trail climbs through Mitchell Pass and over the Rockies, past hot springs you can soak in, a geyser, a high lake and its falls, then drops into the **Big Trees**, old-growth forest with trunks as wide as a cabin. Keep going and you come out at the **Pacific**: surf, sea stacks, a pier to fish from, a wreck and a lighthouse with a keeper.
- **South: the gold rush.** The road from Gering goes up through the red rocks to **Cripple Creek, Colorado**, under Pikes Peak. Whistling Pete will give you a pan. Wash gravel in the creek, sell dust to the assayer at $20.67 an ounce, buy stakes and file a claim, put a rocker and then a sluice on it, and see off the men who come to jump it. Under the hill is the Long Shot mine, with quartz to pick, a cave-in to blast and tommyknockers to listen for. The richest gravel moves every twenty minutes; the Claims Office knows where.
- **East: Omaha.** Take the train ($2) through the buffalo to a city of brick blocks, gas lamps and horsecars, with a courthouse, an opera house, a grand hotel, a gun maker, a newspaper that has heard about you, the stockyards, a smelter and Union Station. Ride the *Prairie Belle* up the Missouri, take a turn at bat at the ball ground, set off fireworks over the park, and be outside the First National when the bell starts ringing.
- **North: the Blackwood.** Dead trees, lanterns nobody lit, things that move only when you are not looking, and something in the middle of it. The sign says turn back.
- The badlands and the sand hills are out there too.

Clouds are drawn as real volumes of cloud and drift with the wind, and it rains about a tenth as often as it used to.

There are 38 curiosities to find. The game keeps count.

## Graphics

**O** steps through low, medium, high, ultra and automatic. Automatic picks a level for the machine and then adjusts to keep the game smooth. Low is meant for TV boxes and old laptops: no shadows and softer clouds, but the same country and everything in it.

## Building

Press **N** (or tap the controller's touchpad) to start building. Pick a block with the mouse wheel or **1–9**: logs, planks, stone, adobe, brick, shingles, glass, a door and a lantern. Click to place, right-click to remove (R2 and L2 on the controller). Walls stop you and the zombies; you can stand and climb on blocks, and lanterns light the room at night.

## The guns

| Gun | Year | How it loads in the game |
|---|---|---|
| Colt 1851 Navy | 1851 | Powder, ball and rammer for each chamber, then a cap on each nipple |
| Colt 1860 Army | 1860 | Same cap-and-ball routine, with the "creeping" rammer |
| Remington 1858 New Army | 1858 | Swap in a pre-loaded spare cylinder |
| Colt Walker | 1847 | Cap-and-ball, with a 60-grain charge |
| Colt Single Action Army | 1873 | Open the gate, eject each empty with the rod, load one at a time |
| S&W Schofield | 1875 | Top-break: barrel tips down, the star extractor throws out all six |
| Double-barrel coach gun | c. 1870 | Break open, eject both shells, load two |
| Winchester 1873 | 1873 | Rounds into the side gate, then work the lever |
| Sharps 1863 carbine | 1863 | Lever drops the breech block, linen cartridge in |
| Bowie knife | c. 1830 | — |

Press **J** (or **R** with a full gun) to inspect the gun in your hand: it turns to show both sides, with its history.

## Controls

**Keyboard and mouse:** WASD move · mouse look · click fire · right-click aim and holster · hold click to fan · Caps Lock Dead Eye · hold Q weapon wheel · R reload · J inspect · E interact · Shift run · Space jump · G gun tricks · H holster · X left-hand weapon · T first/third person · B camp · N build · Tab map · O graphics · Enter talk (multiplayer) · 1–9, 0 switch weapons.

**PS5 controller:** left stick move · right stick look · R2 fire (hold from the hip to fan) · L2 aim and holster · R3 Dead Eye · R1 spin the gun, or mark in Dead Eye · L1 holster, hold for the weapon wheel · □ reload · △ interact · ✕ jump · D-pad weapons and holster · tap the touchpad to build · tap Create to camp, hold it for the map.

In the chase view you move relative to the camera: he turns to face the way he is walking, so S brings him toward you, and the camera swings right round him. When you fire he squares up to the crosshair and raises the gun, then lowers it again. Horses steer the same way.

He walks at an ordinary human pace (1.5 m/s). Hold **Shift** (○ or L3 on a controller) and he breaks into a jog, then a full run about a second later. With the gun up he walks briskly. The walk uses the joint angles people really walk with (`GAIT` and `V.stride` in `rider.js`), trued up so a boot that is down stays put.

Horses walk, trot, then gallop as they speed up, changing over about a second, and take longer strides before they take quicker ones. Each hoof is planted and the leg above it folds at the joints a horse has: knee and fetlock in front, stifle, hock and fetlock behind. The shape is `horseShape` and the movement is `HR`, both in `kit.js`; `animHorse` in `index.html` drives them.

## Gunplay

- **Aim:** right-click or **L2** draws and aims one gun. Press again to holster it, or hold the button and it comes down when you let go. On a controller it locks on to the enemy or animal nearest the crosshair.
- **Hip shooting:** fire without aiming. The draw is faster and the shot is looser. Anything hostile within about five paces is shot at whichever way it is. In a duel he turns, draws and fires in one press.
- **Fanning:** from the hip, keep tapping the trigger or hold it down (or **V**). It climbs and scatters. Single six-guns only.
- **Dead Eye:** **R3**, Caps Lock or the middle mouse button. Time slows. **R1** or **E** marks what is under the crosshair, one mark a round, and the trigger shoots them all. The gold bar under your health is what is left; kills fill it.
- **Weapon wheel:** hold **L1** or **Q**, lean toward a gun with the right stick or mouse, and let go.
- **Spinning:** **R1** spins the right gun, **L1** the left when you carry two, **G** both.
  - Tap: one turn backwards. Keep tapping to keep it going.
  - Two quick taps: it turns round and spins the other way.
  - Three quick taps: it tips over onto the diagonal (three more to bring it upright).
  - Two quick taps, then hold **R2** (or the trigger you use): he tosses it.
  - Hold **R1** (or **G**): he finishes the turn and spins it into the holster.
  - Firing cuts a spin short. Tap **L1** twice to holster with a spin when you carry one gun.
- **Holsters:** he puts the gun away and draws it by hand: over the holster, down into the leather, and let go. Long guns are slung across his back and the knife rides in a sheath behind his belt. Changing guns puts one away before the next comes out. A second holster for the left hip costs $9 at the General Store, and you need it to carry two guns (**X** or D-pad up).
- **Cap and ball:** you see him load by hand. He takes the brass flask off his belt and pours powder into each empty chamber, sets a ball in each and presses it home with the loading lever, then thumbs on the caps. If you have rolled paper cartridges in camp he uses those first and leaves the flask where it is. With two guns he loads the right, then holsters it and loads the left.
- **Loading:** firing halfway through a load uses whatever is already in the cylinder (cap-and-ball guns and the Peacemaker).
- The crosshair opens and closes with the true spread, turns red on an enemy and flashes when you hit.

The gun turns on his trigger finger by the guard, quicker as the barrel falls and slower as it climbs, and the grip slaps back into his palm. **H** or **D-pad down** during a spin, or just after it, also spins it into the holster. The hand spin is `LIVE` and `spinHands` in `index.html`; the tosses and the holster spin are in `TRICKS`.

## Features

- Day and night, weather, lightning, aurora, sun dogs and a moon with real phases
- Gering, the North Platte, Lake Minatare, a rowboat and fishing
- Zombies at night; get bitten and you become one
- Horses that gallop and jump, a stagecoach and riders on the range
- Buffalo herds, a gold rush, a railroad, a steamboat, a big city, an old-growth forest, an ocean and a very bad wood
- The O.K. Corral gunfight, Wild Bill Hickok, Annie Oakley, Billy the Kid, Bass Reeves and more
- Camping, cooking and cartridge-rolling by the fire
- Meteorites: falling stars that land near you at night, and old ones out in the hills; sell them to the assayer in Gering
- UFOs that hum over the prairie at night and take cattle (and sometimes you); shoot one and it may drop something
- Ghosts, treasure lights, a stranger at the crossroads, a ghost steamboat on the North Platte, a weeping woman at the lake, lights in the hills, and a black coach on the Gering road at midnight
- Lizards, owls, coyotes, rattlesnakes, game to hunt, and a werewolf under the full moon

## Rodeo grounds and the Wildcat Hills

East of the ranch is a rodeo arena with three mini games: the bison rodeo (stay on 8 seconds, lean against the bucks with A/D or the left stick), the barrel race (on horseback, cloverleaf round three barrels) and the tin-can shootout. Your best times are kept in the browser; on a server the scoreboard keeps the top ten per game in world.json and announces new records to everyone.

Wild bison can be ridden too: walk up to one and press E, slowly, or the whole herd leaves. The Wildcat Hills pine forest is south-west of Gering.

## Logs and cabins

Walk up to any tree outside a town and press **E** to swing the axe: six swings fell a big pine, fewer a small tree. The giants of the Big Trees stay standing. It creaks, topples away from you and crashes down, leaving a stump, and you buck it into logs (four from a pine, two from a cedar).

Press **L** out in open country to stake out a log cabin just ahead of you, with its door facing you. It needs open, fairly level ground, out of town and clear of water and trees. Then walk around the site and press **E** to raise it: nine courses of notched logs with chinking between them (two logs each), then the gable ends and ridge pole (four), then the shake roof, door, windows and stone chimney (four). 26 logs all told. A finished cabin has a bunk, a table and a hearth; its windows glow and its chimney smokes, and you can sleep there till dawn. On a shared server, felled trees and cabins are shared by everyone and kept between visits.

## Bigfoot and the hawk

Choose who rides in on the start screen, or press **K** to change.

- **Bigfoot** stands eight feet tall, runs faster, jumps higher and takes half the damage, but carries no guns: click to swipe. He shoves a tree over in two goes.
- **A red-tailed hawk** really flies, and glides and climbs easily. Keyboard: Space takes off and flaps, you fly where you look, W speeds up, S slows down, Shift dives and A / D carve a turn. Controller: X takes off and is the throttle, the left stick steers (push up to dive, pull down to climb), ○ slows you down, and the right stick swings the camera around without changing your course; let go and it swings back behind you. Slow down to land; fast, you skim the ground. Swoop low over a jackrabbit, jackalope, lizard or rattlesnake to snatch it in your talons; it feeds you. Slow down and you can land on almost anything: rooftops, the top of Chimney Rock, treetops, cacti, rocks, fences, wagons, even a bison's back (it carries you). Walk around up there with the movement keys, and step off an edge to glide away. You can't fly through walls or rock faces. Click (R2 on a controller) strikes with the talons: it snatches small game in reach and rakes anything else, from rattlesnakes to the undead. Nothing on the ground can hurt you while you're in the air. The chase camera (T) shows the hawk.

Other players on a shared server still see you as a cowboy.

## The Drifter

A tall, quiet man on a bay horse goes round and round the open country between Scotts Bluff and Chimney Rock with a dog beside him. He is the tan dot on the map. Ride up and press **E** to talk: he has news, a riddle a day, a dog that can sniff out a buried strongbox, and a weakness for a horse race at $3 a side. By day his guitar is on his back and his Winchester is in the saddle scabbard. After dark he camps, plays a tune of his own by the fire, and gets up to shoot any of the dead that come close. The chupacabra and the werewolf keep back from his fire as well. At sundown, from a long way off, look for a second rider.

On a shared server each player has their own Drifter.

## Sandworms

North-east of town, in the sand hills, huge sandworms breach and dive on the horizon. Wander in among the dunes and the ground starts to hum and then to shake as one comes for you under the sand. Stand still and it loses you. Get back off the sand in time and it surfaces behind you; stay out there and it takes you whole, and you come to on the sheriff's porch. A hawk flying high enough is out of reach.

## Music

Every note is played live by the game on a synthesized piano and a synthesized classical guitar, with no audio files.

**The main theme** is Satie's *Gnossienne No. 1* on classical guitar. It plays in full when you start the game, and short phrases of it turn up during play: now and then out on the open range, at nightfall and sunrise, when you find a secret, win a duel, or ride back into town after a long time away. A phrase never plays over other music: out on the range it waits for the pause between pieces, and at a moment like nightfall the piece that's playing fades out first.

**Two musicians** share the rest of the music, taking turns through one shuffled list. You hear every piece quietly anywhere in the Territory; up close it comes from whoever is playing. There's a short pause between pieces.

| | By day | By night |
|---|---|---|
| **The professor**, at the saloon piano | Satie's *Gymnopédie No. 1*, Chopin's Nocturne in D-flat (Op. 27 No. 2) | Satie's *Gnossienne No. 3*, Chopin's Prelude in E minor (Op. 28 No. 4) |
| **The guitar player**, on the hotel porch | Chopin's Nocturne in E-flat (Op. 9 No. 2), Waltz in B minor (Op. 69 No. 2), Prelude in F (Op. 28 No. 23) | *Gnossienne No. 1* |

Walk up to the guitar player while the professor has the turn and he plays the theme for you. Press E at the piano to ask the professor for another tune, or toss the guitar player a dollar. **M** turns the music on or off, and the game remembers your choice.

**How it sounds human:** every performance is different. The tempo breathes, phrases end with a small breath, each hand drifts a little ahead of or behind the beat, chords roll (and strum, on guitar), and loudness swells with the phrase. Satie gets the loosest feel. The instruments play into a small, warm wooden room.

**Close to death**, with health at 25 or below, the music turns to Chopin's Prelude in E minor, the piece played at his own funeral. It fades out if you heal past 60. If you go down it keeps playing until you come to; then it fades away into a minute and a half of silence before the music starts again.

**The night sky listens:** each note makes a star glint, low notes to one side of the sky and high notes round the other, and the big moon pulses with every note and swells with the phrase.

All of the music is in the public domain. The notes come from [Mutopia Project](https://www.mutopiaproject.org/) editions under free licences: Gnossiennes No. 1 and 2 are written out in `index.html`, and the rest are in `music.js`, which lists every editor and licence. The other pieces in `music.js` stay loaded, out of rotation; add a title to `PLAYLIST` in `index.html` to bring one back, and to `GUITAR_PIECES` to give it to the guitar player.

## The files

| File | What is in it |
|---|---|
| `index.html` | The game itself: the town, the guns, the people, the controls |
| `land.js` | The shape of the country: hills, rivers, roads, what grows where |
| `scenery.js` | Drawing it: ground, grass, trees, water, sky, clouds, light |
| `kit.js` | Buildings, people and animals, built from code |
| `rider.js` | Your own figure: body, clothes, hats, and how he moves |
| `camp.js` | Your camp: tent, fire, kitchen, washing line, picket line |
| `wild.js` | Herds, bears, birds, the coast and the hot springs |
| `blackwood.js` | The Blackwood |
| `gold.js` | Cripple Creek and the gold rush |
| `city.js` | Omaha, the railroad and the steamboat |
| `train.js` | The train itself |
| `lumber.js` | Felling the giants and running a lumber camp |
| `drifter.js` | The Drifter, his horse, his dog and his camp |
| `shades.js` | The riders with nobody in the coats |
| `iceage.js`, `mammoth.js` | The Ice Age and its mammoths |
| `void.js` | The hole in the ground |
| `bond.js` | How a horse comes to trust you |
| `life.js` | What time does to him: hair, beard, and getting harder to kill |
| `loft.js`, `sculpt.js`, `hair.js` | The shapes of the figures and their hair |
| `vesper/`, `blackout/` | Vesper City and its Blackout, reached from Outer Range |
| `map.js` | The map |
| `music.js` | The scores |
| `server.js` | The multiplayer server |
