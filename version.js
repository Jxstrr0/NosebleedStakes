// The game's version, four numbers: Major.Minor.Patch.Build. Raise it in every pull request that players would notice:
// Minor for something new to play, Patch for a tweak or a fix, Build for a republish.
// When it changes on main a GitHub Release is made (publish-release.yml), longlight.games shows the new number, and a game
// that's been left open offers to load the new one (site/update.js). Two pull requests with the same number: the later one takes the next.
export const VERSION = '0.9.0.0';
export const LIVE_HOST = 'nbs.longlight.games'; // the only place anything in site/ talks to longlight.games
