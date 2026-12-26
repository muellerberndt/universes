"""OPH's own triangle size fixes the horizon area at Level 202, hence the cosmological constant.
Compare on the quantity it fixes, and along the direction the microwave sky leaves open."""
import math
from scipy.integrate import quad
from scipy.optimize import brentq
c = 299792458.0; MPC = 3.0856775814913673e22; GYR = 365.25*86400*1e9
LP2 = (1.616255e-35)**2
N = 20 * 4**202
OWN, TUNED = 1.6309682414, 1.6037562262320773
OR_H2 = 2.4728e-5 * (1 + 0.22711 * 3.046)          # photons + massless neutrinos, T0 = 2.7255 K
def h_lambda(area):                                 # km/s/Mpc from the horizon area
    R = math.sqrt(N * area * LP2 / (4 * math.pi))
    return c / R * MPC / 1000
def age(h, om):
    orr = OR_H2 / h**2; ol = 1 - om - orr
    f = lambda a: 1 / math.sqrt(om / a + orr / a**2 + ol * a**2)
    return quad(f, 0, 1)[0] * (MPC / (100 * h * 1000)) / GYR
for name, area in (("tuned", TUNED), ("OPH own", OWN)):
    HL = h_lambda(area); olh2 = (HL / 100)**2
    lam = 3 * (HL * 1000 / MPC)**2 / c**2 * LP2
    print(f"{name:8s} area {area:.7f}  H_Lambda {HL:.3f} km/s/Mpc  Omega_L h^2 {olh2:.5f}  Lambda l_P^2 {lam:.4e}  12pi/(N a) {12*math.pi/(N*area):.4e}")
# Planck 2018 (TT,TE,EE+lowE+lensing): H0 67.36 +- 0.54, Om 0.3153 +- 0.0073, Om h^2 0.1430 +- 0.0011, Om h^3 0.09633 +- 0.00030, age 13.797 +- 0.023
h0, om0 = 0.6736, 0.3153
print("Planck best fit: Omega_L h^2 =", round(h0**2 * (1 - om0 - OR_H2 / h0**2), 5), " age", round(age(h0, om0), 3))
olh2 = (h_lambda(OWN) / 100)**2
# (a) the site's present comparison: keep Om = 0.3153, let H0 take the whole shift
ha = math.sqrt((olh2 + OR_H2) / (1 - om0))
print(f"(a) Om frozen at 0.3153:        H0 {100*ha:.2f}  age {age(ha, om0):.3f}  -> {(age(ha, om0)-13.797)/0.023:+.2f} error bars on age, {(100*ha-67.36)/0.54:+.2f} on H0")
# (b) keep Om h^2 = 0.1430 (what the sound waves fix most directly)
hb = math.sqrt(olh2 + OR_H2 + 0.1430); omb = 0.1430 / hb**2
print(f"(b) Om h^2 frozen at 0.1430:    H0 {100*hb:.2f}  Om {omb:.4f}  age {age(hb, omb):.3f}  -> {(age(hb, omb)-13.797)/0.023:+.2f} on age, {(100*hb-67.36)/0.54:+.2f} on H0, {(omb-0.3153)/0.0073:+.2f} on Om")
# (c) move along the direction the sky measures best: Om h^3 = 0.09633
hc = brentq(lambda h: h*h - 0.09633 / h - OR_H2 - olh2, 0.5, 0.9); omc = 0.09633 / hc**3
print(f"(c) Om h^3 frozen at 0.09633:   H0 {100*hc:.2f}  Om {omc:.4f}  Om h^2 {omc*hc*hc:.5f}  age {age(hc, omc):.3f}  -> {(age(hc, omc)-13.797)/0.023:+.2f} on age, {(100*hc-67.36)/0.54:+.2f} on H0, {(omc-0.3153)/0.0073:+.2f} on Om, {(omc*hc*hc-0.1430)/0.0011:+.2f} on Om h^2")
print("level offset of the own area against the measured Lambda:", round(math.log(olh2 / (h0**2 * (1 - om0 - OR_H2 / h0**2))) / math.log(4), 4), "levels; chance of landing this close to a whole level:", round(2 * abs(math.log(olh2 / (h0**2 * (1 - om0 - OR_H2 / h0**2))) / math.log(4)), 3))
# (d) with galaxy distances added. DESI DR2 + CMB in flat LambdaCDM (arXiv:2503.14738, Eq. 21 and Table 5):
#     Om = 0.3027 +- 0.0036, H0 = 68.17 +- 0.28 km/s/Mpc, correlation -0.975.
omd, sd_om, hd, sd_h, rho = 0.3027, 0.0036, 0.6817, 0.0028, -0.975
old_h2 = hd**2 * (1 - omd - OR_H2 / hd**2)
ga, gb = -hd**2 * sd_om, 2 * hd * (1 - omd) * sd_h   # error propagation for (1 - Om) h^2
sd = math.sqrt(ga**2 + gb**2 + 2 * rho * ga * gb)
print(f"(d) DESI DR2 + CMB joint fit:   Omega_L h^2 {old_h2:.5f} +- {sd:.5f}  -> OPH's own area sits {(olh2 - old_h2)/sd:+.2f} error bars away")
