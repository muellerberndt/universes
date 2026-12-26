"""Does the microwave sky allow the dark-energy amount that OPH's own triangle size fixes?
Compressed likelihood: the Planck 2018 distance priors of Chen, Huang and Wang (arXiv:1808.05724),
base LCDM, TT,TE,EE+lowE: R = 1.7502 +- 0.0046, l_A = 301.471 +- 0.090, omega_b = 0.02236 +- 0.00015,
correlations R-l_A 0.46, R-omega_b -0.66, l_A-omega_b -0.33.
Flat LCDM with photons and three massless neutrinos; z* from the fitting formula of Hu and Sugiyama (1996).
The approximations shift the best fit a little, so the result is read as a distance from this script's own best fit."""
import math
import numpy as np
from scipy.integrate import quad
from scipy.optimize import minimize, brentq, minimize_scalar
C = 299792.458
OG = 2.4728e-5                      # photons, T0 = 2.7255 K
OR = OG * (1 + 0.22711 * 3.046)     # with massless neutrinos
MEAN = np.array([1.7502, 301.471, 0.02236]); SIG = np.array([0.0046, 0.090, 0.00015])
COR = np.array([[1, .46, -.66], [.46, 1, -.33], [-.66, -.33, 1]])
ICOV = np.linalg.inv(COR * np.outer(SIG, SIG))
def zstar(ob, om):
    g1 = 0.0783 * ob**-0.238 / (1 + 39.5 * ob**0.763); g2 = 0.560 / (1 + 21.1 * ob**1.81)
    return 1048 * (1 + 0.00124 * ob**-0.738) * (1 + g1 * om**g2)
def priors(h, om, ob):
    ol = h * h - om - OR                                    # Omega_Lambda h^2, flat
    E = lambda a: math.sqrt(om / a**3 + OR / a**4 + ol)     # H / (100 km/s/Mpc)
    zs = zstar(ob, om); a_s = 1 / (1 + zs)
    dm = C / 100 * quad(lambda a: 1 / (a * a * E(a)), a_s, 1, epsabs=0, epsrel=1e-10)[0]
    rs = C / 100 / math.sqrt(3) * quad(lambda a: 1 / (a * a * E(a) * math.sqrt(1 + 0.75 * ob / OG * a)), 1e-9, a_s, epsabs=0, epsrel=1e-10)[0]
    return np.array([math.sqrt(om) * 100 * dm / C, math.pi * dm / rs, ob]), zs, rs
def chi2(h, om, ob):
    d = priors(h, om, ob)[0] - MEAN
    return float(d @ ICOV @ d)
free = minimize(lambda p: chi2(*p), [0.6736, 0.1430, 0.02236], method="Nelder-Mead", options={"xatol": 1e-9, "fatol": 1e-12, "maxiter": 4000})
h, om, ob = free.x; ol_best = h * h - om - OR
print(f"free fit:   h {h:.5f}  omega_m {om:.5f}  omega_b {ob:.6f}  Omega_L h^2 {ol_best:.5f}  Omega_m {om/h/h:.4f}  chi2 {free.fun:.2e}  z* {priors(h,om,ob)[1]:.2f}  r_s {priors(h,om,ob)[2]:.2f} Mpc")
def profile(ol):
    r = minimize(lambda p: chi2(math.sqrt(ol + p[0] + OR), p[0], p[1]), [om, ob], method="Nelder-Mead", options={"xatol": 1e-10, "fatol": 1e-12, "maxiter": 4000})
    return r.fun, r.x
# width of the profile: where chi2 rises by 1
lo = brentq(lambda x: profile(x)[0] - 1, ol_best - 0.05, ol_best); hi = brentq(lambda x: profile(x)[0] - 1, ol_best, ol_best + 0.05)
print(f"profile:    Omega_L h^2 = {ol_best:.5f} +{hi-ol_best:.5f} -{ol_best-lo:.5f}   ({100*(hi-lo)/2/ol_best:.2f}% at one error bar)")
OWN, PLANCK = 0.30545, 0.31063
for label, target in (("OPH own area, as is", OWN), ("OPH own area, shifted by this script's offset from the Planck best fit", OWN + (ol_best - PLANCK))):
    c2, (om2, ob2) = profile(target); h2 = math.sqrt(target + om2 + OR)
    print(f"{label}: Omega_L h^2 {target:.5f}  ->  chi2 {c2:.3f} ({math.sqrt(c2):.2f} error bars)  h {h2:.5f}  Omega_m {om2/h2/h2:.4f}  omega_m {om2:.5f}  omega_b {ob2:.6f}")
for label, target in (("Level 203 (four times the area, a quarter of the dark energy)", OWN / 4), ("Level 201 (a quarter of the area, four times the dark energy)", OWN * 4)):
    print(f"{label}: Omega_L h^2 {target:.5f}  ->  chi2 {profile(target)[0]:.0f}")
