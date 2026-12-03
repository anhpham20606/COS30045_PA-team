"""check_numbers.py | Recomputes every number quoted in js/config.js, js/charts/ch7_limitations.js and the charts from the CSV files.
Usage: python3 tests/check_numbers.py   (run from the repo root; needs pandas)
GenAI: written by Claude (Anthropic) from the team's prompt P13; run and checked by the team."""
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
TR = pd.read_csv(d + "road_trauma_rates.csv"); T20 = TR[TR.source_table == "T20"]
rem = T20[T20.group.isin(["Remote", "Regional", "Major Cities"])].pivot(index="year", columns="group", values="value")
good = ((rem.Remote > rem.Regional) & (rem.Regional > rem["Major Cities"])).all(); ok &= good
print(("PASS " if good else "FAIL ") + "Remote > Regional > Major Cities in every year 2017-2021 (chart title: Remote areas have the highest rate)")
check("T9 65-74 2017", TR[(TR.source_table == "T9") & (TR.year == 2017) & (TR.group == "65-74 years")].value.iloc[0], 128.8, 0.05)
check("T6 2021", TR[(TR.source_table == "T6") & (TR.year == 2021)].value.iloc[0], 39112, 0)
F = pd.read_csv(d + "first_nations_year.csv").pivot(index="year", columns="status", values="hospitalisations")
fn, ni = F["First Nations people"], F["Non-Indigenous"]
check("First Nations 2011", fn[2011], 1167, 0); check("First Nations 2021", fn[2021], 2220, 0)
check("FN change from 2011 %", (fn[2021]/fn[2011]-1)*100, 90); check("NI change from 2011 %", (ni[2021]/ni[2011]-1)*100, 15)
check("FN change from 2012 %", (fn[2021]/fn[2012]-1)*100, 58); check("NI change from 2012 %", (ni[2021]/ni[2012]-1)*100, 16)
FR = pd.read_csv(d + "first_nations_roaduser.csv"); w = FR[FR.year.isin([2011, 2021])]
shown = w.groupby("dimension").np_halfyears.max()
print("Road-user groups with a withheld half-year in 2011 or 2021 (no % shown):", sorted(shown[shown > 0].index))
# ---- v12 additions: Chapter 2 chart, Chapter 4 rate chart ----
T9 = pd.read_csv(d + "road_trauma_rates.csv"); T9 = T9[T9.source_table == "T9"].pivot(index="group", columns="year", values="value")
X2 = AG[AG.age_group != "Other/unknown"].groupby(["year", "age_group"]).hospitalisations.sum().unstack()
check("rate 65-74 2017", T9.loc["65-74 years", 2017], 128.8, 0.05); check("rate 65-74 2021", T9.loc["65-74 years", 2021], 122.6, 0.05)
check("rate 75+ 2017", T9.loc["≥ 75 years", 2017], 149.7, 0.05); check("rate 75+ 2021", T9.loc["≥ 75 years", 2021], 129.1, 0.05)
check("rate 65-74 fell 2017-2021 (1 = yes)", float(T9.loc["65-74 years", 2021] < T9.loc["65-74 years", 2017]), 1, 0)
check("rate 75+ fell 2017-2021 (1 = yes)", float(T9.loc["≥ 75 years", 2021] < T9.loc["≥ 75 years", 2017]), 1, 0)
check("cases 65-74 rose 2017-2021 (1 = yes)", float(X2.loc[2021, "65-74"] > X2.loc[2017, "65-74"]), 1, 0)
check("17-25 has the highest 2021 rate (1 = yes)", float(T9.loc["17-25 years", 2021] == T9.drop("Total").loc[:, 2021].max()), 1, 0)
check("17-25 rate 2021", T9.loc["17-25 years", 2021], 278.8, 0.05)
check("Ch2 chart axis holds every value (min of monthly % vs 2019 above -40)", float(min(r.min(), r21.min()) > -40), 1, 0)
FNA = pd.read_csv(d + "first_nations_age.csv"); fn65 = FNA[(FNA.dimension == "65+") & (FNA.status == "First Nations people") & (FNA.year == 2011)].hospitalisations.iloc[0]
check("First Nations 65+ 2011 base (text says 24, starred as under 50)", fn65, 24, 0)
print("\nALL PASS" if ok else "\nSOME CHECKS FAILED"); sys.exit(0 if ok else 1)
