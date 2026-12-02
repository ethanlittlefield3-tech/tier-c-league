// Written by npm run checkpoint:a from the engine's rule tests. Not edited by hand.

export interface RuleGroup {
  title: string;
  rules: string[];
}

export const RULEBOOK: readonly RuleGroup[] = [
  {
    "title": "Daily points",
    "rules": [
      "Each goal hit is worth +1",
      "Screen time scores par minus one point for each full hour (the par 3 scale), and never below -3, what not logging it costs",
      "Par can be set from 1 to 6, and it shifts the whole scale",
      "Each beer costs 1 point, down to the floor of a no-show",
      "Screen time not logged costs 3 in place of the scale, at any par",
      "Nothing logged all day is a no-show worth -5",
      "Logging anything is showing up: one beer and nothing else is -4, not -5",
      "The best normal day at par 3 is +6",
      "Entries outside the allowed ranges are invalid: beers 0 to 30, screen time 0 to 1,440 minutes in 15-minute steps, par 1 to 6"
    ]
  },
  {
    "title": "Rest day",
    "rules": [
      "Goals take the day off and score 0, even if they are tapped",
      "Screen time and beers still count, so the best rest day is +3 at par 3, and a logged one never goes below -3",
      "Logging nothing on a rest day counts as screen time not logged: -3, not a -5 no-show",
      "Full Boost has nothing to fix on a rest day",
      "Aerial on a rest day doubles only screen time and beers",
      "Rule One still works on a rest day"
    ]
  },
  {
    "title": "Rest day: moving it",
    "rules": [
      "The rest day is Sunday unless you move it",
      "It can move to another day of the same week while both days are still ahead",
      "It can't move onto a day that has already started",
      "It can't move once the rest day itself has started, so it can't rescue a bad day",
      "There is no limit on how many times it moves, while both days are still ahead",
      "It stays inside its own week",
      "Next week's rest day can be set early, including onto next Monday",
      "Only this week and next week can be set, nothing further ahead",
      "Week 1's rest day can be set any time before kickoff",
      "There are no rest days outside the regular season"
    ]
  },
  {
    "title": "Order of operations",
    "rules": [
      "Rule One makes the day score 0 no matter what happened",
      "Rule One cancels an Aerial and a Demolition played on that day",
      "Penalties survive Rule One: a failed receipt and a commish dock still cost their points",
      "On a no-show every goal counts as missed, so a Demolition lands: -5 and -2",
      "Aerial doubles the base, negatives too",
      "Demolition comes after Aerial and is never doubled",
      "Docks come last and are never doubled",
      "A commish correction can add points back, also after the doubling",
      "Everything at once: an Aerial no-show (-10), a Demolition (-2) and a dock (-1) make -13"
    ]
  },
  {
    "title": "Weekly kit: Demolition",
    "rules": [
      "Landed: the targeted goal was missed, so they lose 2",
      "Missed: the targeted goal was hit, so nothing happens",
      "Blocked: Full Boost on the targeted goal",
      "A Full Boost on a different goal does not block it",
      "Fizzled: the target moved their rest day onto that day",
      "It only ever costs the 2 points: screen time and beers are untouched",
      "Two Demolitions on one day each cost 2 when both land (Team Week and 2v2)"
    ]
  },
  {
    "title": "Weekly kit: Full Boost",
    "rules": [
      "One goal you missed that day counts as hit",
      "It fixes one goal only",
      "On a goal you hit anyway it changes nothing",
      "In the playoffs the #1 seed's extra Full Boost counts too, even on the same day as the first",
      "Using it counts as showing up, so the day is not a no-show"
    ]
  },
  {
    "title": "Weekly kit: timing",
    "rules": [
      "Aerial must be set before the target day starts",
      "Aerial can be cancelled until the target day starts, and not after",
      "Demolition must be set before the target day starts",
      "Demolition can't be aimed at the opponent's rest day",
      "Demolition needs a real opponent: nothing to aim at in a bye week against The House",
      "Kits refill Monday at 12:00 am, so Monday can never be an Aerial or Demolition day",
      "Tuesday is the first day either one can hit, set on Monday",
      "Full Boost can be used from the start of the day until 12:00 pm the next day",
      "Sunday's Full Boost can still be used on Monday morning, until Sunday locks at noon",
      "Full Boost has nothing to fix on a rest day",
      "The kit works on regular-season days only (playoff kits arrive with the playoffs build)"
    ]
  },
  {
    "title": "Rule One",
    "rules": [
      "A season gets one Rule One per 4 weeks, rounded up",
      "They are issued at the start of Weeks 1, 5 and 9, as far as the season runs",
      "You hold nothing before kickoff, 1 from Week 1 and 2 from Week 5 in a 6-week season",
      "Unused Rule Ones carry to the end of the season",
      "Declare it by 12:00 pm the next day",
      "It can't be declared before the day starts",
      "You can't declare one you don't hold",
      "The Rule One that arrives at the start of Week 5 can cover Week 4's Sunday until Monday noon",
      "Rule One works in the regular season only"
    ]
  },
  {
    "title": "Receipts: asking for them",
    "rules": [
      "Anyone can ask for receipts on a square someone else logged",
      "A request is allowed until that day locks at noon the next day",
      "With the day's own start and lock from its calendar, as in the fast test league, those times decide instead",
      "Each player gets 3 requests a week",
      "Only a claim can be challenged: a goal marked hit, or logged screen time",
      "On a rest day, receipts cover screen time only",
      "One request per square per day is enough: a second one is refused",
      "You can't ask yourself for receipts"
    ]
  },
  {
    "title": "Receipts: how a request ends",
    "rules": [
      "Proof uploaded before the deadline settles it",
      "Until the deadline, a request with no answer is still pending and costs nothing",
      "No proof by the deadline: the square is voided and the player loses 1 more point",
      "Backing down before the deadline is free: the square stops counting and no point is lost",
      "Proof or a back-down that arrives after the deadline is too late",
      "A player's receipts become fixes to their days, the same shape as the commish's: free when backed down, 1 point when failed, nothing while open or proven"
    ]
  },
  {
    "title": "Receipts: the proof deadline",
    "rules": [
      "Proof is due by 11:59 pm the day of the request",
      "A request at 6 pm or later gets until 11:59 pm the next day",
      "Every receipt window for a week has closed by the time results go final on Tuesday 12:00 am"
    ]
  },
  {
    "title": "Receipts: what a voided square does to the day",
    "rules": [
      "A voided goal counts as missed",
      "Voided screen time counts as not logged: -3",
      "A failed receipt voids the square and costs 1 more point",
      "Lying does not pay: a false \"under 1 hour\" ends lower than honestly logging 5 hours",
      "Backing down is free: the square stops counting, with no extra point lost",
      "A voided goal counts as missed for a Demolition too, so it lands",
      "A Full Boost can still cover a voided goal, but the lost point stays lost"
    ]
  },
  {
    "title": "Matchups and Season Points",
    "rules": [
      "A week's points are the sum of its seven days",
      "Beers logged on a Rule One day still count toward the beers tiebreak",
      "Most points wins the 1v1",
      "A tie on points goes to the player with fewer beers",
      "Still tied after beers is a draw",
      "Season Points are your own points plus 5 for a win, 2 for a draw and 0 for a loss",
      "Your own points always count: a losing week adds them, and a negative week subtracts",
      "The House scores that week's league average, without the bye player",
      "The House average is never rounded",
      "Beating The House earns the +5, like any other 1v1",
      "Level with The House on points, fewer beers than the league average wins, and the same is a draw",
      "With an even count nobody plays The House"
    ]
  },
  {
    "title": "Schedule",
    "rules": [
      "Week 1 is exactly the rival picks from the draft",
      "Everyone plays exactly once every week, for 2 to 12 players",
      "Everyone meets everyone else once before any repeat",
      "After a full round-robin the cycle starts over from the Week 1 matchups",
      "Two players face each other every week",
      "With an odd count, the last player picked faces The House in Week 1",
      "With an odd count, one player a week faces The House, and everyone gets that bye once per cycle",
      "Group-play weeks are reserved: Team Week, 2v2, Bounty Week and Alley pause the round-robin",
      "Rumble and Drop Shot are 1v1 modes, so they use the next round-robin pairing",
      "Week 1 can never be a group-play week",
      "Rival picks that leave someone out, use someone twice or misuse The House are refused"
    ]
  },
  {
    "title": "Standings",
    "rules": [
      "Standings rank by Season Points, most first",
      "Tied on Season Points: head-to-head decides first",
      "Head-to-head counts every meeting between the tied players",
      "Head-to-head level or never played: fewer beers decides",
      "Still tied: more perfect days decides",
      "Still tied: the sealed coin flip decides",
      "A game against a player outside the tie never counts as head-to-head",
      "A three-way tie uses the results among the three",
      "When a tiebreaker separates some of a group, whoever is still level starts again from head-to-head",
      "Ranks always run 1, 2, 3 with no shared places"
    ]
  },
  {
    "title": "Weekly awards",
    "rules": [
      "MVP is the most points that week",
      "An MVP tie goes to fewer beers",
      "Level on points and beers, the MVP is shared",
      "In Weeks 1 and 2 the Bust is the lowest score",
      "From Week 3 the Bust is the biggest drop below your own average",
      "The Bust is not always the lowest score: a strong player having an off week can take it",
      "The average covers your last 4 weeks only",
      "Until 4 weeks exist, the average uses the weeks you have",
      "If nobody dropped below their own average, there is no Bust that week",
      "Equal drops share the Bust, even when the averages are awkward fractions",
      "A Bust tie goes to more beers, the mirror of the MVP tiebreak",
      "The Wheel spinner is the lowest points that week",
      "Players tied for the lowest points all spin"
    ]
  },
  {
    "title": "Check-in streaks",
    "rules": [
      "A check-in streak counts days in a row with something logged",
      "A no-show breaks the streak",
      "A rest day never breaks a streak: left blank, it is simply skipped",
      "Logging on a rest day adds to the streak",
      "A no-show covered by Rule One does not break the streak",
      "A streak carries over from earlier weeks"
    ]
  },
  {
    "title": "Perfect days",
    "rules": [
      "A perfect day is all 3 goals hit, screen time scored 0 or better, and 0 beers",
      "Screen time scored below 0 is not perfect",
      "Screen time not logged is not perfect",
      "One beer breaks it",
      "One missed goal breaks it",
      "A goal covered by Full Boost counts as hit, so the day can still be perfect",
      "A voided square breaks it",
      "A rest day is never a perfect day",
      "A Rule One day is never a perfect day"
    ]
  },
  {
    "title": "Perfect-day streaks",
    "rules": [
      "Perfect days in a row count up, and rest days are skipped",
      "Any other day that is not perfect ends the run"
    ]
  },
  {
    "title": "Logging never costs more than logging nothing",
    "rules": [
      "Logged screen time never scores below -3, the price of not logging it: 7 hours at par 3 is -3, not -4",
      "A logged day never scores below a no-show: 8 hours of screen time and 6 beers is -5, not -9",
      "A logged rest day never scores below a blank rest day: -3",
      "On a Holiday Pass day, a logged day never scores below a blank one, which scores 0 that day",
      "Days above the floor score as before: 5 hours and 2 beers with one goal is -3",
      "An Aerial doubles a floored day, as it doubles a no-show, and a Demolition and docks still come after",
      "The day says how much the floor saved"
    ]
  },
  {
    "title": "Players who join after the schedule is made",
    "rules": [
      "With an odd count, the newcomer takes The House's seat: whoever would have faced The House faces them, and every other matchup stays",
      "Everyone still plays exactly once a week once a newcomer is in, whatever the count",
      "With an even count, the newcomer and The House join the circle, and the weeks to come start where they repeat the fewest meetings already played",
      "Nobody new, nothing changes"
    ]
  },
  {
    "title": "A player added to a week after it started",
    "rules": [
      "Each day that had locked before they were added scores The House's points that day: everyone else's average, with their average beers",
      "Days still open when they were added are their own: nothing logged is a no-show, as for anyone",
      "A day they logged anyway is theirs, whatever the average",
      "A stand-in day isn't a no-show or a check-in, and the week adds it up like any day",
      "Whoever faces The House is left out of the average, as they are from The House's own",
      "In the Alley a stand-in day never hits the wall, and in Bounty Week it adds nothing and breaks nothing"
    ]
  },
  {
    "title": "A player added to the week under way, when the week settles",
    "rules": [
      "In a 1v1, Monday and Tuesday score The House's points: the average of everyone else's day, leaving out whoever faces The House",
      "A day they logged before they were added counts as theirs",
      "In Team Week, the squads compare averages with the stand-in days in"
    ]
  },
  {
    "title": "A player's week, day by day",
    "rules": [
      "Days that have not started have no score yet; open days score live; locked days are final",
      "Each logged day scores as the engine scores it, and the week adds them up with the beers",
      "Aerial, Full Boost, Rule One and a moved rest day count on their own days",
      "The #1 seed's extra Full Boost in the semifinal is its own play, and counts on its day",
      "A Demolition counts only once its day has locked",
      "Commish docks and voids land on their day",
      "Marks today",
      "Marks the day it is told is today, as the fast test league tells it"
    ]
  },
  {
    "title": "A Rumble week",
    "rules": [
      "Each day plays both players' items against each other",
      "A Boot counts once its day locks: until then nobody's score shows it",
      "The week settles as a 1v1 with the items played, and the player facing The House plays no items"
    ]
  },
  {
    "title": "A season's dares, before the next season starts",
    "rules": [
      "A dare still waiting for its spin, its proof or its vote is open; one counted or dodged is settled",
      "A dare voted down is open until its new spin is settled; the old one doesn't count again"
    ]
  },
  {
    "title": "A spin nobody taps",
    "rules": [
      "The Wheel spins itself at midnight when its deadline's Sunday starts; proof is still due by the end of that Sunday"
    ]
  },
  {
    "title": "A week's odds",
    "rules": [
      "A week's odds come from each player's final weeks before the one just played, since that one is final only on the Tuesday",
      "They are the win meter at kickoff: nothing scored yet, a whole week left, each side's recent daily average",
      "With nothing final to go on, a week is even"
    ]
  },
  {
    "title": "Badge progress: how close a player is to a badge they have yet to earn",
    "rules": [
      "Streak badges count the run still going: Iron Streak and Century the check-ins, Hat Trick the perfect days, Early Bird the early logs, Ghost the days under an hour",
      "A badge for one whole week counts this week's days so far, and nothing once a day this week has missed it",
      "Counting badges count what you have: Demolitions landed, taunts sent, reactions, seasons played, dares done, wins over one player, MVPs in a season",
      "Badges already earned, and ones that are a single moment (a win by exactly 1, a day under 30 minutes), have no progress to show"
    ]
  },
  {
    "title": "Badges: beers",
    "rules": [
      "Dry Week: 0 beers in a week, with every day logged; Dry Month: 4 such weeks running",
      "Designated Driver: 0 beers on the Friday and Saturday of one weekend",
      "Happy Hour (shame): 10 or more beers in one week; Brewmaster (shame): most beers in a finished season"
    ]
  },
  {
    "title": "Badges: group play",
    "rules": [
      "Rumble Royale: the most points in the league in a Rumble week, every tied player",
      "Team Player and Dynamic Duo: on the winning side of a Team Week or a 2v2",
      "Bounty Hunter: the top contributor to a count target, hit or missed; a day target has no top contributor",
      "Floor Breaker: the most tiles broken in a Drop Shot week, at least one; Alley Cat: 1st in the Alley",
      "A week's group-play feats earn their badges"
    ]
  },
  {
    "title": "Badges: holiday events",
    "rules": [
      "Double Trouble: all three goals in on a Double Points day; it unlocks the Confetti decal",
      "Bone Dry: 0 beers logged on a Dry Day; a Dry Day with nothing logged doesn't count. It unlocks the Cactus topper",
      "Clocked In: logged your day on a Holiday Pass anyway; it unlocks the Beach Umbrella topper"
    ]
  },
  {
    "title": "Badges: lanes and screen time",
    "rules": [
      "Scholar, Gym Rat and Wild One: that lane hit on all 6 goal days of a week",
      "Triple Threat: every lane hit on at least 5 days, 3 weeks running",
      "Ghost: under an hour for 7 straight days; Touch Grass: under 30 minutes in a day; Monk Mode: 0 minutes",
      "Recovering Addict: the weekly average down 3 weeks in a row"
    ]
  },
  {
    "title": "Badges: matchups",
    "rules": [
      "First Blood: the first 1v1 win; a win over The House is not a 1v1",
      "Win Streak: 4 1v1 wins in a row; a week against The House neither counts nor breaks it",
      "Sweep: every 1v1 week of a finished season won",
      "Comeback, Blowout, Photo Finish and Giant Killer go with a win",
      "Rivalry King: 5 all-time wins over the same player"
    ]
  },
  {
    "title": "Badges: power-ups, social and career",
    "rules": [
      "Demolisher: 3 landed; Untouchable: one blocked with Full Boost; Air Mail: an Aerial day of +10",
      "Clutch: won a week in which you used Rule One",
      "Trash Talker: 50 taunts; Show-Off: 10 brags with 3 reactions each; Fan Favorite: 100 reactions",
      "Founding Member, Veteran, MVP Magnet, Bust Collector, Wheel Survivor, Grand Champ and Commish",
      "Finalist: reached a final; Champion: won the season, which a finalist who wins earns too",
      "Badges from features still to come are never earned yet"
    ]
  },
  {
    "title": "Badges: streaks",
    "rules": [
      "Hat Trick: 3 perfect days in a row, with a rest day in between skipped",
      "Perfect Week: a perfect day on all 6 goal days of a week",
      "Iron Streak and Century: 30 and 100 days of check-ins, with skipped days neither growing nor breaking it",
      "Early Bird: logged before 9 am, 7 days straight",
      "Clean Sheet: a week with no no-shows, and screen time logged every day"
    ]
  },
  {
    "title": "Dares done on video",
    "rules": [
      "A dare that says \"video\" is done on video: the video goes in the group chat, and a still from it is the proof the league votes on"
    ]
  },
  {
    "title": "Dares for the Wheel",
    "rules": [
      "The league starts with SCOPE.md's 8 starter dares",
      "A dare is up to 80 characters, and a goal up to 60"
    ]
  },
  {
    "title": "Group play and the standings",
    "rules": [
      "Team Week, 2v2, Bounty and Alley aren't head-to-head games: a tie in Season Points skips to the next tiebreak",
      "Bounty and Alley weeks count toward nobody’s wins, draws or losses",
      "Everyone in the week: the 1v1 pairs, the squads, the duos, or the whole roster"
    ]
  },
  {
    "title": "Group play: 2v2",
    "rules": [
      "The random draw pairs players off in the drawn order, and with an odd count the last three are a trio",
      "Duos are matched in order, and an odd duo out faces a House duo, never the trio",
      "Frenemies pairs each player with their Week 1 rival; whoever faced The House joins the last duo drawn as its third",
      "Players whose rival has left pair up with each other, in the drawn order",
      "Duos compare average points: the winners get 3 each on top of their own points",
      "The House duo scores the average of everyone outside the odd duo"
    ]
  },
  {
    "title": "Group play: Alley",
    "rules": [
      "Race points are your daily points, and a day with no goals hits the wall for 2 more, except your rest day",
      "1st, 2nd and 3rd earn 5, 3 and 1, and Season Points still count real points, not race points",
      "Last place in the race spins the Wheel, even when someone else has fewer points",
      "A tie in the race goes to fewer beers; still level shares the place and its bonus",
      "A Rule One day never hits the wall"
    ]
  },
  {
    "title": "Group play: Bounty Week",
    "rules": [
      "A hits target counts every hit in its lane across the league, Full Boost included, and hitting it gives everyone 3",
      "When the target is hit, the Wheel is the usual one: the lowest points",
      "Missed: nobody gets the bonus, and the lowest contributor spins instead of the lowest points, every tied one",
      "A zero-beer day is broken by anyone who logs a beer that day, and whoever broke it spins",
      "A screen-time day is broken by anyone at or over the limit, or who logs no screen time that day",
      "Rule One changes points, not what was logged: a Rule One day can still break a Bounty",
      "The bar fills live, from what is logged so far",
      "Targets assume one rest day per player: 60 Body hits is the most 10 players can reach",
      "With no target set by the start of the week, the Bounty is 2 goals a day each, any lane, with one rest day",
      "A target reads as plain words: what, how many, and which day",
      "A target names a lane and a count, or a day of the week and, for screen time, a limit"
    ]
  },
  {
    "title": "Group play: Drop Shot",
    "rules": [
      "Each day the higher score lands hits on the other floor equal to the margin, up to 4",
      "Each of the 20 tiles takes 2 hits: cracked, then broken",
      "Most tiles broken wins, then most hits landed, then fewer beers; still level is a draw",
      "Winning more days beats one blowout: the winner gets 5, and both keep their own points",
      "Against The House, the House's day is everyone else's average, and a margin under a whole point lands nothing"
    ]
  },
  {
    "title": "Group play: Team Week",
    "rules": [
      "The squads compare average points per player, so a bigger squad has no edge",
      "Your own points always count: the losing squad keeps its points and gets no bonus",
      "Level on average points goes to the squad with fewer beers per player",
      "Still level is a draw, which adds no bonus",
      "Averages are compared exactly: 31 points across 3 players is level with 62 across 6"
    ]
  },
  {
    "title": "Holiday events: Double Points Day",
    "rules": [
      "Doubles the day's base, negatives too",
      "Stacks with an Aerial: the base counts four times",
      "Demolitions and docks are never doubled",
      "Rule One still makes the day 0"
    ]
  },
  {
    "title": "Holiday events: Dry Day",
    "rules": [
      "A logged day with 0 beers gets +2",
      "Any beer loses the +2, and a no-show never gets it",
      "The +2 is part of the base, so an Aerial doubles it, and a logged rest day gets it too"
    ]
  },
  {
    "title": "Holiday events: Holiday Pass",
    "rules": [
      "A no-show scores 0, not -5, and a blank rest day 0, not -3",
      "A logged day scores as usual, but never below 0, what a blank day scores that day",
      "Every goal still counts as missed on a no-show, so a Demolition lands, and docks still count",
      "A no-show on a Holiday Pass neither grows nor breaks a check-in streak"
    ]
  },
  {
    "title": "Holiday events: on the calendar",
    "rules": [
      "Only the three events count: anything else on a calendar day is no event",
      "A player's week scores each day with its calendar day's event"
    ]
  },
  {
    "title": "Live scores before a day locks",
    "rules": [
      "While a day is open, nothing logged shows 0 so far, not -5",
      "While a day is open, missing screen time shows 0 so far, not -3",
      "Once the day locks, the same entries take the full penalties",
      "A fully logged day shows the same score open or locked"
    ]
  },
  {
    "title": "Predictions",
    "rules": [
      "A pick is one of the two players in a matchup; picking both, or neither, is no pick, and matchups with The House are not picked",
      "A pick is right when the player picked won; a draw makes every pick on it wrong",
      "The best record is the most right picks; a tie goes to fewer picks made, and players still level share it",
      "Nobody is top picker without a single right pick",
      "The week's biggest upset is the win the fewest pickers saw coming: picked by under half of those who picked that matchup",
      "There is no upset when every winner had half or more of the picks, when a matchup was drawn, or when nobody picked",
      "The odds called a matchup when the favorite won; an even matchup, a draw or The House is not counted",
      "A season's record adds up its weeks"
    ]
  },
  {
    "title": "Ranks",
    "rules": [
      "The most a week can score is 41 at par 3: six goal days of +6, a rest day of +3 and the weekly goal's +2",
      "Rank is the average of the last 4 weeks, as a share of that most, in the tiers SCOPE.md lists",
      "Only the last 4 weeks count, and until 4 exist the average uses the weeks there are",
      "A player with no final week yet is unranked",
      "Rank history carries across seasons: each week counts as a share of the most its own season allowed",
      "A rank change is up or down; a first rank counts as up"
    ]
  },
  {
    "title": "Rematch challenges",
    "rules": [
      "After a final week you lost to a player, you can challenge them",
      "Not after a win or a draw, not against The House or a squad, and not before the week is final",
      "Most points in the race week wins the side race; level points means nobody wins"
    ]
  },
  {
    "title": "Rival picks at the draft",
    "rules": [
      "The first player still unpicked, in draft order, picks next",
      "A pick takes both players out of the running, and the rest keep their draft order",
      "You pick someone still unpicked, never yourself",
      "With one player left there is no pick to make: they face The House",
      "Each pick has a 2-minute clock",
      "A missed pick is made at random from the players still unpicked, with a random number the caller supplies",
      "Week 1 is the picks in draft order, with The House for the odd one out",
      "A finished draft's picks make a schedule whose Week 1 is exactly those picks"
    ]
  },
  {
    "title": "Rivalry records",
    "rules": [
      "A rivalry record counts every 1v1 week two players met, across seasons, from each side",
      "Weeks against The House don't count",
      "Team Week, 2v2, Bounty and Alley weeks make no record; Rumble and Drop Shot are 1v1s, so they do",
      "Season 10 comes after season 9, so the last meeting is the latest week"
    ]
  },
  {
    "title": "Rumble items",
    "rules": [
      "There are seven items, one drawn for each player each day",
      "Tornado: take 2 points from your opponent and add them to yours; two Tornadoes cancel out",
      "Punch: if your day beats theirs, they lose 3; a tie or a loss does nothing",
      "Boot: the goal picked scores 0 that day, and their day is no longer perfect",
      "Spike: on your perfect day, they lose 1",
      "Swap: if you missed a goal and they hit one, your first miss becomes a hit and their first hit a miss",
      "Freeze: their screen time points count double, good or bad",
      "Magnet: your beers count against them instead of you; your beers still count for tiebreaks",
      "Boot, Spike and Swap do nothing on a day the player they touch is resting",
      "Rule One by either player cancels both items that day",
      "A no-show stays a flat −5: goal and screen items cannot change it, but points can still be taken",
      "Items go in order: goals first, then screen time and beers, then points, so Punch sees what Magnet did",
      "Docks still come last, and never count toward whose day beats whose"
    ]
  },
  {
    "title": "Season storylines",
    "rules": [
      "A win streak of 3 or more that ends is news: \"Alex's 4-game win streak snapped by Maya\"",
      "So is a streak that reaches 3, and every win after",
      "Beating the player with the most Season Points going in is news; with a tie at the top, nobody leads",
      "A first win after two or more losses is news",
      "So are a blowout of 20 or more, and a win by a single point",
      "A recap carries at most 3 headlines, the biggest news first, and weeks against The House make none",
      "Team Week, 2v2, Bounty and Alley weeks make no headlines, and neither count toward nor break a streak"
    ]
  },
  {
    "title": "Stickers",
    "rules": [
      "A sticker shows until the time it comes off, a week after it went on",
      "Both can show at once, and anything else is ignored"
    ]
  },
  {
    "title": "Telemetry: finished days, from the logs",
    "rules": [
      "A week's rest day is Sunday, unless the player moved it"
    ]
  },
  {
    "title": "Telemetry: you against the league",
    "rules": [
      "Sets each of your numbers against the league's average, with your place: fewer beers and less screen time place higher",
      "Has nothing to compare until a week is in"
    ]
  },
  {
    "title": "Telemetry: your days, as habits",
    "rules": [
      "A finished day's points are scored before any power-up: what you did, not what a power-up made of it",
      "Where the points go, against a best normal day: each missed goal, screen time short of its best, each beer, and days with nothing logged",
      "Names the biggest leak, as points a week, and the weakest lane when it is missed goals",
      "Shows the shape of your week: your average day on each weekday"
    ]
  },
  {
    "title": "Telemetry: your form, the one number",
    "rules": [
      "Form is your rank measure as a score out of 100: your last 4 final weeks against the most each could score",
      "Form never shows below 0 or above 100",
      "This week's pace: your points so far, as a week at that rate, out of 100"
    ]
  },
  {
    "title": "The badge catalog",
    "rules": [
      "There are 54 badges, each unlocking a part, and the starter kit has 3 bodies and 15 paints",
      "A badge adds its parts to the ones a player can use; Champion unlocks four, the gold finish and the podium backdrop among them",
      "The starter kit also has an accent in any of the 15 paints (or none), 4 finishes, 4 boost trail styles and 7 backdrops",
      "An accent can go on any of 5 places, alone or together",
      "Every season a player finishes gives them a decal with its number and year; any ranked player can wear their rank emblem"
    ]
  },
  {
    "title": "The bracket",
    "rules": [
      "Seeds come from Season Points: 1 plays 4 and 2 plays 3; a missing seed is a bye",
      "A semifinal goes to more points, then fewer beers in the round, then the higher seed",
      "The final goes to more points; level points go to sudden death",
      "Sudden death: the first to miss any goal loses; if both hit everything or both miss, the day decides, then fewer beers in the round, then the higher seed"
    ]
  },
  {
    "title": "The bracket, round by round",
    "rules": [
      "Seeding: the top 4 by Season Points play; everyone else is in the Whiff Bowl, and with fewer than 2 outside there is none",
      "Semifinal winners meet in the final, the 1-4 winner first; the Whiff Bowl losers race on the final days",
      "A Whiff Bowl with one loser after its first round is settled then",
      "The final crowns a champion on points, and the Whiff Bowl racer with the fewest points is last; level points go to sudden death",
      "Top 2 is the final from the start, and everyone outside races for \"not last\" on its days"
    ]
  },
  {
    "title": "The captains' draft",
    "rules": [
      "The captains are last season's top two who are still here, the leader blue",
      "In Season 1, two are drawn at random from the draft order, the first drawn blue",
      "Each captain starts alone on their squad, and everyone else is in the pool",
      "The picks snake: blue, orange, orange, blue, blue, …",
      "Only players still in the pool can be picked, and a missed pick takes one of them at random"
    ]
  },
  {
    "title": "The group-play vote",
    "rules": [
      "A ranking names each of the six modes exactly once",
      "Each ranking gives its first choice 6 points, down to 1 for its last, and the most points tops the vote",
      "A tie goes to the commish's own ranking, then to SCOPE.md's order",
      "The top-ranked modes fill the group-play weeks in order, the top one first; with more weeks than modes, the order repeats"
    ]
  },
  {
    "title": "The nemesis tag",
    "rules": [
      "Your nemesis is whoever has beaten you most",
      "A tie goes to whoever you have the worse record against, then to the one you met last",
      "Nobody is your nemesis until someone has beaten you"
    ]
  },
  {
    "title": "The playoff calendar",
    "rules": [
      "One week, top 4: semifinals Monday to Wednesday, a reset Thursday, the final Friday to Sunday, and sudden death the Monday after",
      "Two weeks, top 4: semifinals Monday to Saturday, a reset Sunday, the final Monday to Saturday, and sudden death that Sunday",
      "Top 2: the final only, Monday to Saturday, with sudden death on Sunday; no playoffs means no playoff days",
      "Every playoff day still locks at noon the next day, and each round's kit opens with the round, or on the reset day before it",
      "A season knows its rounds: semifinal and final with four, the final alone with two"
    ]
  },
  {
    "title": "The practice week",
    "rules": [
      "Runs seven days, then its results go final at the end of an eighth: 32 minutes with 4-minute days",
      "Can run before any season exists, or while the season is in setup",
      "Can run after the draft, as long as it ends before the first day of the season starts",
      "Can't run during the draft, or run into a draft that is coming up",
      "Isn't for a season in its offseason",
      "Each practice day lasts 2 to 30 minutes, and it starts some time ahead",
      "Pairs everyone off in the order given, and the odd one out faces The House",
      "Has stand-in goals for anyone the draft has not set goals for: each one doable in a few minutes"
    ]
  },
  {
    "title": "The practice week, in any mode",
    "rules": [
      "Can be a regular 1v1 week or any of the six group-play modes",
      "A 1v1 mode (regular, Rumble, Drop Shot) pairs everyone off, the odd one out against The House",
      "Team Week splits everyone into blue and orange, in the order given, each able to demolish the other side; the bigger squad's last sits out Demolition",
      "2v2, Bounty Week and the Alley list everyone; Bounty Week gets the league-wide target; 2v2's duos are drawn when the week starts"
    ]
  },
  {
    "title": "The season trophy case",
    "rules": [
      "SCOPE.md's ten trophies, all awarded now that the playoffs are built",
      "Regular-Season Leader is the top of the final standings, and Prophet the best predictions record",
      "Screen Time King is the lowest average over the days logged, among players who logged at least half the days",
      "Iron Streak, Demolition Derby, Brewmaster and MVP of the Season go to the most of each, at least one, ties shared",
      "A trophy nobody qualifies for stays empty: no beers means no Brewmaster"
    ]
  },
  {
    "title": "The weekly goal",
    "rules": [
      "A weekly goal ticked done adds +2 to the week; not done, or none set, adds nothing",
      "No power-up touches it: an Aerial doubles its day, never the weekly goal; Rule One zeroes its day, not the +2",
      "It counts in a Rumble week too, for each side",
      "A newcomer's stand-in days don't take the +2 away",
      "It is written from Monday until Monday locks at noon on Tuesday, and ticked done any time until Sunday locks at noon on Monday",
      "Receipts apply: anyone can ask for proof once it is ticked, until Sunday locks; failing voids the +2 and costs 1 more, backing down voids it free",
      "The House's points take in the league's average weekly goal, like any point",
      "The most a week can score takes in the weekly goal: 41 at par 3"
    ]
  },
  {
    "title": "The Wheel of Shame",
    "rules": [
      "The wheel holds every dare from the draft that stands, then starter dares, 16 slices at most",
      "Starters the commish took off are left out of the order, so they never reach the wheel",
      "With no dares from the draft, the wheel is the 8 starters",
      "Proof is due by 11:59 pm on the Sunday after the draw, league time",
      "A dare is waiting to be spun, then spun, then proven, voted on for 24 hours, and either counts or is spun again",
      "No proof by the deadline is a dodge: 3 Season Points off, spun or not"
    ]
  },
  {
    "title": "The Whiff Bowl",
    "rules": [
      "Everyone outside the playoffs is paired best against worst; an odd one out, the best seed, is safe",
      "The last round is a race for \"not last\": the fewest points loses, then the most beers, then the lower seed"
    ]
  },
  {
    "title": "The win meter",
    "rules": [
      "Level on points, with the same recent average, the bar is even",
      "A lead with days to go favors the leader, but never as a sure thing",
      "The same lead counts for more as the days run out",
      "A better recent average can favor the player who trails, with enough days left",
      "Once no day is left, the leader has it all, and a tie on points splits it",
      "Each day to come counts as a whole day left, and the open day as half of one",
      "A recent daily average is the last 4 final weeks' points over 7 days each; until then, this week's pace"
    ]
  },
  {
    "title": "Uneven sides and Demolition",
    "rules": [
      "In an uneven Team Week, the bigger squad throws no more Demolitions than the smaller one has players: its last listed sit out",
      "Even squads: everyone throws one",
      "In 2v2, a trio facing a duo has its last player sit out; a side facing a House duo isn't capped"
    ]
  },
  {
    "title": "Votes on goals and dares",
    "rules": [
      "A veto needs more than half of the players who can vote, not just of the votes cast",
      "Enough vetoes vetoes it at once, however many have still to vote",
      "It is approved as soon as enough have approved that a veto can no longer win",
      "When voting closes without enough vetoes, it is approved",
      "With nobody else to vote, it is approved"
    ]
  }
];
