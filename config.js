// ===== LBRL league settings: the only file you should ever need to edit =====
window.LEAGUE = {
  name: "Laid Back Racing League",
  short: "LBRL",
  tagline: "Race Hard. Win Easy.",
  season: "Season 2",
  // The league Google Sheet ("LBRL Season 2 Tracker"). It must be shared as "Anyone with the link: Viewer".
  sheet: "https://docs.google.com/spreadsheets/d/1Xwd4DW9gyS_k-EvWre8emhAT7d0nc7N5lu8x4nQ3YO4/edit",
  // Tab numbers (gid) inside the sheet. Tabs can be renamed freely; these numbers never change.
  tabs: { rosters: 2, results: 4, schedule: 3, teams: 6 },
  // Season history / awards. Columns: Season, Series, Award, Winner (or Driver), Team, Notes.
  // Points at the tracker's "Awards & History" tab for now. To use a separate archive sheet later,
  // paste its link in "sheet" and its tab number in "gid".
  history: { sheet: "", gid: 8 },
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
