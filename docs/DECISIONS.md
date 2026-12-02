# Tier C League: decisions log

Every rule that had to be interpreted, and who decided it. SCOPE.md is still the source of truth; this file records what was settled after it was written. Every entry below is built into `engine/` and proven by a test.

## Rulings from the commish

| # | Date | Ruling | Why it came up |
| --- | --- | --- | --- |
| R1 | 2026-11-25 | **The timeline is off.** Every feature in SCOPE.md, all three phases, ships before Season 1, however long it takes. | The commish's note at the start of the build. Kickoff and Draft Day get new dates later. |
| R2 | 2026-11-25 | **A rest day can move any number of times,** as long as neither the old day nor the new day has started. | PHASE1.md said "once a week"; SCOPE.md only limited when. |
| R3 | 2026-11-25 | **Monday is safe.** Kits refill Monday at 12:00 am and Aerial and Demolition must be set before the target day starts, so neither can ever hit a Monday. Tuesday is the first day. | SCOPE.md never said whether next week's kit could be set early. |
| R4 | 2026-11-25 | **Backing down on a receipt is free.** If you take the claim back before the proof deadline, the square stops counting and you lose no extra point. Only ignoring the request costs the extra 1. | SCOPE.md did not say whether a challenged square could still be changed. R6 settles the detail for screen time. |
| R5 | 2026-11-25 | **Penalties survive Rule One.** Rule One zeroes the day's play (goals, screen time, beers, Aerial, Demolition), but a failed receipt's −1 and commish docks still count. | SCOPE.md's order of operations read as if Rule One wiped everything, which would let a player caught lying burn Rule One to erase it. |
| R6 | 2026-11-25 | **Receipts on screen time: prove it, or back down to "not logged".** The player can upload the screenshot, fixing the number first for free. Or they can back down, which makes screen time not logged (−3) with no extra point. A new number with no screenshot does not close the request. | Follow-up to R4. A number that could change without proof could be nudged by 15 minutes every time it was challenged, and never proven. |
| R7 | 2026-11-25 | **The new title screen sets the level of art for the whole app,** including the gold C badge in the logo. | The commish asked for more complex graphics on 2026-11-24. A higher-detail title screen was built, and the commish approved it. |
| R8 | 2026-11-25 | **The app icon is option A:** the gold C badge with a blue-to-orange boost streak, on navy. | Three options were drawn, as PHASE1.md asks. The launch pictures match it. |
| R9 | 2026-11-25 | **The Firebase project is set up now, not at Step 5.** | PHASE1.md saved the accounts for last and planned for the commish to try screens from a computer on Wi-Fi. This build runs in a cloud workspace a phone cannot reach, so without a database the commish could only review screens as pictures. |
| R10 | 2026-11-25 | **Today's layout follows the commish's mockup.** All four squares sit on one screen, with no scrolling. Tapping screen time opens a big sheet with the slider, step buttons and the scale. Beers and power-ups sit a scroll below. | The commish sent two pictures from the concept work after the first phone check. |
| R11 | 2026-11-26 | **Dare videos stay in the group chat.** The app keeps photos only; a video dare's proof is a still from it, and the vote stays in the app (call 258). | SCOPE.md left the video decision to Phase 3: pay-as-you-go storage, or the group chat. |
| R12 | 2026-11-26 | **Holiday events score as built:** Double Points Day doubles negative days too and stacks with an Aerial (four times the base); Dry Day's +2 counts on a logged rest day and an Aerial doubles it; a Holiday Pass no-show scores 0 but still takes Demolitions, and skips the check-in streak (calls 254 to 256). | "Still open" item 9: SCOPE.md named the three events but not how they meet the other rules. |
| R13 | 2026-11-26 | **A dodged Season Dare costs no Season Points:** the standings are final once the playoffs start. It still puts the Dare Dodger sticker on the car (call 252). | "Still open" item 8: SCOPE.md's −3 for a dodge was written for the regular season. |
| R14 | 2026-11-26 | *Replaced by R48 on 2026-12-01: they become The House from the week under way.* **A player who leaves mid-season is marked as left, and plays on as if they did nothing:** their matchups stay on the schedule and every day scores as a no-show, so their opponents win. | The mid-season question. The commish: if it ever becomes an issue, something more structured can come later. |
| R15 | 2026-11-26 | **A Wheel spin still waiting when its deadline's Sunday starts spins itself,** at midnight. Proof is still due by 11:59 pm that Sunday. | "Still open" item 4: not spinning used to be a dodge in itself. |
| R16 | 2026-11-26 | **The other provisional readings stand as built:** predictions (calls 199 to 201), the majority veto, a goal vetoed at close settled by the commish, the Wheel's 16 slices, no draw bonus in Team Week or 2v2, the Bounty and Alley edge cases, Rumble's items, the Whiff Bowl's shape, and no answer in the offseason counting as Stay. | "Still open" items 0 to 3 and 5 to 8, and call 262. |
| R17 | 2026-11-26 | **A player marked as left is kept out of MVP, the Bust, the Wheel and the playoffs** (call 269). | Following R14: their no-show weeks would otherwise make them the Bust and the Wheel's spinner every week. |
| R18 | 2026-11-26 | **A player who joins mid-season is in the league but has no matchups until the next season.** *Replaced by R44 on 2026-12-01: they go into every week that hasn't started.* | The joining half of the mid-season question. |
| R19 | 2026-11-26 | **The full intro plays every time the app opens,** not only the first open of the day. A tap still skips it, and Reduce Motion still makes it a fade. | The commish wanted it each time. SCOPE.md had the full version once a day and a 1-second title slam after. |
| R20 | 2026-11-26 | **Layout changes:** the screen-time card opens in the middle of the screen, over the squares, without the points table; Feed has one place to post, with a switch between talking to your opponent and a brag; League shows each player's rank emblem, a player card on a tap, and one Schedule panel, a week at a time, in place of this week, results and the schedule. | The commish's review of the screens. |
| R21 | 2026-11-26 | **Garage upgrades.** Four new slots, all free from the start: an accent (any of the 15 paints on the lower body, or none), a finish (gloss, matte, metallic or pearl), a boost trail style (stream, sparks, smoke rings or flames) and a backdrop (garage, stadium at night or neon tunnel). Champion also unlocks a gold finish and a podium backdrop. Every season a player finishes gives them a decal with its number and year, and any ranked player can wear their rank's emblem as a decal (Grand Champ already has its own paint, Galaxy). A locked part can be tried on, never saved, with how to earn it. The parts sit in a swipeable carousel under a row of slot icons, and the player card in League's standings has a showroom: their car, big, on their backdrop. | The commish picked these from a list of Garage ideas. |
| R22 | 2026-11-26 | **The accent goes where the player puts it:** lower body, roof, side stripes, nose and tail, alone or layered. Every car also gets more detail: door seams and a handle, a vent, a tail light, wheel arches, tire treads and brake calipers, with shading under decals and toppers. | The commish's second Garage review. |
| R23 | 2026-11-26 | **Joke parts:** 6 bodies (Porta-Potty, Cart Goblin, Glizzy Wagon, Dead Weight the coffin, Couch Potato, Toast Mobile), 11 decals (skid marks, skill issue, ball chaser, own goal, NPC, minus aura, big brain, copium, RIP, L + ratio, Number Two), 6 toppers, 4 wheels, 4 boost trails, 4 goal explosions and 4 paints. Each comes with an existing badge whose joke it fits: the shame badges get the worst ones, and Finalist gets the Number Two decal. All are original art and names. The rules' part lists are now rebuilt from the engine's catalog by `npm run rules:catalog`. | The commish asked for outlandish parts: dark boy humor, car-soccer humor and brain rot. |
| R24 | 2026-11-27 | **Badges and rank move to League,** as tabs beside the standings, and leave Profile. Feed's post box starts folded. The Garage puts your parts first and marks new ones. A dot on a tab means something new since you last opened it; on Match that is your opponent logging today, since "your opponent passed you" is already an alert. All three goals in plays your goal explosion. | The commish's third round of layout changes. |
| R25 | 2026-11-27 | **Picks move to Monday.** A card pops up the first time the app opens on a week's Monday, for the week that just started, and picks close at 11:59 pm that night (they closed the Sunday before). Nobody sees them until then. If you close the card, a small banner on Today reopens it until 11:59 pm. Picks are no longer in League. Week 1 now has picks too. When the week is final, the feed gets a summary: the best record, the biggest upset (the win picked by the fewest, under half of those who picked that matchup) and how many picked. Prophet is unchanged. | The commish asked for picks as a Monday pop-up with a summary in the feed, and chose 11:59 pm Monday over Monday noon and Tuesday noon. |
| R26 | 2026-11-27 | **Odds, and Game Day.** Each 1v1 shows its odds to win on the Schedule and the Monday picks card: the win meter at kickoff, from each player's last 4 final weeks before the week just played (that one is final only on the Tuesday, so the odds never move during the week); even odds aren't shown. The picks summary in the feed sets the odds against what happened: the upset winner's chance, and how many matchups the odds called. **Today and Match are one tab, Game Day,** so there are four tabs: Game Day, Feed, League, Garage. From the top: the scoreboard (each car with a boost gauge, a slice for every goal in today, and a flame that grows with it; a tap on your opponent's car opens their day), your day as a checklist, the power-ups as round icons, a slim Poke, receipts from your opponent, then a rematch, Drop Shot's floors and your Demolition when there are any, and the picks banner last. The Game Day tab's dot is the old Match dot: your opponent logging since you looked. | The commish asked for odds on the Schedule and picks, the summary's predicted against expected, and the combined tab with the scoreboard and checklist (mockup A). "Predicted against expected" is read as the odds against the results; the commish can redirect. The commish listed four tabs while saying five; four were built. |
| R27 | 2026-11-27 | **The dial counts screen time too:** a slice for each goal in today and one for screen time logged; filling all four plays your goal explosion (it used to play on the third goal). **Rule One's days** are the same day tiles as the other power-ups. **The Garage is a build sheet:** every slot in one list with what is on it now, one opening at a time (all closed to start), the car pinned in view while you scroll, and Undo for your last change. **Four new backdrops,** everyone's from the start: City rooftop, Desert canyon, Snowfield and Arcade; all eight are now drawn scenes. | The commish's requests after Game Day. A screen-time slice fills once screen time is logged, whatever its points: the dial shows your day done, not a perfect day. |
| R28 | 2026-11-27 | **A group play preview in Commish tools:** every one of the six modes in a made-up league of six (you and five made-up players), one week long, on the real boards, scored and settled by the same engine as the weekly job. Pick a mode and a day of the week (or Final), log your own day, shuffle everyone else's, and see the Season Points the week would give. It lives only on the phone showing it: nothing is read from or saved to the league. | The commish asked for a way to see every group-play mode and interact with them. A sandbox beats a real demo league here: all six modes in one place, any day of the week at a tap, and no clean-up. |
| R29 | 2026-11-27 | **Group play on Game Day is one card at the top,** in the scoreboard's place and style: the mode and a live day tag, your squad or duo in a line, each side's cars, average and players with today's dial and week points, a who's-favored bar (Team Week and 2v2), the Bounty bar with each player's adds, the Alley's lane with medals for the top three and the Wheel for last, and the week's power-ups as icons (crossed out when the week doesn't offer them). Rumble and Drop Shot keep the 1v1 scoreboard, named for the mode, with Rumble's items on the cars and the items card and Drop Shot's floors hanging right under it. The separate mode banner is gone. **Every power-up and Rumble item has an icon,** wherever it is named. | The commish asked for the group displays near the top, more detailed and combined, and icons for the power-ups. |
| R30 | 2026-11-27 | **The group play preview is gone** (R28 is undone): Commish tools no longer has it. Before Season 1, code nothing uses any more was taken out too: the old mode banner, the "coming soon" tab, the Match tab icon, and three screen-time helpers and a car-measuring helper that nothing called. Nothing a player sees changes. | The commish asked to remove the preview before releasing Season 1, and for a spot check for errors and anything redundant. |
| R31 | 2026-11-27 | **Five Game Day touch-ups.** (1) A week against The House gets the scoreboard too: a little house in a car's place, AVG where the dial would be, and The House's points live as the league's average so far (everyone's week except yours and anyone else's facing The House, as the weekly job settles it), shown to a tenth, with a win meter whose pace for The House is the average of theirs. (2) Receipts? folds into a slim bar under Poke, "Ask Maya for proof · 3 of 3 left", and opens on a tap; from League it stays open. (3) Your opponent's day shows as checklist rows like yours, their hits in team orange. (4) The day's breakdown and "Saved" share one quiet line under the checklist. (5) A group-play card drops the one-line summary at its top, since the small print at the bottom says the same and more. | The commish picked all five from the pre-release spot check's list. |
| R32 | 2026-11-28 | **A practice week, from Commish tools, before the season.** The commish picks how long each day lasts (2 to 30 minutes) and when it starts (10 minutes to an hour ahead). It must be over before the draft (if that is still to come) or kickoff, and never runs during the draft or the offseason. Everyone in the league plays one 1v1 week, paired at random (the odd one out against The House), with the real game on a fast clock: every screen, power-up, receipt, pick and alert, each alert marked "Practice:". Goals the draft has set carry over; everyone else gets stand-ins doable in minutes (read a page, 10 push-ups or squats, a glass of water). **Nothing counts and everything is temporary:** no Season Points, ranks, badges, rivalry records, stickers, season decals, trophies or banner, and no Wheel. Its results stay up 30 minutes, then it clears itself: its days, power-ups, picks, results and its trash talk. Brags stay, and the league log keeps the line that it was scheduled. It runs as its own season, `practice`; the alerts job starts GitHub's practice job about 20 minutes before it starts, so the day length is exact but the start can slip a few minutes if GitHub runs late. | The commish asked for a practice week inside the league, pre-season only, with a settable day length, so nobody needs a separate league, and confirmed that nothing in it is kept. |
| R33 | 2026-11-28 | **Telemetry, a fifth tab right of Garage: your own numbers.** The spotlight is **Form**, one number out of 100 on a boost gauge: the rank measure itself, your last 4 final weeks against the most each could score, so it matches your rank and moves every Tuesday (before your first final week it shows this week's pace instead). Below it: where your points go over the last 28 days (missed goals, screen time short of its best, beers, days with nothing logged, each as points a week, the biggest in orange with what to do about it), goal hit rate by lane with the change from the 28 days before, screen time a day by week against par, your average day on each weekday, consistency (days logged, perfect days, your logging streak), and you against the league (form, points a week, goals hit, screen time, beers, days logged: yours, the league's average and your place). Days here are scored as you played them, before power-ups. The weekly job keeps each player's week of habits on the week's document, so the league comparison reads one document a week. A practice week never counts here. | The commish asked for a fifth tab of useful analytics, futuristic but in the theme, with a single-number boost gauge first and a comparison to the league. The single number was left to me: Form uses the rank measure so the two can never disagree. |
| R34 | 2026-11-28 | **Logging never costs more than logging nothing (floors only).** Logged screen time never scores below −3, what not logging it costs: at par 3, 6 hours or more is −3. A logged day's base, before power-ups, never scores below what a blank day would that day: −5 (a no-show), −3 on a rest day, or 0 on a Holiday Pass. So 8 hours of screen time and 6 beers is −5, not −9. The −3 and −5 themselves are unchanged. An Aerial doubles a floored day as it doubles a no-show, and a Demolition, Rumble items and docks still come after. The day's breakdown says how much the floor added. | Found in the pre-release check: hiding a bad day could beat logging it honestly. The commish chose floors over tougher penalties. |
| R35 | 2026-11-28 | **Holiday events are announced, with no push.** When the commish puts a holiday event on a day, or takes it off, the feed says so with what it does ("The commish made Fri 1/15 a Dry Day. Log 0 beers for +2."), from the league log; only each day's latest change shows. Game Day shows a "Coming up" banner for each one in the next seven days, as well as the banner on the day. | The commish asked for some notice in Game Day and the feed, and no push notification. |
| R36 | 2026-11-28 | **The practice week can be any mode.** The commish picks a regular 1v1 week or any of the six group-play modes. Matchups follow the mode as in a real week: random 1v1 pairs (Regular, Rumble, Drop Shot), random blue and orange squads (Team Week), everyone on the roster with duos drawn at the start (2v2), the league-wide target (Bounty Week), or the whole league in one lane (Alley). Each day's power-ups follow the mode too. Nothing in it counts, as before (R32). | The commish asked to be able to pick any of the game modes for the practice week. |
| R37 | 2026-11-28 | **Profile and Commish tools, tidied, with nothing added or taken away.** Profile: a smaller car, then Commish tools (for the commish) and the suggestion box as two matching buttons right below it; the settings in two cards of rows (your name and recovery key; the league log and this phone) with each setting's button beside it, and Alerts between. Commish tools: the panels grouped under League, Season, and Scores and weeks; tighter cards, players two to a row, and the dare lists as compact chips and rows. | The commish asked to consolidate and optimise both screens without adding or removing features, and for the suggestion button right below the car in the same format. |
| R38 | 2026-11-28 | **Season Wrapped.** Once a season is over, each player gets their season on one card: place and Season Points (and Champion), record, goals hit, screen time kept under par (summed over logged days; a day over par takes nothing back), best week, longest logging streak, perfect days, the season's nemesis (who beat you most that season, never The House) and trophies won. Regular season only, never a practice week. It sits under the offseason notice on Game Day and leads Telemetry, with Share your season for a picture or the same card as words. | The commish said yes to item 6 of the improvement list (a shareable season-end card). |
| R39 | 2026-11-28 | **Season reset.** The commish can reset the league's current season at any time, from Commish tools, by typing its name. It takes the season back as if it had never been set up: the league goes back to the season before (the end of Season 1, if Season 2 is reset; no season, if Season 1 is) and the commish sets everything up again, settings and draft included. Everything from the season goes: its days, points, power-ups, weeks, standings and picks; its weeks in everyone's rank history (ranks worked out again from what is left); its badges, with any car part from them going back to the starter part for its slot; its season decal and the stickers; its rivalry records (worked out again from the seasons left); its trophy case, the champion's banner (back to the season before's champion) and its news in the feed. Members stay, and players who left stay left (the commish can bring them back); the chat on the wall stays. A GitHub job does it, after a backup when the backups repo is set up. The next season started takes the reset one's number again, and a practice week never takes a season number (it did before: a season started during a practice week would have been called Season 2). | The commish asked for a season reset that cancels all of a season's points and everything from it, chose everything from that season, at any time, and clarified that resetting Season 2 goes back to after Season 1 with everything set up again. |
| R40 | 2026-11-28 | **Practice weeks and season resets start from any of the three regular jobs.** Send alerts, Settle the weeks and Keep the season calendar each look for them, and whichever runs first starts the job. The reset panel says it usually starts within the hour, and how to start it now (Actions, Send alerts, Run workflow). | The commish's first reset waited about 40 minutes: GitHub was running the every-10-minutes alerts job about once an hour, and only that job looked for resets. |
| R41 | 2026-11-28 | **The practice job starts as soon as a GitHub run sees the request,** up to an hour before the start, not 20 minutes before; its time limit is now 345 minutes to cover the wait. Commish tools says GitHub can run up to an hour late and how to start it now (Actions, Send alerts, Run workflow). A late start still moves the whole week later. | The commish's first practice week didn't start: no GitHub job ran for over half an hour, so none saw the request in its 20-minute window. |
| R42 | 2026-11-28 | **Game Day's scoreboard streams each car's own boost and trail from the Garage,** in place of the one stock flame, and it grows the same way for everyone: a quarter for each goal in today and a quarter for screen time logged, as the day's dial fills. The starter boost keeps its team colour (blue for you, orange for your opponent). | The commish asked for each player's customized boost and trail on Game Day, all growing with the day. |
| R43 | 2026-11-28 | **The commish changes a player's goals during the season,** in Commish tools (Players' goals), with a reason. This is how SCOPE.md's mid-season swap is made: the group agrees by majority vote, however it votes, and the commish makes the change. It goes in the league log with what changed and why. Changed words get a new version, as in the draft. Days already logged keep what they scored; the new goal counts from the next tap. Only while the season is on, never in a practice week. | The commish asked to edit players' goals during the season, with each change in the league log. |
| R44 | 2026-12-01 | **A player who joins after the draft order is drawn, mid-draft or mid-season, goes into the schedule** (this replaces R18). The hourly schedule job puts them in every regular-season week that hasn't started; a week under way, and the playoffs, stay as they are. 1v1 weeks (regular, Rumble, Drop Shot): the first newcomer takes The House's seat in the round-robin, so whoever would have faced The House faces them and every other matchup stays; any more join the rotation, with The House if the count turns odd, starting where it repeats the fewest meetings already played. Team Week: the smaller squad, orange on a tie. 2v2, Bounty Week and the Alley: the roster, so 2v2 draws them into a duo on its Monday. A Rumble week whose items were already drawn is drawn again, before anyone has seen them. Two newcomers at once go in the order they joined. They have no rival pick, and no goals unless they set them while the draft's votes were open; the commish sets them under Players' goals (R43). | The commish's league had six players and one of them had no matchups: they joined after the draft order was drawn, and the schedule was built from the draft order alone. The commish asked for late joiners to be adjusted into the schedule, in every mode. |
| R45 | 2026-12-01 | **A newcomer plays the week they join.** The schedule job also puts anyone missing from the week under way into it, from now, and marks when (`joined` on the week). Each day of that week that had locked by then, and that they logged nothing on, scores The House's points that day: everyone else's average for the day (leaving out other late joiners and whoever faces The House), with the average beers. A day they logged anyway is their own, and so is every day still open when they were added, where nothing logged is a no-show as for anyone. A stand-in day isn't a no-show or a check-in, never hits the Alley's wall, and adds nothing to a Bounty and breaks none. 1v1: they take The House's place this week (with an even count, they play The House); in a Rumble week, both are drawn items for the days still to come. Team Week: the smaller squad. A drawn 2v2: the smallest side, the one facing a House duo first. Bounty and the Alley: the roster. On a Monday morning, while last week's Sunday is still open, they join the new week. Game Day, the group boards and the Schedule show the stand-in days live, and the weekly job and the commish's late settle count them the same way. | The commish asked for late joiners to be added to the week they join, with the days before scored as The House's points, or their own if they logged any. |
| R46 | 2026-12-01 | **The Schedule shows this week's matches live.** While the week is on, each 1v1 shows both sides' points as they stand, The House's as the league's average; Team Week shows each squad's average and 2v2 each side's. The week's odds stay beside the score (R26). The numbers are Game Day's own: everyone's logs, scored by the engine, Demolitions once the weekly job reveals them. A Rumble week's live scores are before Rumble items, which count when it settles. | The commish asked to see the other matches' scores live on the schedule. |
| R47 | 2026-12-01 | **Uneven sides throw no extra Demolitions.** In Team Week, and in a 2v2 match of a trio against a duo, the bigger side throws no more Demolitions than the smaller side has players: its last listed (the last picks, then anyone who joined late) sit out Demolition that week, with Aerial and Full Boost as usual. A side facing a House duo isn't capped. The jobs write who sits out on the week (`noDemolition`), the rules refuse their Demolition, and Game Day says why. | The commish asked for the uneven Team Week to be fixed as seen fit: with an odd count, the bigger squad's extra Demolition all landed on fewer people. |
| R48 | 2026-12-01 | **A player who leaves becomes The House** (this replaces R14's no-shows). Only when the commish marks them as left, or their key is deleted: then, from the week under way, their opponent faces The House, they come off squads and rosters, and a newcomer can take their place. Weeks already over stand, and R17 still keeps them out of MVP, the Bust and the Wheel. Nothing happens on its own when a player simply stops logging. A member whose key document is deleted is marked as left by the schedule job, as the commish's Mark as left would. | The commish: players who leave become The House, nothing automatic unless their key is deleted or the commish marks them. |
| R49 | 2026-12-01 | **Commish tools shows when each GitHub job last ran:** alerts, weekly results and the schedule, each with how long ago and whether that's on time (half an hour for the alerts job, an hour and a half for the hourly ones, allowing for GitHub running late), and how to start a late one by hand. Each job stamps `status/jobs` on the league. A sticky bar jumps between Commish tools' sections. | Item 1 of the improvement list, and "easier to navigate". |
| R50 | 2026-12-01 | **The rulebook, in Profile:** every rule the engine's tests prove, in plain English, grouped by topic and searchable. It is written by `npm run checkpoint:a`, with the groups about how the app is built left out and ruling numbers dropped. | Item 2 of the improvement list. |
| R51 | 2026-12-01 | **Profile and Commish tools in the Telemetry look:** cyan hairlines, corner brackets and smaller buttons, chips and fields. Profile: a header card with your car, rank and form, small tiles for Commish tools, the rulebook, the suggestion box and the league log, then Account and Settings. Commish tools: the same panels and features. Prettier now formats the code, pinned, with the repo's own style. | The commish asked for smaller buttons, better visuals combining Telemetry with the theme, and easier navigation; and okayed a code formatter. |
| R52 | 2026-12-01 | **The look, polished:** live scores, Season Points, the dial and Form roll to their new number (up when it rose, down when it fell; still under reduced motion); the tab bar's highlight slides between tabs, the tapped icon pops, and a new dot pulses twice; loading screens show an outline of what's coming with a sweep, instead of a spinner; the Feed colours each kind of news (gold for badges and the champion, cyan for ranks and holidays, orange for the Wheel and rematches, blue for power-ups and picks, green for check-ins, grey for departures), and news since you last looked pulses once; Game Day's cards get Telemetry's cyan hairlines and corner brackets, and the Feed's composer its hairline. A score below zero in the Feed reads "24 to −5", with a true minus. | Items 1, 3, 4, 5 and 7 of the visual list. |
| R53 | 2026-12-01 | **Telemetry's lane radar ("Your shape"):** five corners, each from the middle (none) to the edge (all of it), over the last 28 days, with the 28 before as a faint dashed shape behind. Mind, Body and Wildcard are your hit rates. Screen time is how much of the gap between its best (the par's points) and its worst (not logged, −3) you kept. Beers run from none a day to 2 a day or more, a scale for the picture only. | Item 8 of the visual list. The scale for screen time and beers was left to me. |
| R54 | 2026-12-01 | **The weekly recap.** Once a week settles (Monday noon), a banner on Game Day opens cards to swipe through: your result, the MVP with their car and points, your biggest points leak that week with what to work on, and this week's opponent with the odds the Schedule shows (or the group-play mode, the playoffs, or the end of the regular season). Share makes it one picture for the group chat. It stays up three days, until Thursday noon; Done puts it away for that week on that phone. Practice weeks get one too. | Item 12 of the visual list. The three days and the cards' order were left to me. |
| R55 | 2026-12-02 | **Car tricks on Game Day.** Each time your day's dial gains a quarter (a goal in, or screen time logged), your car on the scoreboard does a trick, kicking up dust as it goes. There are 24 (a hop, flips, a barrel roll, a wheelie, a nose stand, a spin-around, bunny hops, a lowrider bounce, a corkscrew, a moonwalk, a drift, a pancake and more). Each day has its own order, different for each player and the same on every phone, so the four quarters of a day are four different tricks and no two days look alike. Only your car does them, and nothing moves when the phone asks for reduced motion. | The commish asked for an animation each quarter of the way, with a lot of them so each day can be different and random. |
| R56 | 2026-12-02 | **The lead-change flash.** When the lead passes from one side to the other on Game Day's scoreboard (against a player or The House), a boost streak crosses it with who took the lead, the win meter glints and the new leader's car lurches forward. It plays live, or the next time you open Game Day if it happened while you were away; level points change nothing. Each phone keeps who last led, once the scores have held still for a moment after loading, so a slow load never fakes one. | Item 2 of the animation list. |
| R57 | 2026-12-02 | **Power-ups on the scoreboard cars.** Today's power-ups show on the car of whoever played them: Aerial lifts it off the ground on two thrusters with its shadow under it; Full Boost puts a gold boost pad under it, its rings pulsing out, with a flare and sparks as it lands and a gold glow on the boost; Rule One a bubble of hexagons with light sweeping across it. Rumble's items hit the car they're aimed at: Freeze frosts it for the day, with icicles and glinting crystals; a glove (Punch) or a boot (Boot) swings in from the middle of the board and knocks it back with a star; Tornado wraps it in a funnel and spins it; a magnet pulls it in; Spike puts studs round your own wheels; and Swap slides both cars under two arrows. Tricks kick up dust as the car leaves the ground and lands (no names: the commish asked for none, 2026-12-02). Each lands once per phone per day, then the lasting ones (lift, pad, shield, studs, frost) stay all day. Only what Game Day already shows: a sealed Demolition or a Boot's goal never appears. | Item 4 of the animation list. |
| R58 | 2026-12-02 | **The slim look, across the app.** Telemetry's look carried everywhere with the game's style kept: card titles in the game's heavy italic, set small, spaced and in capitals with a cyan tick (red on the Rematch card, orange on the Wheel's), one card shape (16 px corners, tighter padding), slimmer buttons (46 px tall, squarer corners, a softer glow) that give a little under your finger, and a page that slides in from the side of the tab you tapped. Shared tokens in `theme.css` (`--card-radius`, `--card-bg`, `--title-font`, `--ease`). Scores below zero read "24 to −5" on the Rematch card too. | The commish asked for the slimmer, combined futuristic look Telemetry has, still in the game's style, smoother and more natural. |
| R59 | 2026-12-02 | **League: the Schedule first, then the standings, cleaner.** One even row per player: place (the top three in gold, silver and bronze), rank emblem, car and name on one line, a tie-break in small type under the name ("Tie: fewer beers"), then Pts, W–D–L and Beers; your row with a blue edge; the note on Season Points in one small line. | The commish asked for the schedule before the standings, and cleaner standings. |
| R60 | 2026-12-02 | **The Garage, reworked for picking parts.** Your car stays pinned at the top with a row of slots under it (Body to Backdrop, the one you're on lit); the parts for that slot sit below in a grid, and a swipe sideways on them moves to the next slot or back. A tap puts a part on and saves it, with Undo; a locked part is tried on with how to earn it. A part going on plays on the car: wheels spin on, a topper drops on, paint, accents and finishes wipe across, a decal stamps on, a new body drops in, a boost or trail lurches forward, and a backdrop fades in. **Next unlock** sits above the parts: the badge you're closest to (by share of the way there), its part, a hairline of progress and Try it on. **Surprise me** (the die on the stage) builds a car at random from the parts you own, accent places included, to keep or roll again; nothing is saved until you keep it. The art is unchanged; the stage, tiles and swap effects are layers of their own, so richer art can drop in later. | The commish asked for Next unlock, Surprise me and part swaps from the Garage list, and to re-invent the Garage so picking feels natural, visuals unchanged for now. |
| R61 | 2026-12-02 | **Rarity tiers, our own names:** Stock (the starter kit), Street (one good day or one moment), Pro (a good week, or a few of something; your rank emblem), Elite (weeks running or the best of a season; a season's decal), Mythic (Century, a sweep, Grand Champ, Champion) and Event (holiday parts). A part's tier is its badge's; each tile shows its tier's colour on its edge and its name. A label only: nothing depends on it. | Item 6 of the Garage list; the tiers and which badge sits in each were left to me. |
| R62 | 2026-12-02 | **Badge progress and the badge-earned scene.** Whenever badges are checked (a week going final), the weekly job keeps each player's progress toward the badges they haven't earned that count up (`badgeProgress`): streaks count the run still going, a badge for one whole week counts this week's days so far (nothing once a day has missed it), and counting badges count what you have. A badge that is a single moment has none. It shows as a hairline and a count on League's Badges tab and in the Garage, so it never takes room. A badge earned since a phone last looked plays its scene the next time the app opens, once: the medal drops in and shines, how it was earned, and the part it unlocks with its tier, which flies off to the Garage; several play one after another. | Badge items 1 (progress, tiny) and 4 (badge earned) of the list. |
| R63 | 2026-12-02 | **Holiday parts: three badges you can only earn on a holiday event day, by playing the event.** Double Trouble: all three goals in on a Double Points day; it unlocks the Confetti decal. Bone Dry: 0 beers logged on a Dry Day (a Dry Day with nothing logged doesn't count); it unlocks the Cactus topper. Clocked In: logged your day on a Holiday Pass anyway; it unlocks the Beach Umbrella topper. They are badges like any other (54 now, in a group of their own, Holiday events), checked when a week goes final, with the Event tier. Weekly challenges were dropped for now. | The commish chose "play the event" for holiday parts, and to skip weekly challenges for now. |
| R64 | 2026-12-02 | **The weekly goal: +2.** Each player writes one goal of their own for the week (up to 80 characters), from Monday until Monday's day locks at 12:00 pm Tuesday, the same window as Monday's goals, and can change the words until then. They tick it done (or back) any time until Sunday's day locks at 12:00 pm the next Monday. Done, it adds **+2 to the week's points**, so it can swing the matchup and flows into Season Points, MVP and the Bust; not done, or none set, adds nothing. **It counts in every week:** regular, every group-play mode (into your points, so a side's total or average; Drop Shot, Bounty Week and the Alley still decide their own outcome their way) and the playoffs, and **The House adds the league's average with its own**, as its points are everyone's average. **No power-up touches it:** Aerial doesn't double it, Demolition can't hit it, Full Boost can't complete it and Rule One doesn't zero it. **Receipts apply:** once it's ticked, anyone can ask for proof, on the week's Sunday, with one of their 3 requests, until Sunday locks; failing voids the +2 and costs 1 more, backing down voids it free. The commish can void one too, with a reason. It sits under Beers on Game Day; your opponent's shows on their day, with Ask for receipts. Called by me: the most a week can score now takes in the +2 (41 at par 3), so ranks and Form still read a perfect week as 100%. It went in on a Tuesday, after that week's window had closed, so the first weekly goal is the next week's: until then Game Day says when it opens, and the first time a player's Monday window is open a pop-up asks for it, once (never in a practice week, which has the row but saves the pop-up for the real season). | The commish asked for a weekly goal worth +2, entered Monday in the same window as Monday's goals, under Beers on Game Day, individual to each player, and chose: in the week's points; ticked by the player with receipts; every week with The House getting the average; no power-ups; and to schedule the first one for the next Monday with a one-time pop-up. |

## Calls I made to close gaps (veto any)

The commish reviewed all 25 on 2026-11-25 and vetoed none. Say the number to change one later.

**Daily scoring**

1. **"Nothing logged" is judged by what the day holds when it locks:** no goal hit, no screen time, 0 beers and no Full Boost. Tapping a goal and un-tapping it is not logging.
2. **Using Full Boost counts as showing up,** so that day is not a −5 no-show.
3. **A goal covered by Full Boost counts as hit everywhere,** including for a perfect day.
4. **"Voided" means exactly "counts as missed"** (or "not logged" for screen time). So a Demolition on a voided goal lands, even if the void comes after the noon reveal, and a Full Boost can still cover a voided goal. The lost point from a failed receipt always stays.
5. **Beers logged on a Rule One day still count** toward the fewer-beers tiebreaks.
6. **Live scores:** while a day is still open, missing entries show 0 so far. The −5 and −3 land when the day locks.

**Power-ups and rest days**

7. **A kit item belongs to the week of the day it is played on.** Sunday's Full Boost can be used on Monday morning until Sunday locks.
8. **Full Boost and Rule One can be changed or taken back until that day locks.** Nothing is revealed before the lock, so this gives no advantage. Aerial can be cancelled until its day starts, as SCOPE.md says. Demolition is final once set.
9. **Rule One is declared from the start of that day until it locks,** not in advance.
10. **The Rule One that arrives at the start of Week 5 (or 9) can cover the Sunday before,** because that Sunday is still open until Monday noon.
11. **Rest days: only this week's and next week's can be set.** Week 1's can be set any time before kickoff.
12. **Kit, Rule One and rest-day timing cover regular-season days only for now.** Playoff rounds get their own rules when the playoffs are built.

**Receipts**

13. **"After 6 pm" means 6:00 pm or later, and "by 11:59 pm" means before the next day starts.**
14. **The 3 requests a week are counted by when you ask,** in the Monday-to-Sunday week. A request is spent when it is made, whatever the outcome.
15. **One request per square per day.** Only a claim can be challenged (a goal marked hit, or logged screen time), and never your own.

**Matchups, schedule and standings**

16. **The House's score is the exact league average, never rounded,** shown to one decimal. Its beers are the average beers, so a tie with The House still goes to fewer beers, then a draw.
17. **After a full round-robin the cycle starts over** from the Week 1 matchups.
18. **Draft picks to schedule:** the k-th rival pick sits in seats k and (last − k) of the circle, which makes the picks round 1.
19. **Ties among three or more players** use results among the tied players (2 for a win, 1 for a draw). When a tiebreaker separates some of them, whoever is still level starts again from head-to-head.

**Awards and streaks**

20. **MVP:** still level after beers, it is shared.
21. **Bust:** the average is your previous 4 weeks (the ones you have), not counting this week. A tie goes to more beers, then it is shared. From Week 3, if nobody dropped below their own average there is no Bust.
22. **Wheel:** as written, everyone tied for the lowest points spins. That includes a player who won their matchup on the beers tiebreak (Example 1 in Checkpoint A).
23. **Check-in streaks:** a blank rest day and a no-show covered by Rule One are skipped: the streak neither grows nor breaks. Logging on a rest day adds to it.
24. **Perfect-day streaks** skip rest days. A Rule One day is not perfect, so it ends the run.

**Intro** (the commish saw the intro on 2026-11-25 and vetoed none of these)

26. **"The first open each day" goes by the phone's own calendar day.** The intro is decoration, so the phone's clock is fine. Nothing that affects a score reads it.
27. **Skipping the intro still counts as having seen it,** so the rest of that day gets the 1-second version.
28. **On the title, a tap anywhere enters.** The tap that skipped the intro is ignored for a third of a second, so one tap can't both skip and enter.
29. **Any key press skips the intro too,** for keyboards and switch controls.

**Installing** (new on 2026-11-25, not yet reviewed by the commish)

30. **On an iPhone or iPad the app only runs from the Home Screen.** Opened in Safari it shows the Add to Home Screen steps, with no "carry on in Safari" link. A Home Screen app keeps its own storage, so a profile made in Safari would not be there when the app is opened from its icon. Safari can also clear a website's saved data after a week without a visit, and it cannot send alerts.
31. **Other iPhone browsers are sent to Safari,** with a button that copies the link. So is a page opened inside another app, such as a chat app's built-in browser. One set of steps that always works beats a set for each browser.
32. **Android can skip the install with "Not now".** Its browser and its installed app share the same storage, so nothing is lost. The steps come back after 7 days.
33. **A computer browser goes straight in.** There is nothing to install.
34. *(Settled by ruling R8: the icon is option A.)*

**Joining and getting back in** (new on 2026-11-25, not yet reviewed by the commish)

35. **A refused join gives the likely reasons, not the exact one:** "It may be full (12 players) or closed to new players." A phone that is not in the league yet is not allowed to read which it is.
36. **A phone that was signed out says why,** and opens on "get back in" with the league code already filled in. Only the key has to be typed.
37. **There is no going back from the recovery key screen.** "I've saved it" is the only way on, so nobody skips past their key by accident.
38. **Names are tidied before they are saved:** spaces at the ends go, and a run of spaces becomes one. An emoji counts as two of the 24 characters, because that is how the security rules count.
39. **Codes and keys can be typed in any case, with or without dashes.** A 0, O, 1 or I gets a hint about look-alikes, since neither codes nor keys ever use them.

**Setting up a league** (new on 2026-11-25, not yet reviewed by the commish)

40. **A league is made with a button on GitHub: Actions, "Create a league".** It starts open to new players, with one player in it: the commish, named "Commish" until they change it.
41. **The league code and the commish's first key are read in the Firebase console,** which only the commish can open. They are never shown on GitHub, because this repo's logs are public.
42. **The commish gets in with "I'm already in a league",** the same way anyone gets back in. Their key changes the moment they do, like any recovery.

**The frame and Profile** (new on 2026-11-25, not yet reviewed by the commish)

43. **The app opens on Today.** It does not remember the last tab, because Today is where the day's logging happens.
44. **All five tabs are there from the start, Garage included,** as SCOPE.md lists them, even though the garage is built in Phase 2. A tab that is not built yet says what it will hold.
45. **Your recovery key stays hidden in Profile until you tap "Show my key",** so someone glancing at your phone can't read it.
46. **"Sign out of this phone" asks first, and signs out only this phone.** Your profile, your key and your other phones are untouched. Getting back in takes the recovery key.
47. **Profile starts small:** your name, your key, signing out and the credit. Badges, rank history, stats, notification settings and "Suggest an idea" arrive with the features they belong to.

**Today** (new on 2026-11-25, not yet reviewed by the commish)

48. **The screen-time slider covers 0 to 8 hours,** where nearly every day falls, so each 15-minute step is wide enough to hit. The + button goes on to 24 hours.
49. **"Clear" sets screen time back to not logged.** While the day is open that counts 0 so far; the −3 lands at the lock, as call 6 says.
50. **A save shows on screen at once,** marked "Saving" until the server accepts it. With no signal it waits on the phone and goes through later. A save that arrives after the lock is refused.
51. **A goal that isn't set yet can't be tapped.** It says "Set at the draft".

**The power-up tray** (new on 2026-11-25, not yet reviewed by the commish)

52. **Full Boost offers only the goals you haven't marked hit** that day.
53. **Setting a Demolition asks once more,** "This is final", because it can't be changed or taken back.
54. **Rule One uses the lowest-numbered grace day that has arrived and isn't used.** Taking it back frees that number again.
55. **The tray plays into the week of today's date.** Yesterday's Full Boost, Aerial and rest day come from yesterday's own week, so Sunday's Full Boost still works on Monday morning (call 7).
56. **A bye week against The House has no Demolition.** The tile says "Bye week". Before the schedule exists, it says "No opponent yet".

**Commish tools** (new on 2026-11-25, not yet reviewed by the commish)

65. **"Sign out a lost device" is the same button as "Reissue key".** This was one of the open questions; this is the proposal from PROGRESS.md, built. A new key signs out every phone that player is on, and they get back in with the new key. Signing out one phone at a time would need the commish to tell the phones apart.
66. **Handing over the commish role makes the old commish the co-commish,** so nobody is locked out by a slip. The new commish can remove the co-commish afterwards.
67. **A void also takes 1 point off,** as SCOPE.md says for fake proof. A plain dock is −1, and a correction is anything from −20 to +20 except 0.
68. **The league log names people by their current display name,** and a removed player shows as "a former player".

**Today's layout** (new on 2026-11-25, not yet reviewed by the commish)

61. **The day total moved below the beers,** as in the mockup, so the four squares get the top of the screen. It now shows its parts: "Goals +2 · screen +1 · beers −1".
62. **The screen-time sheet's slider runs 0 to 10 hours,** and its buttons go on to 24. A day of more than 7 hours lights "Each hour more".
63. **The sheet changes nothing until "Save screen time".** "Close", the Escape key and a tap on the dimmed page all leave it as it was. "Clear it" appears once screen time is logged.
64. **A locked day's sheet still opens,** to show the scale, but nothing in it can change.

**Season setup** (new on 2026-11-25, not yet reviewed by the commish)

57. **Kickoff defaults to the first Monday at least a week away.** SCOPE.md's default, "the Monday after the draft", depends on the draft date, which depends on kickoff, so one of them had to come first.
58. **Commish tools are reached from Profile,** with a gold button only the commish and co-commish see. All five bottom tabs stay the same for everyone.
59. **The season calendar is written by a job that runs every hour,** so a change in season setup is in place within the hour. Until kickoff, Today shows "Kickoff is coming" with the date, which needs no calendar.
60. **Seasons are numbered s1, s2 and so on.** The name the commish types is only for show.

**The draft, part 1: goals and votes** (new on 2026-11-25, not yet reviewed by the commish)

69. **The draft order is drawn on the commish's phone** when "Start the draft" is tapped, with the phone's secure random numbers, and logged. The on-screen draw for the live show comes with the draft's reveal.
70. **Goals and votes stay open 24 hours from the start of the draft** (SCOPE.md: "Votes stay open 24 hours for anyone who missed the live draft"). Meanwhile the live draft moves on to rival picks and dares. The commish can close them sooner, give 12 more hours, or reopen them for 12 hours, and each change is logged. The 12 hours cover SCOPE.md's "re-voted within 12 hours" when a late veto leaves too little time.
71. **All the goals are on one screen,** not one at a time as SCOPE.md describes the live draft. With votes open for a day, one screen lets everyone vote at their own pace. A one-at-a-time view for the live show can come with the reveal.
72. **New words make a new version of a goal,** and only votes on the current words count. A player can re-word any goal until the votes close.
73. **A vote can be changed until the votes close.** Nobody votes on their own goal, the commish included.
74. **A player who joins after the draft starts is not in the draft order.** Commish tools says so before the draft starts, while joining is open.

**The draft, part 2: rival picks and the schedule** (new on 2026-11-25, not yet reviewed by the commish)

75. **A missed pick is made at random by the commish's phone** once the 2-minute clock runs out, and it goes in the league log. GitHub's jobs can't run every 2 minutes, and letting the next player's phone make it would let that player steer it. Until it is made, the late player can still pick. Commish tools also has "Pick at random for…" for when the commish's phone is not on the draft.
76. **Each pick's clock starts on the server's time,** and every phone counts down from it.
77. **Anyone removed from the league after the order was drawn is skipped** when the rival picks start.
78. **Dares wait until every rival pick is in.**
79. **The schedule is built by the hourly season job once the commish finishes the draft,** and the season goes active then. The Draft screen shows Week 1 as soon as the picks are in, worked out by the same engine.
80. **The scheduled group-play weeks get their modes from the group-play vote** (calls 204 to 206). Rumble and Drop Shot weeks are 1v1s that use the next round-robin pairing; the other modes have their own formats.

**The draft, part 3: dares** (new on 2026-11-25, not yet reviewed by the commish)

81. **A dare is up to 80 characters,** and a goal up to 60.
82. **Dares open at the live draft's dares step** and, like goals, can be added or re-worded until the votes close. A dare vetoed by more than half the league stays off the Wheel.
83. **The 8 starter dares are kept in the app's engine, not the database,** so every league has them from the start with nothing to load. A way for the commish to change them comes with moderation.

**Feed, part 1: the wall** (new on 2026-11-25, not yet reviewed by the commish)

84. **Reactions sit on the post itself,** one set per player, instead of a document for each reaction. The wall's one live listener then carries every count, which keeps reads low on the free plan.
85. **A taunt keeps `{name}` as written,** and each phone fills in the opponent's current name, so a renamed player still reads right.
86. **Taunts go to this week's opponent, and a quick-chat line sends on one tap.** Before kickoff that is your Week 1 rival. In a bye week against The House, taunts wait.
87. **Taking a post down blanks its words for good,** and it leaves the wall. The commish's take-downs go in the league log.
88. **Posts and comments are up to 280 characters.** Up to 10 saved taunts of up to 120 characters each, kept on your profile so they follow you to a new phone.
89. **Comments go on brags; taunts and quick chat take reactions only,** as SCOPE.md's table lists them.
90. **The wall shows the newest 50 posts,** live. Older posts stay in the database, and paging back through them can come later.

**Feed, part 2: the live feed** (new on 2026-11-25, not yet reviewed by the commish)

91. **Each phone builds the live feed from the league's own data,** rather than a job writing feed entries: the newest 20 check-ins, 20 power-ups and 10 commish fixes, and each week's results. It moves the moment anything happens, as SCOPE.md asks, and costs about 50 reads to open. Badges, rank-ups and recaps join it in Phase 2.
92. **Revealed Demolitions come from the hourly weekly job.** It already loads every player's week for settlement, so it keeps each Demolition's outcome on the week at no extra cost, and a reveal shows in the feed within the hour after noon. The target still sees it on Today at noon. Working it out on every phone instead would cost each one dozens of reads.
93. **A check-in is the first log of a day;** changing it later doesn't post again. A moved rest day doesn't post.
94. **The feed calls every fix "the commish",** even when the co-commish made it. The league log has who.

**Receipts** (new on 2026-11-25, not yet reviewed by the commish)

95. **A receipt's outcome is worked out from the clock, not written by a job.** It is proven, backed down from, still open, or failed once the deadline passes. Every phone and the weekly job count a failed one (voided, −1) the moment the deadline passes, with nothing to run.
96. **Backed-down and failed receipts count like the commish's fixes** in every score. Today words them as receipts, not as the commish.
97. **The deadline comes from the calendar of the day asked about.** Asked before 6 pm that day, proof is due by its end. Asked after 6 pm, or the next morning before the noon lock, it is due by the end of the next day.
98. **The 3 requests a week count by the week of the day asked about.**
99. **Receipts are offered on Match for your opponent, and on anyone's day from League:** tap a name in the standings, or in the list of everyone before the standings start. Today and yesterday until noon, as SCOPE.md says.
100. **Proof photos are shrunk on the phone** to a JPEG of up to 300 KB: at most 1600 pixels on the long side, smaller if it still doesn't fit.
101. **Ruling R6 on the phone:** while a screen-time receipt is open, Today keeps that day reachable and its screen time editable, even after the lock. Only the number can change.
102. **Receipts show in the live feed** when asked, and again when proven, backed down from, or left past the deadline.

**The Wheel of Shame, part 1** (new on 2026-11-25, not yet reviewed by the commish)

103. **The weekly job draws each Wheel spin when the week goes final,** with real randomness, and seals the result. Nobody can read it before the spinner taps Spin, the commish and the spinner included. Then every phone shows the wheel landing on it.
104. **Tied lowest scorers each get their own draw** (SCOPE.md: "tied players all spin").
105. **The spinner's Today has a card for the spin,** and Feed has a banner for everyone while the dares are due.
106. **The wheel is drawn for this app:** one slice per dare in team blue and orange, a gold pointer, and a 5-second spin that turns the whole disc. With Reduce Motion on, it lands at once.

**The Wheel of Shame, part 2** (new on 2026-11-25, not yet reviewed by the commish)

107. **Dare proof works like receipts:** a photo of up to 300 KB, in the same save that marks the spin proven, before the Sunday deadline. Dare photos are deleted after 14 days too.
108. **The proof vote uses the draft's majority** (provisional, "Still open" item 1): "Doesn't count" needs more than half of everyone but the spinner. A vote is settled as soon as the outcome can't change, or else when the 24 hours close.
109. **A new spin after "doesn't count" comes from the hourly weekly job,** within the hour, sealed like the first, with its own deadline: the Sunday after that draw.
110. **Each dodged dare takes 3 Season Points off in the standings.** It is worked out from the clock, like a receipt, and shows within the hour after the deadline. The "Dare Dodger" sticker goes on the car with it (call 188).
111. **Tiebreak coins are sealed from their own player too.** Before this, the sealed-item rule let a player read their own coin's number.

**Commish tools, part 3** (new on 2026-11-25, not yet reviewed by the commish)

112. **Unlocking a final week hands it back to the weekly job,** which counts it again with any late fixes within the hour and makes it final again. The commish's phone doesn't recount it.
113. **A dare taken off the Wheel stays out of future draws;** a wheel already drawn keeps its slices. The draft's results say it was taken off.

**The demo league** (new on 2026-11-25, not yet reviewed by the commish)

114. **The demo league is a league of its own, marked as a demo,** made and deleted with a button on GitHub ("Demo league"). The delete job refuses any league not marked as a demo, so it can never remove a real one.
115. **Open the demo on a computer,** so the phone stays in the real league. A phone holds one league at a time.
116. **The made-up players don't play on.** After it's made, the hourly jobs keep its calendar, results and Wheel going, but nobody logs for them.

**Keeping the schedules running** (new on 2026-11-25, not yet reviewed by the commish)

117. **A monthly keepalive keeps the schedules running.** GitHub pauses scheduled jobs in a public repo after 60 days with no activity, which a quiet season could reach. Once a month a job records the date in `.github/keepalive` and pushes it with its own token, which starts no other workflow.
**Commish tools, part 4** (new on 2026-11-25, not yet reviewed by the commish)

118. **Starter dares come off the Wheel by their place in the list,** and can be put back. The next draw leaves them out; a wheel already drawn keeps its slices.
119. **"With my approval" is a third joining setting,** beside Open and Closed. A new player types the code and a name as usual. Instead of joining, the phone asks the commish and waits.
120. **The waiting phone remembers it asked,** so the app can be closed. Once the commish lets them in, the phone joins on its own and shows the recovery key, as a normal join does. A player turned away is told so and can start over.
121. **Only the commish and the asking phone can see a request,** and each answer goes in the league log. The request is deleted once the player is in, or when they take it back.
122. **Letting someone in still needs room:** a full league (12 players) or a closed one lets nobody in, and Let in stays off while the league is closed.
123. **Settling a week from the app posts provisional results.** The commish's phone reads what the weekly job reads and counts the week with the same engine code. Only the job makes a week final: when it runs, it counts the week again, and its numbers replace the phone's.
124. **The standings and the Wheel still wait for the job.** The standings' last tiebreaker is a sealed coin nobody can read, and a Wheel draw needs the job's own randomness, so both follow when the job next runs.
125. **A week shows as "Waiting on the weekly job" once its Sunday locks with no results,** by the calendar the security rules read. The job runs every hour, so this is for when GitHub is late or down.

**The fast test league** (new on 2026-11-25, not yet reviewed by the commish)

126. **The fast test league is a demo league of its own,** made by the "Fast test week" button on GitHub, with the commish and three made-up players. Its days last 8 minutes unless set otherwise, so Week 1 plays out in about an hour. The run goes on until the Wheel's dare can be proven and voted on, about 100 minutes in all.
127. **Only a demo league can run fast.** The fast clock is kept on the season, and the calendar job, the weekly job and the run itself ignore it in any league not marked as a demo. The commish's season settings can't set it, so it can never be switched on for a real league.
128. **Every time keeps its place within the day:** 6 pm is three quarters through a fast day, and the noon lock comes half a day after it ends. The security rules read times only from the calendar, so they needed no change.
129. **The made-up players play to a pattern.** Each logs at their own time of day. One sets a Demolition on the commish's Wednesday, one sets Aerial on Thursday, and one uses Full Boost on Friday. The commish's opponent taunts once, and asks for receipts on a goal the commish claims on Wednesday. A made-up spinner spins and proves their dare, and the made-up players vote that any proof counts.
130. **During a fast test week, the weekly job runs every 2 minutes for that league,** and the made-up players take a turn every 30 seconds. A whole run reads about 15,000 documents, well inside the free 50,000 a day.
131. **Watch it on a computer, like the demo.** Today says it is a fast test league. Proof votes still stay open 24 real hours, but the made-up players vote at once, so a vote is settled in minutes.

**Backups** (new on 2026-11-25, not yet reviewed by the commish)

132. **Backups run every night from the public repo,** and commit to the private backups repo with a token kept in GitHub Secrets, so they use no private-repo minutes. The private repo's name is a secret too, because it names the account.
133. **Each collection is one file, one document per line,** so a night's commit holds only what changed, and the repo's history is the list of dates to restore from. A night with no changes makes no commit.
134. **Proof photos are left out of backups.** They are deleted after 14 days anyway, and would make every backup large.
135. **A restore puts the database back as that morning's backup found it:** everything in the backup is written back, and anything it doesn't have is deleted, except proof photos. It can be limited to one league, and it needs the word "restore" typed in.
136. **Timestamps keep every nanosecond,** so a restored day still compares equal with itself in the security rules (for example `firstAt`, which a day keeps for good).

**Alerts, part 1: on the phone** (new on 2026-11-25, not yet reviewed by the commish)

137. **Alerts are turned on with a tap,** as an iPhone requires: in Profile, or right after saving the recovery key. Each of the 7 kinds can be switched off (Daily, Matchup, Power-ups, Social, Receipts, Progress and League), and quiet hours default to 11 pm to 8 am in league time.
138. **A phone signs up for alerts only as the player its claim holds,** so alerts never follow someone else, and a signed-out phone can't sign up again until it's back in.
139. **The push token is fetched again on every open,** and saved if it changed, so a lapsed one is replaced (SCOPE.md, "Push notifications").
140. **One service worker does two jobs:** it keeps the app's files on the phone, so the app opens with no signal once it has been opened before, and it shows alerts. A tap on an alert opens the app at its screen.
141. **Alerts wait on one thing from the commish: the Cloud Messaging web push key.** Until it's in the app, Profile says alerts aren't switched on yet. The key is public by design, like the rest of the app's Firebase settings, so it can be pasted into the chat.

**Alerts, part 2: sending them** (new on 2026-11-25, not yet reviewed by the commish)

142. **A job works out and sends alerts every 10 minutes,** from what happened or came round since its last run, so alerts arrive within about 10 minutes, as SCOPE.md says. A quiet run reads about a dozen documents.
143. **The alerts built so far:** log your day (9 pm); last call, Full Boost still unused and Rule One in hand (11 am, about yesterday); this week's rest day (Monday 9 am); last chance for Aerial (Saturday 8 pm); a taunt or quick-chat line aimed at you; receipts asked of you, and again an hour before they're due; docks; Demolitions as their day locks; the week's result; draft day; a Wheel spin to watch, and a dare proof to vote on.
144. **Badges, rank, Rumble items, group play and the offseason alerts come with Phases 2 and 3.** "Your opponent passed you", "close finish" and bundled reactions and comments were added right after (calls 149 to 152).
145. **Quiet hours hold alerts, and they arrive as one push when quiet hours end,** leaving out any that are no use by then, like "log your day" once the day has locked.
146. **A week's result carries the recap:** "Week 3: you won. 14–9 against Maya. MVP: Maya." One push, not two, under Matchup.
147. **A phone signed out by a new key gets nothing, and is taken off alerts;** so is a phone whose push token no longer works.
148. **The job's memory between runs,** when it last ran and the alerts it is holding, is kept where no phone can read it.

**Alerts, part 3: the matchup and the wall** (new on 2026-11-25, not yet reviewed by the commish)

149. **"Your opponent passed you" means an overtake:** you led, and now you trail. Going from level to behind doesn't count, or the first log of every week would set it off. The job works out live scores only for matchups something touched since its last run: a log, a dock or a Demolition.
150. **"Close finish" is checked at 6 pm on Saturday and again on Sunday,** within 3 points, and goes to both players at most once a week.
151. **Reactions and comments are bundled once an hour:** each author hears one count of what others added to their posts, like "3 reactions and 1 comment", and a newer count replaces the last one on the phone.
152. **A reaction or a comment stamps its post with the server time,** so the job finds new activity with one look instead of reading every post. A stamp can't say anything but "now", and a reaction has to change something.

**Phase 2: ranks** (new on 2026-11-25, not yet reviewed by the commish)

153. **Each week counts as its share of the most its season's par allowed,** so rank history carries across seasons fairly even if the par changes. Within one par, this is exactly SCOPE.md's average of weekly points.
154. **A week that is unlocked and counted again replaces its old entry** in each player's rank history, and the ranks after it are worked out again.
155. **The rank-up scene plays as the app opens, for a change from a rank this phone has shown before.** A phone's first rank arrives quietly in Profile, so a new phone never replays old changes, and a rank that changes while the app is open waits for the next open. The phone waits for the server's answer, not its own older copy, before it decides.
156. **In a rank up, your car boosts through the old badge, which shatters into the new one** (SCOPE.md, "Rank-up animation"). A rank down sinks the old badge instead, with no car.
157. **The rank badges are drawn for this app:** a rounded hexagon in each tier's metal, with one to three chevrons, a gem or a star that grows with the tier.

**Phase 2: badges** (new on 2026-11-25, not yet reviewed by the commish). Badges don't change any score; these are the readings that needed a call.

158. **Badges are checked whenever a week goes final,** from the whole season so far, and kept for good: a badge is never taken away, even if a week is unlocked and counted again.
159. **Rest days:** a rest day neither counts nor breaks Hat Trick, and Perfect Week and the lane badges (Scholar, Gym Rat, Wild One) need all 6 goal days.
160. **Dry Week needs every day of the week logged,** or a week nobody logged would count. Dry Month is 4 such weeks running, and Designated Driver needs Friday and Saturday both logged with 0 beers.
161. **Clean Sheet: a no-show covered by Rule One is still a no-show.**
162. **"1v1" leaves out weeks against The House:** they neither count nor break Win Streak, and they don't count for First Blood, Sweep or Rivalry King. Clutch counts any week won, The House's included.
163. **Early Bird: the day's first log saved before 9 am that same day,** in league time, 7 days straight.
164. **Giant Killer: beating whoever had the most Season Points going into the week.** Nobody leads before Week 1.
165. **Trash Talker counts taunts and quick-chat lines aimed at someone.** Show-Off and Fan Favorite count each reaction from others (a fire, a skull and a beer are three).
166. **Recovering Addict: the week's average logged screen time lower than the week before, 3 weeks in a row.**
167. **Commish: whoever is the commish (not the co-commish) when a week of a season goes final.** Brewmaster and Sweep are decided once every regular week of the season is final.
168. **Badges from features still to come** (group play, predictions and the playoffs) are listed in Profile with "Comes with…", and earned once those features ship. Payback is earned since rematches shipped (call 191), and the six group-play badges since group play shipped (call 225).
169. **Each new badge, and each rank change, is news in the league feed,** made by the weekly job. The alerts job sends it to its player under Progress.
170. **Profile lists the part each badge unlocks, and the Garage puts it on your car** (calls 171 to 175).

**Phase 2: the Garage** (new on 2026-11-25, not yet reviewed by the commish)

171. **The cars are side views that turn like a card,** drawn for this app in the title screen's style. The turntable shows one side, turns the car edge-on and shows the other, so the 2.5D look needs no 3D drawing. You drag across the stage to spin it (SCOPE.md, "2.5D art"); when you let go it rests on the nearer side, and a tap, or Enter, turns it round. A decal's letters read the right way round from either side. Motion-sensor tilt is left out: SCOPE.md makes it optional, and iPhone asks permission for it.
172. **A new player picks a starter body and paint while joining,** under their name (SCOPE.md, "Join or recover"), and gets the rest of the starter kit with it: no decal, stock wheels, a boost trail in their team color, the stock burst and no topper. A phone waiting for the commish's approval keeps the pick until it joins. The commish, and anyone who joined before the Garage, starts in a cobalt Dart. Your car takes the lettered badge's place on every step of joining and getting back in, since it is your icon now.
173. **The league checks every car, not just the app:** each slot holds a part from the catalog, a starter part for anyone, and a badge's part only once that badge is earned. A rule test tries every part in the engine's catalog, so the rules and the catalog can't drift apart.
174. **Your car in the header is drawn without its boost trail,** so it reads at icon size. Each part's tile in the Garage shows that part on your own car.
175. **The goal-explosion slot's button says "Explosion",** so the seven slots fit four to a row on an iPhone. An explosion plays when you pick it, or with Watch it, and when you win a week (call 177).
176. **Your car is your icon wherever a player shows:** Profile, the Match scoreboard, each post on the wall, the standings, and the week's results, which spotlight the MVP and the Bust with their cars (SCOPE.md, "MVP and Bust"). On Match your car faces your opponent's, which drives on team orange. Lists draw cars without boost trails, so they read at small sizes. The lettered badge from Phase 1 is gone.
177. **Your goal explosion plays the next time you open the app after a week you won goes final:** your car drives onto a stage, the explosion bursts over it, and the score shows. It plays once per week on each phone, before a rank change from the same week. A draw or a loss plays nothing. A phone that joins with weeks already final plays nothing old, but a phone in use before Week 1 does play a Week 1 win.
178. **Each week in a player's rank history also keeps how the matchup ended and the other side's points,** so the phone needs no extra read to know a week was won.

**Phase 2: rivalries** (new on 2026-11-25, not yet reviewed by the commish)

179. **Rivalry records are all-time and 1v1 only:** every final week two players met, across every season (the playoffs too, once they exist, as SCOPE.md says). Weeks against The House don't count. The weekly job works them out again from every final week whenever a week goes final, so a week the commish unlocks and counts again is reflected.
180. **Your nemesis is whoever has beaten you most.** A tie goes to whoever you have the worse record against, then to the one you met last. Nobody is your nemesis until someone has beaten you. The skull shows by their name in the standings and your rivalries in League, and on Match when you face them, with your all-time record against them.
181. **Each player's records are kept on their own profile** (`rivals`), which League and Match already read, instead of the separate `rivalries` collection DATA-MODEL.md first sketched: no extra reads.

**Phase 2: the win meter** (new on 2026-11-25, not yet reviewed by the commish). A forecast, never a score: no point depends on it.

182. **The win meter projects each side's finish:** points so far, plus a recent daily average for each day left, where the open day counts as half a day. The recent average is the last 4 final weeks' points over 7 days each; before a player has a final week, it is this week's average over the days that have locked.
183. **The bar splits on the gap between the projections, against how far the days left can swing it** (about 3 points a day for each player). While a day is left it stays between 3% and 97%, never a sure thing. It says who's favored and by how much, or "Too close to call" between 45% and 55%, and it leaves once no day is left, when the lead says it all.
184. **It sits under the scoreboard on Today,** as SCOPE.md's Today screen lists. Against The House there is no meter.

**Phase 2: pokes** (new on 2026-11-25, not yet reviewed by the commish)

185. **A poke goes to this week's opponent, once a day, any time that day,** and never to The House. The league files it under the day and the poker, so a second one that day is refused, and nobody changes or deletes one.
186. **It arrives as "{name} poked you: You awake?" under Social, within about 10 minutes, and opens Today,** so they can log. It stays between the two of you: it isn't in the feed.
187. **The Poke button is on Match, under your opponent's day,** where you can see whether they have logged.

**Phase 2: stickers** (new on 2026-11-25, not yet reviewed by the commish)

188. **A sticker goes on high up behind the door, at a slight tilt,** and comes off by itself a week later: the time it comes off is kept with it. A dodge puts the Dare Dodger sticker on (a white feather on yellow) for a week from the dare's deadline (SCOPE.md, "Wheel of Shame"); the rematch's "L" is a white L on red. Profile says why your car wears one.

**Phase 2: rematch challenges** (new on 2026-11-25, not yet reviewed by the commish). A rematch never changes a score.

189. **After a final week's loss to a player, the loser can challenge them once,** to a side race in the week right after, by that week's Wednesday. Results go final early Tuesday, so that leaves at least a day and a half, and a late challenge can't wait to see who is ahead. Never against The House.
190. **The challenged player doesn't have to accept:** SCOPE.md has the loser challenge, and nothing to accept. They hear about it at once, under Social.
191. **Most points in the race week wins;** level points means nobody wins. The winner, whichever side, earns the Payback badge (and its decal), and the loser's car wears an L for a week from when the week goes final. A week unlocked and counted again settles its rematches again.
192. **Rematches show in the feed:** the challenge, and the result once the race week is final. Match shows the challenge offer, and the race while it is on.

**Phase 2: the suggestion box** (new on 2026-11-25, not yet reviewed by the commish)

193. **"Suggest an idea" is a small link at the bottom of Profile,** as SCOPE.md has it, and opens the suggestion box: anyone posts an idea of up to 280 characters, the most upvoted come first, then the newest.
194. **Everyone but its author upvotes an idea, once each, and can take the vote back.** The commish tags each idea Planned, Maybe or No, or clears the tag; a tag isn't a change to the game, so it needs no reason in the league log.
195. **An idea's author can take it down, and so can the commish, as on the wall:** that goes in the league log. Nobody edits an idea.

**Phase 2: storylines** (new on 2026-11-25, not yet reviewed by the commish)

196. **A week's recap in the feed carries up to 3 storylines, the biggest news first:** a win streak of 3 or more snapped, the leader beaten (whoever had the most Season Points going in, alone at the top), a win streak reaching 3 or more, a first win after 2 or more losses, a blowout of 20 or more, and a win by a single point. They are worked out on each phone from the season's results, so they need no job. Weeks against The House make no stories, and don't count in streaks.

**Phase 2: the highlight reel** (new on 2026-11-25, not yet reviewed by the commish)

197. **The highlight reel is a picture card drawn on the phone,** 1080 by 1350, the 4:5 shape chats show best: the league and the week, the MVP with their car and points, the week's storylines, and every result, winner first. It uses real names, never "You", since it's for the group chat. Each week's results in the feed have a Highlight reel button.
198. **Share hands the picture to the phone's share sheet.** A phone that can't share pictures shares the same card as words; one that can't share at all saves the picture.

**Phase 2: predictions** (new on 2026-11-25, not yet reviewed by the commish). Predictions never change a score. The readings below are in "Still open" too.

199. **(Changed by ruling R25: picks are now made on the week's own Monday, by 11:59 pm.)** **Picks are for the coming week:** each player picks the winners of next week's 1v1 matchups, in League, until the Sunday before it at 11:59 pm, and can change them until then. Nobody else sees them until the week starts. Matchups with The House aren't picked, and Week 1 has no picks, since the app has no "next week" before the season starts.
200. **A pick is right when the player picked wins;** a draw makes every pick on it wrong. Leaving a matchup unpicked is allowed.
201. **The best record is the most right picks; a tie goes to whoever made fewer picks, and players still level share it.** The week's top picker gets a shoutout in the feed when the week goes final, and the season's best record earns Prophet once every regular week is final.

**Phase 2: the trophy case** (new on 2026-11-25, not yet reviewed by the commish)

202. **The trophy case fills in once a season's last regular week is final,** in League, and keeps every season for good. The playoff trophies, Champion, Finalist and the Whiff Bowl, come with the playoffs in Phase 3.
203. **How each trophy is decided:** Regular-Season Leader is the top of the final standings, tiebreaks and all. Screen Time King is the lowest average screen time over the days it was logged, to the minute, among players who logged it on at least half the season's days, so one good day can't win it. Iron Streak is the longest check-in streak in the season. Demolition Derby, Brewmaster and MVP of the Season go to the most of each, at least one. Prophet is the best predictions record (call 201). A tie shares the trophy, and a trophy nobody qualifies for stays empty that season.

**Phase 3: the group-play vote** (new on 2026-11-25, not yet reviewed by the commish)

204. **The group-play vote is a live step of the draft, between goals and rival picks,** only when the season has group-play weeks. Each player ranks the six modes, and can change their ranking until the commish moves on. Unlike goals, it doesn't stay open 24 hours: the schedule needs it before kickoff.
205. **The vote is counted like a points race:** a ranking gives its first choice 6 points, down to 1 for its last. The top modes fill the group-play weeks in order, the top one first. "The commish breaks ties" is read as the commish's own ranking deciding any tie, then SCOPE.md's order. With more group-play weeks than modes, the order repeats; with no rankings at all, SCOPE.md's order fills them.
206. **The schedule job counts the vote** when it builds the season, so no phone can change the result. The draft shows the leading modes live while the vote is open, and the result after.

**Phase 3: the captains' draft** (new on 2026-11-25, not yet reviewed by the commish)

207. **The captains' draft is a live step after dares, only when Team Week won a slot.** The captains are last season's top two in the final standings who are still here, the leader blue; in Season 1, or when one of them has left, two are drawn at random from the draft order, the first drawn blue.
208. **The picks snake: blue, orange, orange, blue, blue, …,** each on the same 2-minute clock as rival picks, and the commish's phone makes a missed pick at random, logged. With an odd number left to pick, one squad gets the extra player, as SCOPE.md allows.
209. **The squads hold for the season:** every Team Week plays the same blue and orange. If Team Week has a slot but the captains' draft never ran, the squads alternate down the draft order.

**Phase 3: the reveal**

210. **The draft's reveal is the Draft screen once the schedule is built:** the full schedule is in League, and a Season hype card button draws a picture of the season to share, like the highlight reel: the kickoff, the season's length, everyone's car, the group-play weeks and Week 1's matchups, by real names.

**Phase 3: settling group play** (new on 2026-11-25, not yet reviewed by the commish). Scoring readings here are also in "Still open".

211. **A group-play week counts like any week:** your own points plus the mode's bonus. Team Week and 2v2 results count in W–D–L. Bounty and Alley weeks count toward nobody's wins, draws or losses, since nobody faces anyone. Only a 1v1 against a player (a regular week, Rumble or Drop Shot) counts head-to-head, in rivalry records, in streak headlines and in the 1v1 badges.
212. **Team Week and 2v2 sides compare average points per player, then average beers, fewer winning; still level is a draw.** Averages are compared as exact fractions, so 31 points across 3 players is level with 62 across 6. A draw adds no bonus ("Still open" item 5).
213. **The 2v2 draw:** players pair off in a random order, and with an odd count the last three are a trio. With an odd number of duos, one duo of two (never the trio) faces a House duo, which scores the average of everyone else. "Frenemies" pairs each player with their Week 1 rival from the draft; players whose rival was The House, or has left, pair up with each other, and one left over joins a duo as its third.
214. **Bounty targets come in SCOPE.md's three shapes:** goals hit in one lane, or any lane, across the league ("60 Body hits"); a day with no beers league-wide; and a day with everyone under a screen-time limit. A Full Boosted goal counts as a hit, as it does everywhere (call 3). "Under 2 hours" means less than 2 hours, so logging exactly 2 hours breaks it, and so does not logging screen time that day.
215. **Rule One changes points, not what was logged.** A Rule One day's goals still count toward a Bounty, and its beers or screen time can still break one, the way its beers already count for tiebreaks (call 5).
216. **"Targets assume one rest day per player" is read as how a count is sized:** the most a lane can reach is 6 days per player, so 60 Body hits is everything 10 players can do. If the commish sets no target before the week starts, it is 2 goals a day each in any lane, 12 per player.
217. **A missed Bounty:** for a count target, the lowest contributors spin, every tied one; for a day target, everyone who broke it spins. A Bounty that is hit leaves the Wheel to the lowest points, as usual.
218. **Alley race points are the week's points, with 2 off for each goal day with no goals hit, once that day locks.** A rest day or a Rule One day never hits the wall. A tie in the race goes to fewer beers, and players still level share the place and its bonus: two firsts get +5 each, and the next car is third. Everyone tied for last spins.
219. **Drop Shot floors break tile by tile:** a hit cracks a tile and the next hit breaks it, so the tiles broken are half the hits landed, rounded down. Whichever order tiles break in, more hits always means at least as many tiles, so the winner is whoever lands the most hits. Against The House, its day is the average of everyone else's that day, and only a whole point of margin lands a hit.
220. **The 2v2 duos are drawn by the weekly job within the hour after the week starts, Monday at 12:00 am.** Nobody can set a Demolition in that week before the draw, which costs nothing: Monday is safe (ruling R3), so Tuesday's Demolition can still be set all day Monday. Each player may demolish either opponent; a duo facing the House duo has nobody to demolish, like a player facing The House.
221. **Team Week's squads can demolish anyone on the other squad,** as SCOPE.md's kit table says, and the season keeps each group-play week's mode so its calendar days get that mode's power-ups: none in Rumble or the Alley, Aerial and Full Boost in Bounty Week, the full kit otherwise. Each hour the schedule is built before the calendar is written, so a finished draft's weeks get theirs in the same run.
222. **Match shows a group-play week as its mode's live board:** both squads' averages, your duo first, the Bounty's target with a live bar, the Alley's lane with everyone single file, and under a Drop Shot 1v1 both floors. Every number is the engine's, from everyone's logs, the same way the weekly job will settle it. One difference: in group play a Demolition shows on the boards, and on Today, once the weekly job reveals it, within the hour after its day locks; a 1v1's shows at noon, since the phone can look at that one sealed Demolition itself.
223. **Drop Shot's floors count only days that have locked.** Today shows the hits it would land if it ended as it stands, and they land at the lock.
224. **In Team Week and 2v2, Demolition asks who first,** from anyone on the other side, then the day and the goal, as in a 1v1.
225. **The group-play badges go to everyone tied for them:** Rumble Royale to the most points in the league in a Rumble week; Team Player and Dynamic Duo to the winning side; Bounty Hunter to the top contributor to a count target, hit or missed, with at least one hit (a day target is kept or broken, so it has no top contributor); Floor Breaker to the most tiles broken in a Drop Shot week, at least one; Alley Cat to 1st in the Alley.
226. **The commish sets each Bounty Week's target and each 2v2 week's pairing in Commish tools, until the week starts at 12:00 am on its Monday.** Each change goes in the audit log, with the target in words. Left alone, the Bounty is call 216's default and the duos are drawn at random.
227. **At 7 pm the Sunday before a group-play week, everyone gets a Matchup alert about it:** the mode in a line, and their part in it (their squad, how the duos are drawn, the Bounty's target, no power-ups in the Alley).

**Phase 3: Rumble** (new on 2026-11-25, not yet reviewed by the commish). Every reading below is in "Still open" too.

228. **Items are drawn with equal odds, independently for each player and day,** by the weekly job a week before the Rumble week starts, and sealed: each one opens to the whole league when its day starts, by the calendar, and never earlier, not even to its own player. A player facing The House gets no item, since The House plays none.
229. **Items go in the order of operations:** goals first (Boot, then Swap), then screen time and beers (Freeze, Magnet), then points (Tornado, Punch, Spike), after which docks come last as always. So a Punch compares the days after Boot, Swap, Freeze and Magnet, and before any docks.
230. **Swap takes your first missed goal and their first hit goal, in Mind, Body, Wildcard order.** Boot picks a goal; a booted goal scores 0 and counts as missed, so it can't be part of a perfect day, and Swap can't bring it back.
231. **Freeze doubles screen time points as logged, "not logged" (−3) included. Magnet moves the points of your beers onto their day;** your beers still count for the fewer-beers tiebreaks, on your side.
232. **Spike takes 1 from them, and gives you nothing** (Tornado says "add them to yours"; Spike doesn't). **Punch needs your day to beat theirs on points;** a tie does nothing.
233. **"The affected player" of Boot, Spike and Swap is either player whose goals they touch,** so each does nothing when either of you is resting. Tornado, Punch, Freeze and Magnet work on rest days.
234. **Rule One by either player cancels both items that day,** the way it cancels an Aerial and a Demolition.
235. **A no-show or a blank rest day stays a flat −5 or −3:** goal and screen items can't change it, but Tornado, Punch, Spike and Magnet still take points from it, and a Swap still takes a hit from the other player.
236. **A Boot left unpicked at noon does nothing.** Once picked it is final, hidden from the target until the day locks, and only then counts in either phone's score, like a Demolition.
237. **Predictions and the live "passed you" and "close finish" alerts are for 1v1 weeks:** regular weeks, Rumble and Drop Shot. Team Week, 2v2, Bounty and Alley weeks have no matchups to pick, and Picks says so. In a Rumble week the live alerts count the items played, as the phones do.

**Phase 3: the playoffs** (new on 2026-11-25, not yet reviewed by the commish). Scoring readings here are also in "Still open".

238. **Each playoff round is its own period, so its kit is fresh:** `p01` the semifinals, `p02` the final, `p03` sudden death, named like the regular weeks' `w02`. The reset day belongs to the final's period, so the final's Aerial and Demolition can be set on it, before the final starts. Sudden death has no kit: a Full Boost would undo "the first to miss any goal".
239. **Top 2 is always one week:** the final Monday to Saturday and sudden death on Sunday. The 1-week or 2-week setting only changes a top-4 playoff.
240. **The #1 seed's extra Full Boost in the semifinal is a second Full Boost of their own.** Both can be used, even on the same day on two different goals.
241. **With fewer players than playoff seeds, a missing seed is a bye** into the next round.
242. **Seeds are set from the standings as soon as the last regular week posts, at noon on Monday,** and hold even if a late fix changes the order. The semifinals started that midnight, but nothing is lost: Monday is safe (ruling R3), and every log counts once the matchups are set.
243. **A round settles at 6 pm the day after its last day locks,** when its last receipts have closed, and the next round's matchups are set at once, before it starts: on the reset day in a top-4 playoff. Sudden death's day starts before the final's last day locks, so the two finalists play it whether or not it is needed.
244. **The Whiff Bowl** ("Still open" item 8): everyone outside the playoffs, seeded by Season Points, the commish included. With a top 4, round one on the semifinal days pairs best against worst, an odd one out (the best seed) is safe, and each winner is safe; the losers race on the final days, and the fewest points is last, then the most beers, then the lower seed. With a top 2, everyone outside races on the final days. With fewer than two outside, there is no Whiff Bowl.
245. **"Fewer beers in the round" in sudden death counts the final's days and the sudden-death day.** A no-show on the sudden-death day missed every goal.
246. **Playoff results count in rivalry records and the 1v1 badges, as SCOPE.md says, but never in Season Points, ranks, the Bust or the Wheel.**
247. **The champion's name goes on the league banner until the next champion,** with the Champion and Finalist badges and trophies, and the Whiff Bowl trophy for its loser. With no playoffs, the Season Points leader is champion once every regular week is final.
248. **The reset day is everyone's day off: nothing is logged on it, and no round counts it.** Its kit choices are for the final, which starts the next day.
249. **"Proof is due by 6 pm that day" means 6 pm on the day the playoff day locks,** six hours after its noon lock. A receipt for a playoff day can only be asked for before that lock, as on any day.
250. **The #1 seed's second Full Boost is its own button under the first, in the semifinal only.** It can go on any open semifinal day, on any goal not already hit or boosted, and is taken back the same way. Today and the weekly job both count it.
251. **The commish picks the Season Dare in Commish tools, from the pool as it stands:** the starter dares still on the Wheel and the draft's dares that weren't taken off. It can be changed until the playoffs are seeded, then it is fixed. Each pick goes in the audit log.
252. **The Whiff Bowl's loser does the Season Dare through the Wheel,** once the final settles: a Wheel whose only slice is the Season Dare, so its proof, votes and deadline work as for any dare. A dodge still puts the Dare Dodger sticker on their car, but costs no Season Points, because the standings are final by then. If the commish never picked one, the loser spins the usual Wheel.
253. **A holiday event lives on its calendar day,** where every phone and job already reads the day. The commish puts one on a regular-season day, changes it or takes it off until the day starts, with an audit entry; playoff days have none. One event a day. If the calendar is written again, the event stays.
254. **Double Points Day doubles the day's base, the way an Aerial does: negatives too,** so a no-show is −10. **With an Aerial too, the base counts four times.** Demolitions, Rumble's Tornado, Punch and Spike, and docks are not doubled.
255. **Dry Day's +2 is for a logged day with 0 beers,** rest days included. It is part of the base, so an Aerial doubles it. A no-show gets nothing.
256. **On a Holiday Pass, a no-show and a blank rest day score 0.** Every goal still counts as missed, so a Demolition still lands, and docks still count. The day neither grows nor breaks a check-in streak, and it still counts as a no-show for badges like Clean Sheet.
257. **Rule One on an event day still makes the day 0,** as on any day.
258. **The video decision: dare videos stay in the group chat,** because the commish's ruling keeps the app on the free plan, with no Cloud Storage. A dare that says "video" tells its player to post the video in the group chat and upload a still from it as the proof. The vote stays in the app.
259. **A dodged Season Dare says so without Season Points,** on the Wheel and in the feed (call 252).
260. **A season is over when its champion is crowned,** or with no playoffs, when its last regular week goes final. The weekly job marks it finished, and Today shows the offseason in place of the day.
261. **The commish sets the Stay-or-Leave deadline:** 11:59 pm on a day 1 to 29 days out, with an audit entry. It can move until it passes. Everyone is alerted when it is set, and anyone who hasn't answered is reminded a day before.
262. **No answer counts as Stay.** **The commish can't pick Leave:** they hand the role to someone first.
263. **At the deadline, the players who chose Leave come off the roster,** and their phones are signed out. Their car, badges, trophies, rivalry records and history all stay, and the feed says they left. A co-commish who leaves stops being co-commish.
264. **A former player comes back through the commish:** "Bring back" in Commish tools puts them on the roster with a new key, which the commish hands over. Without it, the league couldn't tell a returning player's phone from a stranger's.
265. **The next season can be set up once the deadline has passed, the leavers are off, and every dare of the finished season is done,** so the Whiff Bowl's loser can still prove the Season Dare. The rules refuse a new season while the current one isn't finished. Before this, the new-season form showed during an active season, so a commish could have switched seasons by mistake.
266. **The champion is news in the feed,** with the finalist and the Whiff Bowl's loser.
267. **The playoffs send the same alerts as the regular season:** each round's result, as "Playoffs: you won", Demolition reveals, and "passed you" and "close finish" in the 1v1 rounds. When the champion is crowned, everyone hears who won, the finalist, and who does the Season Dare.
268. **The fast test season (Checkpoint D) has no playoffs.** Its fast calendar has only the regular weeks, and a playoff round settles hours after its last day locks, so its playoffs would have been seeded and never played. With none, the Season Points leader is champion when Week 3 goes final, and the offseason follows, so the whole season, offseason included, can be watched in a few hours.
269. **A player marked as left (R14) is kept out of MVP, the Bust, the Wheel and the playoff bracket, the Whiff Bowl included.** Their no-show weeks would otherwise make them the Bust and the Wheel's spinner every week, letting everyone else off, and could put them last in the Whiff Bowl. Their matchups still count for their opponents, and The House's average still counts their weeks. "Remove from the league" in Commish tools is now "Mark as left", and they appear under Former players, where the commish can bring them back.
270. **The Sunday spin (R15) is made by the alerts job,** which runs every 10 minutes, so it lands within 10 minutes of midnight. The spinner hears the dare and that proof is due by 11:59 pm; everyone else hears the Wheel spun.
271. **App Check is left off.** On the web it needs Google's reCAPTCHA script, loaded from google.com, which breaks the rule that the app loads nothing from another website. The security rules already decide what anyone can read or write, and the web key only works from the app's own address, so App Check would only stop someone using up the free daily allowance: unlikely for a private league. It can be added if that ever happens.

**Calendar**

25. **Daylight saving:** a wall-clock time that happens twice means the first one, and a time the clocks skip lands the same distance past the jump. In Eastern time neither midnight nor noon is ever affected.

## Still open

Nothing. Every reading that was here is now a ruling: R6, R11 to R18.

## Things the commish should know (rules as written, working as written)

1. **(Settled by ruling R34: a logged day now never scores below a blank one.)** ~~The −5 no-show and the −3 "not logged" work as floors. A very bad day scores better unlogged.~~ A blank rest day is still −3 however many beers there were.
2. **A failed receipt on a demolished goal stacks:** the goal is lost, −1 for the receipt, and −2 for the Demolition.
3. **(Settled by ruling R34: logged screen time never scores below −3.)** ~~Not logging screen time (−3) beat honestly logging 7 hours or more at par 3.~~

## Build choices

- **Leagues are created by a setup script, not from the app.** The app's web settings are public by design, so an app that could create leagues would let anyone on the internet fill the database.
- **League codes are 8 characters and recovery keys are TCL-XXXX-XXXX,** both from 32 characters with no 0, O, 1 or I. That is 40 bits each. A code can be looked up only one at a time, never listed.
- **Joining is one atomic save:** the member list, the profile, the key and the device claim are all written together or not at all. The member list is capped at 12.
- **Recovery proves the old key and sets a new one in the same save,** so there is never a moment when both the old phone and the new phone are in.
- **Every key is on file under its own name,** so a new phone that knows only the league code and a recovery key can find which player it is. The entry can be fetched by someone who already knows the key and can never be listed, the same way league codes work. The rules refuse any save that sets a key without filing it, or replaces a key without taking the old one off file.
- **Kit slots are filed by period, not week number.** Week 2 is `w02`. Playoff rounds will get their own tags, so "a fresh kit each round" needs no data change.
- **A Demolition unseals by the clock.** Its reveal time is copied from the calendar's lock and checked by the rules. If a job runs late, nothing stays hidden past the lock.
- **Sealed items sit under the season,** not the league as SCOPE.md's sketch has them. Same protection, shorter names.
- **The commish never edits a player's day.** A dock, void or correction is its own document with a reason, and it cannot be edited or deleted. Undoing one means entering the opposite correction.
- **A day records when it was first logged,** so the Early Bird badge in Phase 2 needs no new data.

- **The hourly jobs read only what can have changed** (2026-11-25), to stay well inside the free 50,000 reads a day. The weekly job reads nothing for a week that hasn't started; mid-week, only the players whose Demolition day has locked; and everyone once Sunday locks. Before this it read every player's days for every unfinished week, every hour: about 30,000 reads a day in a 12-week season. The calendar job keeps a note of the settings it last wrote from, so an unchanged season costs one read an hour instead of one for each of its days.
- **The database library loads in the background while the intro plays.** It is the biggest piece of the app (about 165 kB zipped), so the first screen never waits on it.
- **The app waits 15 seconds for the database, then says there is no answer.** Without that, a save made with no signal would wait forever without a word.
- **The security rules publish themselves.** After every test has passed on main, a job publishes `firebase/firestore.rules` to the league's database. Nobody pastes rules into a console by hand, so the rules that are live are always the rules that were tested.
- **The service account key is handed to one step of one job at a time,** never to the whole workflow, and never to a step that installs packages.
- **The status bar is solid ("black"), not see-through ("black-translucent").** On iOS 26 the see-through one makes iOS add the status bar's height at the bottom too, so the whole app sits too high. Apple's advice in WebKit bug 317153 is to drop it. The status bar now shows the app's navy.
- **The page itself never scrolls.** `html` and `body` are locked, and `#app` is the one thing that scrolls. A drag can't leave the whole screen shifted, and full-screen pages like the title can't move.
- **After the keyboard closes, the page goes back to the top.** iOS can leave a Home Screen app scrolled up after typing.
- **The phone keeps its own copy of the league's data** (Firestore's offline cache), so the app opens and logs with no signal. The server still decides: a save that arrives after the lock is refused.
- **The late-sync warning starts 3 hours before the lock,** when the phone is offline with a save waiting.
- **A week's pairings are stored as a list of pairs, `{ a, b }`,** because the database can't hold a list of lists. `HOUSE` stands for The House.
- **Settlement runs every hour,** not at exactly 12:05 pm and 12:05 am, because GitHub's schedules can run late. Results post within the hour of noon on Monday, and go final within the hour of midnight on Tuesday.
- **The fonts are served by the app,** not fetched from a font website. The first screen waits on nobody else, the app can start with no signal once offline start is built, and no other company sees who opens the app. Both fonts are open (SIL Open Font License).
- **Launch pictures are drawn for a list of screen sizes** (`app/launch-screens.ts`), because iOS only uses a picture that matches the screen exactly. A new iPhone size needs one new row and `npm run icons`. Until then that phone starts on a plain screen and everything else works.
- **The installed app stays upright on Android.** iPhones and iPads decide for themselves and ignore the request.

- **One engine, no build step.** `engine/` is plain TypeScript that the app, the jobs and the tests import as source, so there is one copy of every rule.
- **Whole-number math.** Every score is an integer. Averages (The House, the Bust) are compared as fractions, so two equal values always compare as equal.
- **The engine never reads a clock.** Callers pass the time in. For anything that matters, the caller is the server.
