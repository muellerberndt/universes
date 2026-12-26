"use strict";

function levelReading(value) {
  return value >= 0.001 && value < 10000 ? value.toPrecision(5) : value.toExponential(4);
}

campaignSelector("level-horizon", window.OPH_LEVEL_SCALING, row => "Level " + row.level, row => {
  const cells = row.level < 8 ? Number(row.cells).toLocaleString("en-US") : "20 × 4^" + row.level;
  showForecast("level-vacuum", cells + " homes   ·   conditional vacuum",
    "Radius " + levelReading(row.radiusPlanck) + " Planck lengths",
    "Curvature ΛℓP² = " + levelReading(row.curvaturePlanckSquared) +
    ". In the shared clock interval the comoving volume grows by " +
    levelReading(100 * row.fractionalVolumeGrowth) + "%.");
});

const pairedLevels = window.OPH_LEVEL_COMPARISON;
const [nearSource, peerSource] = pairedLevels.distantSeal.receivers;
document.getElementById("level-bound").textContent =
  "No. A required reception initially belongs to a single emitter. Under the same side-copy rule and matched " +
  "descendants, its first possible delivery is at least edition " + nearSource.primalGap +
  " × 2¹⁹⁹ for home 0 and " + peerSource.primalGap +
  " × 2¹⁹⁹ for the descendant of home 730. The bound applies to checking the fresh edges. " +
  "An observer can issue a forecast earlier.";
campaignSelector("level-delivery", pairedLevels.levels, row => "Level " + row.level, row => {
  const [source, receiver] = row.readers;
  const first = r => "home " + r.home + " at edition " + r.firstVolumeEdition;
  const ready = row.readers.filter(r => r.atDeadline.volume !== null).length;
  showForecast("level-records", "Full agreed volume   ·   " + row.homes.toLocaleString("en-US") + " homes",
    first(source) + "   /   " + first(receiver),
    "At edition " + pairedLevels.deadline + ", " + ready + " of the two readers can check the volume from the measured edges. " +
    "After delivery both read a final-to-initial volume ratio of " + Number(row.volumeRatio).toFixed(6) +
    " in the matched source experiment.");
});
