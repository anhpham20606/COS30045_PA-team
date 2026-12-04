"""check_numbers.py | Recomputes the numbers quoted on the overview and the chapter pages (js/config.js, js/home.js, js/narrative.js, v20 bridges) from the CSV files in data/.
Usage: python3 tests/check_numbers.py   (run from the repo root; needs pandas)
GenAI: written by Claude (Anthropic) from the team's prompts P13, P20, P23, P24 and P25; run and checked by the team."""
import pandas as pd, sys
d = "data/"
ok = True
def check(name, got, want, tol=0.5):
    global ok
    good = abs(got - want) <= tol
    ok &= good
    print(("PASS " if good else "FAIL ") + f"{name}: computed {got:.1f}, text says {want}")
S = pd.read_csv(d + "national_year_summary.csv").set_index("year").hospitalisations
check("2011 cases", S[2011], 34033, 0); check("2021 cases", S[2021], 39505, 0); check("2017 cases", S[2017], 39339, 0)
check("rise 2011-2021 %", (S[2021]/S[2011]-1)*100, 16)
check("share of rise by 2017 %", (S[2017]-S[2011])/(S[2021]-S[2011])*100, 97, 1)
D = pd.read_csv(d + "road_deaths_year.csv").set_index("year").deaths
check("deaths change %", (D[2021]/D[2011]-1)*100, -12)
M = pd.read_csv(d + "national_monthly.csv").pivot(index="month_num", columns="year", values="hospitalisations")
check("Apr 2020", M.loc[4, 2020], 2357, 0); check("Apr 2019", M.loc[4, 2019], 3488, 0)
check("Apr 2020 vs 2019 %", (M.loc[4, 2020]/M.loc[4, 2019]-1)*100, -32)
r = (M[2020]/M[2019]-1)*100
check("Jun-Oct 2020 max abs % vs 2019", r.loc[6:10].abs().max(), 3, 0.5)
check("Nov 2020 %", r[11], 5); check("Dec 2020 %", r[12], 8)
r21 = (M[2021]/M[2019]-1)*100
check("Jul-Oct 2021 smallest fall %", r21.loc[7:10].max(), -6, 0.5); check("Jul-Oct 2021 largest fall %", r21.loc[7:10].min(), -11, 0.5)
check("max monthly below axis top 4000", 4000 - M.max().max(), 100, 1e9)
def grp(n):
    for p, g in [("Car", "Car"), ("Heavy", "Heavy"), ("Pick-up", "Pick"), ("Bus", "Bus")]:
        if n.startswith(p): return g
    return n if n in ("Motorcyclist", "Pedal cyclist", "Pedestrian") else "Other"
sh = pd.read_csv(d + "national_year_roaduser_share.csv"); sh["g"] = sh.road_user.map(grp)
A = sh.groupby(["g", "year"]).hospitalisations.sum().unstack(); T = A.sum(); P = A/T*100
check("cyclist change %", (A.loc["Pedal cyclist", 2021]/A.loc["Pedal cyclist", 2011]-1)*100, 51)
check("pedestrian change %", (A.loc["Pedestrian", 2021]/A.loc["Pedestrian", 2011]-1)*100, -15)
check("bus change %", (A.loc["Bus", 2021]/A.loc["Bus", 2011]-1)*100, -21)
check("motorcyclist change %", (A.loc["Motorcyclist", 2021]/A.loc["Motorcyclist", 2011]-1)*100, 17)
check("cyclist share 2011", P.loc["Pedal cyclist", 2011], 15.8, 0.1); check("cyclist share 2021", P.loc["Pedal cyclist", 2021], 20.7, 0.1)
check("pedestrian share 2011", P.loc["Pedestrian", 2011], 8.1, 0.1); check("pedestrian share 2021", P.loc["Pedestrian", 2021], 5.9, 0.1)
check("max share gain of non-cyclist groups (pts)", (P[2021]-P[2011]).drop("Pedal cyclist").max(), 0.3, 0.1)
AG = pd.read_csv(d + "national_year_roaduser_age_sex.csv"); X = AG[AG.age_group != "Other/unknown"]
T2 = X.groupby(["age_group", "year"]).hospitalisations.sum().unstack()
for a, w in [("65-74", 53), ("75+", 29), ("40-64", 22), ("26-39", 15)]: check(f"age {a} change %", (T2.loc[a, 2021]/T2.loc[a, 2011]-1)*100, w)
check("17-25 2011", T2.loc["17-25", 2011], 8094, 0); check("17-25 2021", T2.loc["17-25", 2021], 8010, 0)
mf = X[X.sex.isin(["Male", "Female"])].groupby(["year", "sex"]).hospitalisations.sum().unstack(); men = mf.Male/(mf.Male+mf.Female)*100
check("men share min", men.min(), 64, 1); check("men share max", men.max(), 66, 1)
C = X[X.road_user == "Pedal cyclist"].groupby(["age_group", "year"]).hospitalisations.sum().unstack()
check("cyclists 40-64 change %", (C.loc["40-64", 2021]/C.loc["40-64", 2011]-1)*100, 68)
check("cyclists 40-64 2011", C.loc["40-64", 2011], 2017, 0); check("cyclists 40-64 2021", C.loc["40-64", 2021], 3393, 0)
check("cyclists 65+ 2011", C.loc[["65-74", "75+"], 2011].sum(), 327, 0); check("cyclists 65+ 2021", C.loc[["65-74", "75+"], 2021].sum(), 1034, 0)
ST = pd.read_csv(d + "state_year.csv"); y21 = ST[ST.year == 2021].set_index("state").rate_per_100k
check("NT 2021 rate", y21["NT"], 286, 0.5); check("Qld 2021 rate", y21["Qld"], 200, 0.5)
check("max rate below RATE_MAX 350", 350 - ST.rate_per_100k.max(), 10, 1e9)
check("series-break rows", ST.series_break.sum(), 15, 0)
R = pd.read_csv(d + "national_year_remoteness.csv").pivot(index="remoteness", columns="year", values="hospitalisations")
for a, w in [("Major Cities", 21), ("Regional", 9), ("Remote", -4)]: check(f"remoteness {a} change %", (R.loc[a, 2021]/R.loc[a, 2011]-1)*100, w)
X2 = AG[AG.age_group != "Other/unknown"].groupby(["year", "age_group"]).hospitalisations.sum().unstack()
# --- v19: numbers computed on the chapter pages and the overview (js/config.js text is built from js/facts.js, so these are cross-checks) ---
import os
check("removed rates file is absent from data/ (1 = absent)", float(not os.path.exists(d + "road_" + "trauma_" + "rates.csv")), 1, 0)
def ru(name): return AG[AG.road_user.map(lambda n: grp(n) == name) & (AG.age_group != "Other/unknown")]
def age_chg(name, a): t = ru(name).groupby(["age_group", "year"]).hospitalisations.sum().unstack(); return (t.loc[a, 2021]/t.loc[a, 2011]-1)*100
check("pedestrians 65-74 change % (chapter 2: 'did not fall')", age_chg("Pedestrian", "65-74"), 0, 15)
check("cars 26-39 change %", age_chg("Car", "26-39"), 19, 1); check("cars 75+ change %", age_chg("Car", "75+"), 28, 1)
car17 = ru("Car").groupby(["age_group", "year"]).hospitalisations.sum().unstack(); check("cars 17-25 share of car cases 2021 %", car17.loc["17-25", 2021]/car17[2021].sum()*100, 25, 1)
# state chart: highest share of each road user in 2021 (the 'top state' used by the Action Plan highlights)
SR = pd.read_csv(d + "state_year_roaduser.csv"); SR = SR[SR.year == 2021]
def sgrp(n): return {"Car driver, passenger or unknown position": "Car", "Heavy transport driver, passenger or unknown position": "Heavy"}.get(n, n if n in ("Motorcyclist", "Pedal cyclist", "Pedestrian") else ("Pick" if n.startswith("Pick") else ("Bus" if n.startswith("Bus") else "Other")))
SR["g"] = SR.road_user.map(sgrp); tot = SR.groupby("state").hospitalisations.sum(); cy = SR[SR.g == "Pedal cyclist"].groupby("state").hospitalisations.sum()
top = (cy/tot*100).idxmax(); print(f"INFO cyclists: highest 2021 share of state cases is {top} at {(cy/tot*100).max():.1f}%"); ok &= (top == "ACT")
_sb = pd.read_csv(d + "state_year.csv"); _sb = _sb[_sb.year == 2021].set_index("state"); _okr = _sb[_sb.series_break == 0].rate_per_100k
print(f"INFO states 2021 rate per 100k: highest {y21.idxmax()} {y21.max():.0f}; lowest with consistent counting {_okr.idxmin()} {_okr.min():.0f} (series breaks, not comparable: {', '.join(sorted(_sb[_sb.series_break == 1].index))})")
check("overview brief: highest state rate 2021 (NT)", y21.max(), 286, 0.5)
mo = M[2020]; check("context chart: April 2020 vs April 2019 %", (M.loc[4, 2020]/M.loc[4, 2019]-1)*100, -32, 0.5)
check("Ch2 chart axis holds every value (min of monthly % vs 2019 above -40)", float(min(r.min(), r21.min()) > -40), 1, 0)
FNA = pd.read_csv(d + "first_nations_age.csv"); fn65 = FNA[(FNA.dimension == "65+") & (FNA.status == "First Nations people") & (FNA.year == 2011)].hospitalisations.iloc[0]
check("First Nations 65+ 2011 base (text says 24, starred as under 50)", fn65, 24, 0)
# --- v20: numbers quoted in the bridges (js/config.js CHAPTERS.bridgeText, built from js/facts.js) and on the overview chapter cards ---
check("bridge Cars: car cases change % 2011-2021", (A.loc["Car", 2021]/A.loc["Car", 2011]-1)*100, 11)
check("bridge Cars: car share 2011 %", P.loc["Car", 2011], 49.0, 0.1); check("bridge Cars: car share 2021 %", P.loc["Car", 2021], 46.9, 0.1)
check("bridge Motorcyclists: share 2021 rounds to 22 %", P.loc["Motorcyclist", 2021], 22, 0.5)
check("bridge Smaller groups: vans and utes change %", (A.loc["Pick", 2021]/A.loc["Pick", 2011]-1)*100, 38)
check("bridge Smaller groups: heavy transport change %", (A.loc["Heavy", 2021]/A.loc["Heavy", 2011]-1)*100, -15)
check("bridge Smaller groups: buses change %", (A.loc["Bus", 2021]/A.loc["Bus", 2011]-1)*100, -21)
check("bridge Smaller groups: vans + heavy + buses share of all cases 2021 %", P.loc[["Pick", "Heavy", "Bus"], 2021].sum(), 2.5, 0.05)
check("bridge Hook: deaths change 2011-2021 %", (D[2021]/D[2011]-1)*100, -12); check("bridge Hook: deaths 2011", D[2011], 1277, 0); check("bridge Hook: deaths 2021", D[2021], 1130, 0)
check("bridge Where / overview card: Remote change % (-4)", (R.loc["Remote", 2021]/R.loc["Remote", 2011]-1)*100, -4)
# --- v20 part 2A: Hook chart (js/narrative.js introChart, ratio = hospital cases / road deaths from national_year_summary.csv and road_deaths_year.csv) ---
import pandas as _pd
_s = _pd.read_csv(os.path.join(d, "national_year_summary.csv")).set_index("year").hospitalisations
_d = _pd.read_csv(os.path.join(d, "road_deaths_year.csv")).set_index("year").deaths
_ratio = _s / _d
check("hook label 2011: hospital cases", _s[2011], 34033, 0); check("hook label 2011: road deaths", _d[2011], 1277, 0)
check("hook label 2021: hospital cases", _s[2021], 39505, 0); check("hook label 2021: road deaths", _d[2021], 1130, 0)
check("hook ratio 2011 (cases per road death)", _ratio[2011], 26.7, 0.05); check("hook ratio 2021 (cases per road death)", _ratio[2021], 35.0, 0.05)
check("hook ratio axis: 0-40 contains every year (max ratio below 40)", 1 if _ratio.max() < 40 else 0, 1, 0)
check("hook unit chart: 2011 cases = full squares (500 each)", int(_s[2011] // 500), 68, 0); check("hook unit chart: 2021 cases = full squares", int(_s[2021] // 500), 79, 0)
check("hook unit chart (one scale, 1 square = 500): 2011 deaths = full squares", int(_d[2011] // 500), 2, 0); check("hook unit chart: 2021 deaths = full squares", int(_d[2021] // 500), 2, 0)
check("hook unit chart: 2011 deaths, part of the 3rd square (fraction)", (_d[2011] / 500) % 1, 0.55, 0.01); check("hook unit chart: 2021 deaths, part of the 3rd square (fraction)", (_d[2021] / 500) % 1, 0.26, 0.01)
check("hook unit chart: squares needed for the death block (columns)", -(-_d[2021] // 500), 3, 0)
check("hook unit chart: rows needed for 2021 cases (10 columns)", -(-_s[2021] // 500 // 10), 8, 0)
check("hook sentence: hospital cases change %", (_s[2021]/_s[2011]-1)*100, 16); check("hook sentence: deaths change %", (_d[2021]/_d[2011]-1)*100, -12)
# --- v20 part 2B: chapter When (js/when.js): heatmap, % change vs the same month of 2019, diverging bars by road user ---
_m = _pd.read_csv(os.path.join(d, "national_monthly.csv")).pivot(index="year", columns="month_num", values="hospitalisations")
_low = _m.stack().idxmin()
check("when: lowest month of 2011-2021 is Apr 2020 (year, month)", _low[0] * 100 + _low[1], 202004, 0)
check("when annotation: Apr 2020 cases", _m.loc[2020, 4], 2357, 0); check("when annotation: Apr 2019 cases", _m.loc[2019, 4], 3488, 0)
check("when annotation: Apr 2020 vs Apr 2019 %", (_m.loc[2020, 4]/_m.loc[2019, 4]-1)*100, -32)
for _mo, _w in zip([7, 8, 9, 10], [3002, 2928, 3003, 3151]): check(f"when annotation: Jul-Oct 2021, month {_mo}", _m.loc[2021, _mo], _w, 0)
check("when annotation: every Jul-Oct 2021 month is below the same month of 2019 (1 = yes)", int(all(_m.loc[2021, mo] < _m.loc[2019, mo] for mo in [7, 8, 9, 10])), 1, 0)
_pc = (_m.loc[[2020, 2021]] / _m.loc[2019] - 1) * 100
check("when line: fixed axis -40 to +15 contains all % changes (min)", float(_pc.min().min()), -32.4, 0.05); check("when line: fixed axis contains all % changes (max)", float(_pc.max().max()), 8.0, 0.05)
check("when line: axis lower bound -40 is below the minimum (1 = yes)", int(_pc.min().min() > -40), 1, 0); check("when line: axis upper bound +15 is above the maximum (1 = yes)", int(_pc.max().max() < 15), 1, 0)
check("when heatmap: scale min = lowest month", _m.values.min(), 2357, 0); check("when heatmap: scale max = Mar 2021", _m.values.max(), 3861, 0)
_sh = _pd.read_csv(os.path.join(d, "national_year_roaduser_share.csv")); _ng = lambda n: "Car occupant" if n.startswith("Car") else "Heavy transport" if n.startswith("Heavy") else "Pick-up / van" if n.startswith("Pick-up") else "Bus occupant" if n.startswith("Bus") else n if n in ("Motorcyclist", "Pedal cyclist", "Pedestrian") else "Other / unknown"  # same grouping as group() in js/config.js
_sh["g"] = _sh.road_user.map(_ng)
_A = _sh.groupby(["g", "year"]).hospitalisations.sum().unstack()
for _g, _a, _b, _c in [("Pick-up / van", 260, 300, 15), ("Pedal cyclist", 7302, 8332, 14), ("Motorcyclist", 8924, 8684, -3), ("Heavy transport", 524, 500, -5), ("Other / unknown", 620, 582, -6), ("Car occupant", 19268, 17292, -10), ("Pedestrian", 2713, 2103, -22), ("Bus occupant", 255, 173, -32)]:
    check(f"when bars: {_g} 2019 cases", _A.loc[_g, 2019], _a, 0); check(f"when bars: {_g} 2020 cases", _A.loc[_g, 2020], _b, 0); check(f"when bars: {_g} change %", (_A.loc[_g, 2020]/_A.loc[_g, 2019]-1)*100, _c)
check("when bars: all road users change % 2020 vs 2019 (title)", (_A[2020].sum()/_A[2019].sum()-1)*100, -5)
# heat cell text contrast (white or black on the BLUE ramp) is tested exactly, with d3, in tests/contrast.mjs (101 ramp steps, strict 4.5:1); no approximation here.
# --- v20 finale wording (js/narrative.js finale(), numbers from national_year_roaduser_age_sex.csv) ---
_a = _pd.read_csv(os.path.join(d, "national_year_roaduser_age_sex.csv")); _tot = _a.groupby("year").hospitalisations.sum()
_cyc = _a[_a.road_user == "Pedal cyclist"].groupby("year").hospitalisations.sum(); _old = _a[_a.age_group.isin(["65-74", "75+"])].groupby("year").hospitalisations.sum()
_c65 = _a[(_a.road_user == "Pedal cyclist") & _a.age_group.isin(["65-74", "75+"])].groupby("year").hospitalisations.sum()
_rise = _tot[2021] - _tot[2011]
check("finale: net rise in cases 2011 to 2021", _rise, 5472, 0); check("finale: cyclist rise 2011 to 2021", _cyc[2021] - _cyc[2011], 2772, 0)
check("finale: cyclists' share of the net rise % (about half: 45-55)", (_cyc[2021] - _cyc[2011]) / _rise * 100, 51, 0.5); check("finale: share is within the 'about half' band (1 = yes)", int(0.45 <= (_cyc[2021] - _cyc[2011]) / _rise <= 0.55), 1, 0)
check("finale: cyclist cases change % 2011-2021", (_cyc[2021]/_cyc[2011]-1)*100, 51); check("finale: cyclist cases 2011", _cyc[2011], 5391, 0); check("finale: cyclist cases 2021", _cyc[2021], 8163, 0)
check("finale: 65+ cases 2011", _old[2011], 3874, 0); check("finale: 65+ cases 2021", _old[2021], 5476, 0); check("finale: 65+ change %", (_old[2021]/_old[2011]-1)*100, 41)
check("finale: 65+ share of all cases in 2011 %", _old[2011]/_tot[2011]*100, 11.4, 0.05); check("finale: 65+ net rise (cases)", _old[2021] - _old[2011], 1602, 0); check("finale: 65+ share of the net rise %", (_old[2021]-_old[2011])/_rise*100, 29, 0.5)
check("finale: cyclists aged 65+ 2011", _c65[2011], 327, 0); check("finale: cyclists aged 65+ 2021", _c65[2021], 1034, 0)
check("finale: share of the 2011-2021 rise reached by 2017 %", (_tot[2017] - _tot[2011]) / _rise * 100, 97, 0.5); check("finale: 2017 to 2021 change %", (_tot[2021]/_tot[2017]-1)*100, 0.4, 0.05)
check("finale: national total 2017", _tot[2017], 39339, 0)
# --- v20 part 2C: chapter Where (js/where.js): state rate lollipop 2021, remoteness index lines, Missing class ---
_st = _pd.read_csv(os.path.join(d, "state_year.csv")); _s21 = _st[_st.year == 2021].set_index("state"); _s11 = _st[_st.year == 2011].set_index("state")
for _s, _r in [("NT", 286.1), ("Qld", 200.3), ("Vic", 170.0), ("ACT", 163.5), ("SA", 146.0), ("Tas", 141.9), ("WA", 129.8), ("NSW", 111.2)]: check(f"where lollipop: {_s} 2021 rate per 100,000", _s21.loc[_s, "rate_per_100k"], _r, 0.05)
check("where lollipop: sorted order = NT, Qld, Vic, ACT, SA, Tas, WA, NSW (1 = yes)", int(list(_s21.sort_values("rate_per_100k", ascending=False).index) == ["NT", "Qld", "Vic", "ACT", "SA", "Tas", "WA", "NSW"]), 1, 0)
check("where lollipop: states with series_break = 1 in 2021 (Vic, NSW)", int(_s21.series_break.sum()), 2, 0); check("where lollipop: Vic and NSW are the flagged states (1 = yes)", int(set(_s21[_s21.series_break == 1].index) == {"Vic", "NSW"}), 1, 0)
check("where lollipop: no break in 2011 rows (diamond rule uses 'any break in 2011-2021')", int(_s11.series_break.sum()), 0, 0)
_cmp = _s21[_s21.series_break == 0].rate_per_100k
check("where title: highest state is NT (1 = yes)", int(_s21.rate_per_100k.idxmax() == "NT"), 1, 0); check("where title: lowest CONSISTENT state is WA (1 = yes)", int(_cmp.idxmin() == "WA"), 1, 0); check("where title: WA rate rounds to 130", _cmp.min(), 130, 0.5); check("where title: NT rate rounds to 286", _s21.rate_per_100k.max(), 286, 0.5)
check("where lollipop: NSW is lower than WA but flagged, so never called lowest (1 = yes)", int(_s21.loc["NSW", "rate_per_100k"] < _cmp.min()), 1, 0)
check("where lollipop: 6 states get a 2011 diamond", len(_cmp), 6, 0)
_rm = _pd.read_csv(os.path.join(d, "national_year_remoteness.csv")).pivot(index="year", columns="remoteness", values="hospitalisations")
for _k, _a, _b, _c in [("Major Cities", 21870, 26355, 21), ("Regional", 10461, 11407, 9), ("Remote", 1156, 1114, -4)]:
    check(f"where remoteness: {_k} 2011 cases", _rm.loc[2011, _k], _a, 0); check(f"where remoteness: {_k} 2021 cases", _rm.loc[2021, _k], _b, 0); check(f"where remoteness: {_k} change % 2011-2021 (title)", (_rm.loc[2021, _k]/_rm.loc[2011, _k]-1)*100, _c)
for _k, _i in [("Major Cities", 121), ("Regional", 109), ("Remote", 96), ("Missing", 115)]: check(f"where remoteness: {_k} index 2021 (end label)", _rm.loc[2021, _k]/_rm.loc[2011, _k]*100, _i, 0.5)
check("where remoteness: Missing 2011 = national total minus the three classes", _tot[2011] - _rm.loc[2011, ["Major Cities", "Regional", "Remote"]].sum(), 546, 0); check("where remoteness: Missing 2011 cases (CSV)", _rm.loc[2011, "Missing"], 546, 0)
check("where remoteness: Missing 2021 cases", _rm.loc[2021, "Missing"], 629, 0); check("where remoteness: Missing 2021 = national total minus the three classes", _tot[2021] - _rm.loc[2021, ["Major Cities", "Regional", "Remote"]].sum(), 629, 0)
check("where remoteness: Missing strip axis 0-1,200 contains the maximum (1 = yes)", int(_rm["Missing"].max() <= 1200), 1, 0); check("where remoteness: Missing peak (2019)", _rm["Missing"].max(), 1167, 0)
_idx3 = (_rm[["Major Cities", "Regional", "Remote"]] / _rm.loc[2011, ["Major Cities", "Regional", "Remote"]] * 100)
check("where remoteness: main axis 90-130 contains the three index lines (min)", float(_idx3.min().min()), 91.2, 0.05); check("where remoteness: main axis contains the three index lines (max)", float(_idx3.max().max()), 121.4, 0.05)
check("where remoteness: 'about 1,100' Remote cases (small base)", _rm.loc[[2011, 2021], "Remote"].mean(), 1100, 60)
# --- v20 part 3: chapter Smaller groups (js/small.js chart, js/config.js underPct): shares and thresholds are COMPUTED, never typed ---
_under = lambda v: next((t for t in [0.5, 1, 2, 5, 10, 25, 50] if v < t), 100)  # same helper as underPct() in js/config.js
_S = _sh.copy(); _S["g"] = _S.road_user.map(_ng); _SA = _S.groupby(["g", "year"]).hospitalisations.sum().unstack(); _SP = _SA / _SA.sum() * 100
check("small vans: share of all cases 2021 % (text: 0.9)", _SP.loc["Pick-up / van", 2021], 0.9, 0.05)
check("small vans: threshold in the text 'under N%' (computed, N = 1)", _under(_SP.loc["Pick-up / van", 2021]), 1, 0); check("small vans: share is NOT under 0.5 (so the text must not say that) (1 = true)", int(_SP.loc["Pick-up / van", 2021] >= 0.5), 1, 0)
check("small buses: share of all cases 2021 % (0.43)", _SP.loc["Bus occupant", 2021], 0.43, 0.005)
check("small buses: threshold in the text 'under N%' (computed, N = 0.5)", _under(_SP.loc["Bus occupant", 2021]), 0.5, 0)
check("small heavy: share of all cases 2021 % (1.2)", _SP.loc["Heavy transport", 2021], 1.2, 0.05); check("small heavy: threshold would be 2 (not typed in the text)", _under(_SP.loc["Heavy transport", 2021]), 2, 0)
check("small vans: share was under 1% in EVERY year 2011-2021 (1 = yes)", int((_SP.loc["Pick-up / van"] < 1).all()), 1, 0); check("small buses: share was NOT under 0.5% in every year (so the sentence is about 2021 only) (1 = yes)", int(not (_SP.loc["Bus occupant"] < 0.5).all()), 1, 0)
for _g, _a2, _b2, _c2, _i2 in [("Pick-up / van", 247, 341, 38, 138), ("Heavy transport", 562, 475, -15, 85), ("Bus occupant", 214, 169, -21, 79)]:
    check(f"small chart: {_g} cases 2011", _SA.loc[_g, 2011], _a2, 0); check(f"small chart: {_g} cases 2021", _SA.loc[_g, 2021], _b2, 0)
    check(f"small chart: {_g} change % (title)", (_SA.loc[_g, 2021]/_SA.loc[_g, 2011]-1)*100, _c2); check(f"small chart: {_g} index 2021 (end label)", _SA.loc[_g, 2021]/_SA.loc[_g, 2011]*100, _i2, 0.5)
_ix = _SA.loc[["Pick-up / van", "Heavy transport", "Bus occupant"]].div(_SA.loc[["Pick-up / van", "Heavy transport", "Bus occupant"], 2011], axis=0) * 100
check("small chart: y axis 70-140 (rounded to 10s) contains every index value (min)", float(_ix.min().min()), 78.5, 3); check("small chart: y axis contains every index value (max)", float(_ix.max().max()), 138, 3)
check("small chart: combined share of the three groups 2021 % (bridge text)", _SP.loc[["Pick-up / van", "Heavy transport", "Bus occupant"], 2021].sum(), 2.5, 0.05)
print("\nALL PASS" if ok else "\nSOME CHECKS FAILED"); sys.exit(0 if ok else 1)
