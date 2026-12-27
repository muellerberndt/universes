"""An independent recomputation of the fixed-screen numbers on this site.

Two numbers are fixed before any astronomy: the level of the screen, 202, and the area of one
triangle, P Planck areas.  This script works out what follows and compares it with the site's data.
Nothing is imported from the site's own code.  Constants are typed in here (CODATA 2018).  The data
files are read only where a published reading is compared: data/match_history.js and
data/area-transfer.json.

usage: python fixed_screen_check.py PATH_TO_THIS_SITE        (needs numpy and scipy)

Parts
 1  the screen: N = 20 * 4**202 homes, P Planck areas each, a round horizon -> R, H_Lambda
 2  the boards on the site: matter SHARE 0.3153 kept -> H0, age, distances, offsets from the Planck fit
 3  the two waits and the atoms-only forecast, Level 202 and Levels 4 to 8
 4  what else could be kept instead of the share: the matter DENSITY, or the pattern of the sky
 5  the microwave sky in three numbers (Planck 2018 distance priors, Chen, Huang, Wang, arXiv:1808.05724)
 6  the thirteen DESI DR2 distances
 7  neighbouring levels: the level sets the cosmological constant, the astronomer fits her matter
    to the same three sky numbers.  Only Level 202 can hold a sky like ours.
 8  the galaxy score once the uncertainty of the sky fit is carried along: a fit with the screen
    fixed is ten times sharper than a fit with free dark energy, and misses the galaxies.
"""
import json, math, sys
import numpy as np
from scipy.integrate import quad
from scipy.optimize import brentq, minimize

SITE = sys.argv[1]
def asset(name):
    t = open(f"{SITE}/data/{name}", encoding="utf-8").read()
    return json.loads(t.split("=", 1)[1].strip().rstrip(";")) if name.endswith(".js") else json.loads(t)
M = asset("match_history.js"); A = asset("area-transfer.json")
cal, top, cmp_ = M["calibration"], M["byLevel"]["202"], M["comparison"]

# ---- constants (CODATA 2018, IAU) ----
c = 299792458.0; hbar = 1.054571817e-34; G = 6.67430e-11; kB = 1.380649e-23
MPC = 3.0856775814913673e22; GYR = 365.25 * 86400 * 1e9; GLY = 9.4607304725808e24
LP2 = hbar * G / c**3; TP = math.sqrt(hbar * G / c**5)
P = 1.6309682414045266; LEVEL = 202; N = 20 * 4**LEVEL
T0 = 2.72548; NEFF = 3.046

def line(label, mine, theirs=None, unit=""):
    s = f"  {label:<46s} {mine:.9g} {unit}"
    if theirs is not None:
        s += f"   site {float(theirs):.9g}   rel. diff {abs(mine / float(theirs) - 1):.1e}"
    print(s)

print("1  The screen")
print("  homes", N == int(top["publication"]["nativeSphereHomes"]), "(20 * 4**202 equals the published count)")
line("Planck area (m^2)", LP2); line("area of one home (m^2)", P * LP2, cal["areaPerHomeM2"])
R = math.sqrt(N * P * LP2 / (4 * math.pi)); HL = c / R * MPC / 1000
line("horizon radius R (m)", R, top["radiusM"]); line("H_Lambda (km/s/Mpc)", HL, cal["hLambdaKmPerSecondPerMpc"])
line("Lambda in Planck units = 12 pi / (N P)", 12 * math.pi / (N * P))
line("tick = Planck time (s)", TP, cal["secondsPerLocalTick"])

# ---- radiation today: photons at T0 and NEFF massless neutrino species ----
rho_gamma = math.pi**2 / 15 * (kB * T0)**4 / (hbar**3 * c**5)          # kg m^-3
og_h2 = rho_gamma / (3 * (100e3 / MPC)**2 / (8 * math.pi * G))         # Omega_gamma h^2
or_h2 = og_h2 * (1 + 7 / 8 * (4 / 11)**(4 / 3) * NEFF)
ol_h2 = (HL / 100)**2                                                   # Omega_Lambda h^2, fixed by the screen

def history(h, om_h2):
    """Flat matter + radiation + Lambda.  Returns E(a) = H/(100 km/s/Mpc)."""
    return lambda a: math.sqrt(om_h2 / a**3 + or_h2 / a**4 + (h * h - om_h2 - or_h2))
def age_gyr(E):
    return quad(lambda a: 1 / (a * E(a)), 0, 1, epsabs=0, epsrel=1e-12)[0] * MPC / 1e5 / GYR
def comoving_mpc(E, z):
    return c / 1e5 * quad(lambda a: 1 / (a * a * E(a)), 1 / (1 + z), 1, epsabs=0, epsrel=1e-12)[0]
def wait(E, a, b):
    return quad(lambda x: 1 / (x * E(x)), a, b, epsabs=0, epsrel=1e-12)[0]

print("\n2  The boards on the site: the matter share 0.3153 is kept")
OM = 0.3153
h_a = math.sqrt((ol_h2 + or_h2) / (1 - OM)); E_a = history(h_a, OM * h_a**2)
line("H0 (km/s/Mpc)", 100 * h_a, cal["h0KmPerSecondPerMpc"])
line("Omega_radiation", or_h2 / h_a**2, cal["omegaRadiation"]); line("Omega_Lambda", ol_h2 / h_a**2, cal["omegaVacuum"])
age_a = age_gyr(E_a); line("age (Gyr)", age_a, top["ageGyr"])
dm_a = comoving_mpc(E_a, 1089.92); line("distance to z = 1089.92 (Gpc)", dm_a / 1000, cmp_["sourceComovingDistanceGpc"])
ph = c / 1e5 * quad(lambda a: 1 / (a * a * E_a(a)), 0, 1, epsabs=0, epsrel=1e-10)[0] * MPC
line("particle horizon (m)", ph, top["particleHorizonM"]); line("  in billion light-years", ph / GLY)
line("Hubble radius (m)", c / (100e3 * h_a / MPC), top["hubbleRadiusM"])
print(f"  offsets from the Planck fit: H0 {(100*h_a-67.36)/0.54:+.2f}, age {(age_a-13.797)/0.023:+.2f}, distance {(dm_a/1000-13.873)/0.025:+.2f} quoted errors")
print(f"  matter per cubic metre against the Planck fit: omega_m {OM*h_a**2:.5f} against {0.3153*0.6736**2:.5f}  ->  {100*(OM*h_a**2/(0.3153*0.6736**2)-1):+.2f} %")

print("\n3  The two waits (50% -> 80% sets the pace, 80% -> 100% is forecast)")
OB_H2 = 0.02237
def ratio(om_h2, h):
    """Second wait over first wait when radiation and Lambda are kept and the matter is om_h2."""
    E = lambda a: math.sqrt(om_h2 / a**3 + or_h2 / a**4 + ol_h2)   # matter changed, radiation and vacuum fixed
    return wait(E, .8, 1) / wait(E, .5, .8)
r_full, r_atoms = ratio(OM * h_a**2, h_a), ratio(OB_H2, h_a)
oc = top["ordinaryComparison"]["fractional"]
line("ratio with all matter", r_full, oc["full"]["intervalRatio"]); line("ratio with atoms only", r_atoms, oc["baryonsOnly"]["intervalRatio"])
line("atoms as a share of matter", OB_H2 / (OM * h_a**2), top["ordinaryComparison"]["fixtureBaryonMatterFraction"])
print(f"  unseen share of matter: {100*(1-OB_H2/(OM*h_a**2)):.2f} %   site, from the two meters: {top['ordinaryComparison']['darkOfMatterPercent']:.2f} %   Planck fit: {100*(1-0.02237/(0.3153*0.6736**2)):.2f} %")
print("  level  age in ticks (doubling rule | site)   first wait  second wait   forecast all matter / atoms only   whole-tick clock tells them apart")
for n in (4, 5, 6, 7, 8):
    row = M["byLevel"][str(n)]; f = row["ordinaryComparison"]["integer"]
    rule = age_a * GYR * 2.0**(n - LEVEL) / TP
    print(f"   {n}     {rule:8.2f} | {row['ageSeconds']/TP:8.2f}             {f['trainingGapTicks']:>5}      {f['observedGapTicks']:>5}        {r_full*f['trainingGapTicks']:6.2f} / {r_atoms*f['trainingGapTicks']:6.2f}  (site {f['full']['forecastTicks']:.2f} / {f['baryonsOnly']['forecastTicks']:.2f})   {f['excludesBaryonsOnly']}")
f = top["ordinaryComparison"]["fractional"]
print(f"  202: first wait {f['trainingGapTicks']:.6e} ticks, second {f['observedGapTicks']:.6e}; forecast all matter {r_full*f['trainingGapTicks']:.6e}, atoms only {r_atoms*f['trainingGapTicks']:.6e}")
print(f"       first wait from the history: {wait(E_a,.5,.8)*MPC/1e5/TP:.6e} ticks, second {wait(E_a,.8,1)*MPC/1e5/TP:.6e}")

print("\n4  What is kept beside the screen decides the rest")
def report(tag, h, om_h2):
    E = history(h, om_h2); t = age_gyr(E)
    print(f"  {tag:<52s} H0 {100*h:6.2f}  matter share {100*om_h2/h/h:5.2f} %  omega_m {om_h2:.5f}  age {t:7.3f}  ({(100*h-67.36)/0.54:+.2f}, {(om_h2/h/h-0.3153)/0.0073:+.2f}, {(t-13.797)/0.023:+.2f} quoted errors on H0, share, age)")
    return E
report("Planck fit itself (0.3153, 67.36)", 0.6736, 0.3153 * 0.6736**2)
report("(a) screen + the matter SHARE 0.3153  [the boards]", h_a, OM * h_a**2)
om_b = 0.3153 * 0.6736**2; h_b = math.sqrt(ol_h2 + or_h2 + om_b); report("(b) screen + the matter DENSITY of the Planck fit", h_b, om_b)
h_c = brentq(lambda h: h * h - 0.09633 / h - or_h2 - ol_h2, .5, .9); report("(c) screen + the best-measured sky number Om h^3", h_c, 0.09633 / h_c)
for name in ("massiveNeutrino", "recombination"):
    v = A[name]["packets"][1]["values"]["ophArea"]
    print(f"  site's own sealed forecast '{name}' (screen + a sky like ours, CAMB): H0 {100*v['h']:.2f}  matter share {100*v['omegaM']/v['h']**2:.2f} %  omega_m {v['omegaM']:.5f}  age {v['ageGyr']:.3f}  sky chi2 {A[name]['skyOnlyScores']['ophArea']['skyChi2']:.2f}  DESI chi2 {A[name]['skyOnlyScores']['ophArea']['baoChi2']:.1f} (free area: {A[name]['skyOnlyScores']['freeArea']['baoChi2']:.1f})")

print("\n5  The microwave sky in three numbers (distance priors; read as a distance from this script's own best fit)")
MEAN = np.array([1.7502, 301.471, 0.02236]); SIG = np.array([0.0046, 0.090, 0.00015])
COR = np.array([[1, .46, -.66], [.46, 1, -.33], [-.66, -.33, 1]]); ICOV = np.linalg.inv(COR * np.outer(SIG, SIG))
def zstar(ob, om):
    g1 = 0.0783 * ob**-0.238 / (1 + 39.5 * ob**0.763); g2 = 0.560 / (1 + 21.1 * ob**1.81)
    return 1048 * (1 + 0.00124 * ob**-0.738) * (1 + g1 * om**g2)
def priors(h, om, ob):
    E = history(h, om); zs = zstar(ob, om); a_s = 1 / (1 + zs)
    dm = c / 1e5 * quad(lambda a: 1 / (a * a * E(a)), a_s, 1, epsabs=0, epsrel=1e-10)[0]
    rs = c / 1e5 / math.sqrt(3) * quad(lambda a: 1 / (a * a * E(a) * math.sqrt(1 + 0.75 * ob / og_h2 * a)), 1e-9, a_s, epsabs=0, epsrel=1e-10)[0]
    return np.array([math.sqrt(om) * 100 * dm / (c / 1e3), math.pi * dm / rs, ob]), rs, dm
def chi2(h, om, ob):
    d = priors(h, om, ob)[0] - MEAN; return float(d @ ICOV @ d)
best = minimize(lambda p: chi2(*p), [0.6736, 0.1430, 0.02236], method="Nelder-Mead", options={"xatol": 1e-9, "fatol": 1e-12, "maxiter": 4000})
print(f"  this script's best fit: h {best.x[0]:.5f}  omega_m {best.x[1]:.5f}  omega_b {best.x[2]:.6f}  chi2 {best.fun:.1e}")
def along_screen(om, ob): return math.sqrt(ol_h2 + om + or_h2)
fit = minimize(lambda p: chi2(along_screen(*p), *p), [best.x[1], best.x[2]], method="Nelder-Mead", options={"xatol": 1e-10, "fatol": 1e-12, "maxiter": 4000})
h_f = along_screen(*fit.x)
print(f"  screen fixed, matter fitted to the sky: h {h_f:.5f}  omega_m {fit.x[0]:.5f}  omega_b {fit.x[1]:.6f}  chi2 {fit.fun:.2f} ({math.sqrt(fit.fun):.2f} error bars)  age {age_gyr(history(h_f, fit.x[0])):.3f}")
# The three choices again, this time starting from this script's own best fit, so that its approximations cancel.
h0, om0, ob0 = best.x; share0 = om0 / h0**2
ha2 = math.sqrt((ol_h2 + or_h2) / (1 - share0)); hb2 = math.sqrt(ol_h2 + or_h2 + om0)
hc2 = brentq(lambda h: h * h - om0 * h0 / h - or_h2 - ol_h2, .5, .9)
for tag, h, om in (("(a) share kept", ha2, share0 * ha2**2), ("(b) density kept", hb2, om0), ("(c) Om h^3 kept", hc2, om0 * h0 / hc2), ("fitted on the screen", h_f, fit.x[0])):
    ob = fit.x[1] if tag.startswith("fitted") else ob0
    p, rs, dm = priors(h, om, ob); d = (p - MEAN) / SIG; p0, rs0, dm0 = priors(h0, om0, ob0)
    print(f"  {tag:<21s} h {h:.5f}  omega_m {om:.5f}  R {d[0]:+.1f}  l_A {d[1]:+.1f} error bars  chi2 {chi2(h, om, ob):7.1f}   sound-ruler angle {100*((rs/dm)/(rs0/dm0)-1):+.3f} %   age {age_gyr(history(h, om)):.3f} (best fit {age_gyr(history(h0, om0)):.3f})")
sky = M.get("fixedSky")
if sky: print(f"  site, CAMB forward run of (a): 100 theta* {sky['theta100']:.5f} (Planck 2018: 1.04110 +- 0.00031 -> {(sky['theta100']-1.04110)/0.00031:+.1f}), chi2 {sky['highEll']['chiSquared']:.1f} for {sky['highEll']['bands']} bands, peaks at {sky['peakMultipoles']}")

print("\n6  Thirteen DESI DR2 distances (mean and covariance as stored in the site's own data file)")
rel = A["massiveNeutrino"]["packets"][2]; z = np.array(rel["redshift"]); kinds = rel["quantity"]
obs = np.array(rel["means"]); cov = np.array(rel["covariance"]); icov = np.linalg.inv(cov)
def ruler(om_bc, ob, neff=NEFF): return 147.05 * (ob / 0.02236)**-0.13 * (om_bc / 0.1432)**-0.23 * (neff / 3.04)**-0.1   # DESI 2024 VI, eq. 2
def bao(h, om, ob, rd):
    E = history(h, om); out = []
    for zi, k in zip(z, kinds):
        dm = comoving_mpc(E, zi); dh = c / 1e5 / E(1 / (1 + zi))
        out.append({"DM_over_rs": dm, "DH_over_rs": dh, "DV_over_rs": (zi * dm * dm * dh)**(1 / 3)}[k] / rd)
    return np.array(out)
rd_a = ruler(OM * h_a**2, OB_H2); pred = bao(h_a, OM * h_a**2, OB_H2, rd_a)
print(f"  (a) ruler from the fitting formula {rd_a:.2f} Mpc" + (f"   site (CAMB) {sky['dragMpc']:.2f} Mpc" if sky else ""))
if sky:
    theirs = np.array([r["predicted"] for r in sky["bao"]["rows"]])
    print("  (a) largest difference between this script's thirteen forecasts and the site's:", f"{100*np.max(np.abs(pred/theirs-1)):.3f} %")
    pred_c = bao(h_a, OM * h_a**2, OB_H2, sky["dragMpc"]); d = pred_c - obs
    print(f"  (a) chi2 with the site's ruler: {d @ icov @ d:.2f}   site {sky['bao']['chiSquared']:.2f}")
d = pred - obs; print(f"  (a) chi2 with the ruler from the fitting formula: {d @ icov @ d:.2f}")
v = A["massiveNeutrino"]["packets"][1]["values"]
for tag in ("freeArea", "ophArea"):
    x = v[tag]; d = np.array(x["predictions"]) - obs
    print(f"  sealed forecast, sky fitted, {tag:<9s}: chi2 {d @ icov @ d:.2f}  (H0 {100*x['h']:.2f}, age {x['ageGyr']:.3f})")
i = list(zip(z, kinds)).index((0.934, "DM_over_rs"))
print(f"  clearest point, z = 0.934 across the sky: DESI {obs[i]:.2f} +- {math.sqrt(cov[i][i]):.2f};  (a) {pred[i]:.2f};  sealed forecast with the screen {v['ophArea']['predictions'][i]:.2f};  textbook fit of the sky {v['freeArea']['predictions'][i]:.2f}")

print("\n7  Which level can host a sky like ours?  (same three sky numbers; the level sets Lambda, matter is fitted)")
for level in (200, 201, 202, 203, 204):
    ol_level = ol_h2 * 4.0 ** (202 - level)
    def cost(p, ol_level=ol_level):
        om, ob = p
        if om <= 0.01 or ob <= 0.005 or ob >= om: return 1e12
        return chi2(math.sqrt(ol_level + om + or_h2), om, ob)
    tries = [minimize(cost, [om_start, 0.02236], method="Nelder-Mead", options={"xatol": 1e-10, "fatol": 1e-10, "maxiter": 6000}) for om_start in (0.05, 0.10, 0.143, 0.20, 0.30)]
    b = min(tries, key=lambda r: r.fun); om, ob = b.x; h = math.sqrt(ol_level + om + or_h2)
    d = (priors(h, om, ob)[0] - MEAN) / SIG
    print(f"  Level {level}: Lambda x {4.0 ** (202 - level):<7g} best fit  H0 {100*h:6.2f}  matter share {100*om/h**2:5.2f} %  omega_m {om:.5f}  omega_b {ob:.5f}  age {age_gyr(history(h, om)):6.3f} Gyr   chi2 {b.fun:9.1f}  (R {d[0]:+.1f}, l_A {d[1]:+.1f}, omega_b {d[2]:+.1f} error bars)")

print("\n8  The galaxy score when the uncertainty of the sky fit is carried along")
# A forecast made from a fit is only as sharp as the fit.  S and B are the slopes of the three sky numbers
# and of the thirteen distances with respect to the fitted parameters; V is the covariance of the fit.
NU = 0.06 / 93.14                                            # one 0.06 eV neutrino, as in the sealed fits
def slopes(f, x, steps):
    cols = []
    for i, s in enumerate(steps):
        up = list(x); dn = list(x); up[i] += s; dn[i] -= s
        cols.append((np.array(f(up)) - np.array(f(dn))) / (2 * s))
    return np.array(cols).T
CS = COR * np.outer(SIG, SIG)
for tag, free in (("ophArea", False), ("freeArea", True)):
    x = v[tag]; r = np.array(x["predictions"]) - obs
    if free:
        p0 = [x["h"], x["omegaM"], x["omegaB"]]; steps = [1e-4, 1e-5, 1e-6]
        sky_of = lambda p: priors(p[0], p[1], p[2])[0]
        bao_of = lambda p: bao(p[0], p[1], p[2], ruler(p[1] - NU, p[2]))
    else:
        p0 = [x["omegaM"], x["omegaB"]]; steps = [1e-5, 1e-6]
        sky_of = lambda p: priors(along_screen(p[0], p[1]), p[0], p[1])[0]
        bao_of = lambda p: bao(along_screen(p[0], p[1]), p[0], p[1], ruler(p[0] - NU, p[1]))
    S = slopes(sky_of, p0, steps); B = slopes(bao_of, p0, steps)
    V = np.linalg.inv(S.T @ np.linalg.inv(CS) @ S); extra = B @ V @ B.T
    frozen = r @ icov @ r; carried = r @ np.linalg.inv(cov + extra) @ r
    print(f"  {tag:<9s} frozen fit chi2 {frozen:6.2f}   with the fit's uncertainty {carried:6.2f}   forecast error at z = 0.934 across the sky: {math.sqrt(extra[i][i]):.3f} ruler lengths (DESI's own error {math.sqrt(cov[i][i]):.3f})")
