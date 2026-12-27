"use strict";

function levelReading(value) {
  return value >= 0.001 && value < 10000 ? value.toPrecision(5) : value.toExponential(4);
}

campaignSelector("level-horizon", window.OPH_LEVEL_SCALING, row => "Level " + row.level, row => {
  const cells = row.level < 8 ? Number(row.cells).toLocaleString("en-US") : "20 × 4^" + row.level;
  showForecast("level-vacuum", cells + " homes   ·   conditional vacuum",
    "Radius " + levelReading(row.radiusPlanck) + " Planck lengths",
    "Cosmological constant in Planck units, ΛℓP² = " + levelReading(row.curvaturePlanckSquared) +
    ". In one shared clock interval a region carried along by the growth gains " +
    levelReading(100 * row.fractionalVolumeGrowth) + "% in volume.");
});

const pairedLevels = window.OPH_LEVEL_COMPARISON;
const [nearSource, peerSource] = pairedLevels.distantSeal.receivers;
document.getElementById("level-bound").textContent =
  "No. Each note they need starts at a single home and has to be copied across. Under the same copying rule, " +
  "the earliest it can reach home 0 is page " + nearSource.primalGap +
  " × 2¹⁹⁹, and page " + peerSource.primalGap +
  " × 2¹⁹⁹ for the home that matches home 730. The limit is for checking fresh edges. " +
  "A forecast can come earlier.";
campaignSelector("level-delivery", pairedLevels.levels, row => "Level " + row.level, row => {
  const [source, receiver] = row.readers;
  const first = r => "home " + r.home + " on page " + r.firstVolumeEdition;
  const ready = row.readers.filter(r => r.atDeadline.volume !== null).length;
  showForecast("level-records", "Full agreed volume   ·   " + row.homes.toLocaleString("en-US") + " homes",
    first(source) + "   /   " + first(receiver),
    "By page " + pairedLevels.deadline + ", " + (ready === 2 ? "both readers" : ready === 1 ? "one of the two readers" : "neither reader") + " can check the volume from the measured edges. " +
    "Once all notes have arrived, both find that the volume grew " + Number(row.volumeRatio).toFixed(6) +
    " times in this test.");
});
