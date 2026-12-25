// ===== LBRL league settings: the only file you should ever need to edit =====
window.LEAGUE = {
  name: "Laid Back Racing League",
  short: "LBRL",
  tagline: "Race Hard. Win Easy.",
  season: "Season 2",
  // The league Google Sheet ("LBRL Season 2 Tracker"). It must be shared as "Anyone with the link: Viewer".
  sheet: "https://docs.google.com/spreadsheets/d/1Xwd4DW9gyS_k-EvWre8emhAT7d0nc7N5lu8x4nQ3YO4/edit",
  // Tab numbers (gid) inside the sheet. Tabs can be renamed freely; these numbers never change.
  tabs: { rosters: 2, results: 4, schedule: 3, teams: 6, draft: 30 },
  // "S3 Draft" tab (gid 30): Pick, Round, Team, Owner, Driver + a Draft Pool column. Type each pick's driver in Driver.
  // Season history / awards. Columns: Season, Series, Award, Winner (or Driver), Team, Notes.
  // Points at the tracker's "Awards & History" tab for now. To use a separate archive sheet later,
  // paste its link in "sheet" and its tab number in "gid".
  history: { sheet: "", gid: 8 },
  // "LBRL Archive" sheet: past seasons. Standings tab (one row per finishing spot) and Awards tab.
  archive: { sheet: "https://docs.google.com/spreadsheets/d/1JujJ3f2Yn-Z-QNCdFZRNrY50u5O4gnkXtagbNga3Bns/edit", standings: 1, awards: 3 },
  raceTime: "8:00 PM ET",
  qualTime: "7:55 PM ET"
};

// The four series, in the order they race each week.
// docsWeek = last week the Season 2 docs cover (their totals fill in races without full results).
window.SERIES = [
  { key: "Trucks",   slug: "trucks",  name: "Truck Series",   short: "Trucks",   night: "Monday",   color: "#ff7a1a", chase: true, docsWeek: 11 },
  { key: "ARCA",     slug: "arca",    name: "ARCA Series",    short: "ARCA",     night: "Thursday", color: "#19c6b4", chase: false, docsWeek: 11 },
  { key: "O'Reilly", slug: "oreilly", name: "O'Reilly Series", short: "O'Reilly", night: "Friday",   color: "#3fcf5e", chase: true, docsWeek: 10 },
  { key: "Cup",      slug: "cup",     name: "Cup Series",     short: "Cup",      night: "Saturday", color: "#3d8bff", chase: true, docsWeek: 10 }
];

// Teams: logo files live in assets/logos/. Names must match the sheet's Team column.
window.TEAMS = {
  "Meemaw's Motorsports": { slug: "meemaws-motorsports", logo: "assets/logos/meemaws-motorsports.png", color: "#ff9a1f" },
  "Kamikaze Motorsports": { slug: "kamikaze-motorsports", logo: "assets/logos/kamikaze-motorsports.png", color: "#e8202a" },
  "Wake & Bake":          { slug: "wake-and-bake",        logo: "assets/logos/wake-and-bake.png",        color: "#7dff3a" }
};

// Games tab: one entry per game. Each game lives in its own folder under games/, and its image is 16:9.
window.GAMES = [
  { title: "NASKART", url: "games/naskart/", image: "assets/games/naskart.jpg?v=2", label: "Kart racing",
    blurb: "Stock kart thunder with the LBRL field. Pick one of 22 league drivers in their own car and a speed class from 50cc to 200cc, then race seven rivals on eight tracks: a desert canyon, a banked superspeedway, a mountain road, a bayou, a snow pass, a night city, a dirt oval and a beach. Run single races or an eight-race season for the LBRL Cup. Slide to earn boosts, bank up to five, and draft your way to the front.",
    controls: [["Phone", "Thumb slider to steer, with Gas, Brake, E-brake and Boost buttons. Tap the E-brake while steering to drift."],
               ["Keyboard", "Arrows or WASD to drive and brake, Space for the E-brake to drift, Shift to boost, E to use an item, P to pause."]] },
  { title: "Colossus Bridge", url: "games/colossus-bridge/", image: "assets/games/colossus-bridge.jpg?v=2", label: "Crowd shooter",
    blurb: "Hold the bridge against a horde that never stops coming. Shoot the gates to grow your squad, then break open vaults for Gatling guns, air strikes, mech suits and a giant, and take down the boss.",
    controls: [["Phone", "Drag left and right to move your squad. It fires on its own."],
               ["Keyboard", "Left and Right arrows or A and D to move, P to pause."]] },
  { title: "Tupelo Heat", url: "games/tupelo-heat/", image: "assets/games/tupelo-heat.jpg", label: "Open world",
    blurb: "Tupelo, Mississippi, built from survey data and aerial photos: real streets, hills, roofs and trees. Take jobs from the locals, borrow cars, get into shootouts and outrun the police. The people and the crimes are made up. Big download, about 25 MB, so Wi-Fi is best.",
    controls: [["Phone", "Hold it sideways. Left stick to walk or steer, right side to look, with Gas, Brake, Slide and Shoot buttons."],
               ["Keyboard", "WASD to move or drive, mouse to look and shoot, Shift to sprint, Space to jump or handbrake, F for cars, E to talk, M for the map, Esc to pause."]] },
  { title: "Heavy Timber", url: "games/heavy-timber/", image: "assets/games/heavy-timber.jpg?v=2", label: "Deer hunting",
    blurb: "Pick a stand, play the wind and wait for the deer to step out. Real rifles, scopes, bullet drop, scent and calls, with one legendary buck out there bigger than any on record. About a 24 MB download.",
    controls: [["Phone", "Drag to look around. Buttons to scope in, hold your breath, call and fire."],
               ["Keyboard", "Mouse to look and click to fire, E for the scope, Space to hold your breath, F to wait, Q to check the wind, M to stop a deer."]] },
  { title: "Heavy Timber 2D", url: "games/heavy-timber-2d/", image: "assets/games/heavy-timber-2d.jpg?v=3", label: "2D deer hunting",
    blurb: "A side-on hunt in detailed pixel art, with moving light, water reflections and slow-motion hits. Play a ten-hunt season over four stands: river, oak ridge, hayfield and powerline. Pick the stand that suits the wind, fill three tags a morning, and spend your score on rifles and gear. About a 7 MB download to start, plus a few more for each new stand.",
    controls: [["Phone", "Drag anywhere to aim. Buttons to scope in, hold your breath, call and fire."],
               ["Keyboard", "Mouse to aim and click to fire, right-click or E for the scope, Shift to hold your breath, G to call, R to reload, T for gear, M for sound."]] },
  { title: "Fourth & Legacy", url: "games/fourth-and-legacy/", image: "assets/games/fourth-and-legacy.jpg?v=3", label: "Football franchise",
    blurb: "Call the play, take the snap and beat the coverage, then run the front office. Pick one of 32 made-up clubs and handle trades, free agents, the salary cap, training and the draft, season after season.",
    controls: [["Phone", "Hold it sideways. Drag on the left to move, tap a receiver's letter to throw, and use the buttons to juke, spin, truck, dive and tackle."],
               ["Keyboard", "Arrows or WASD to move, Space to snap, juke or tackle, 1 to 5 to throw, J, K, L and I for moves, Q to switch defender, P to pause."]] }
];

// Rookie of the Year scoring (Hunter's rules, 8 Dec 2026). Each race the best-finishing rookie gets `top`,
// the next rookie `drop` less, never below `min`. Bonuses stack on the overall finish.
window.ROOKIE = { top: 10, drop: 1, min: 1, win: 10, top5: 5, top10: 2 };
