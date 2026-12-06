"""Build CHEM 107 · MOCK EXAM (review id `chem-mock-final`).

The professor's 45-question mock final, transcribed in exam order with the
original a–d choice order. Keys come from the highlighted answer key (KEY below)
and are never changed here: every numerical answer is recomputed and asserted
against the keyed choice, and each conceptual key was re-solved by hand.
Figures for Q2, Q11 and Q39 are crops of the question pages in
figures/chem-mock/. The PDFs, cover page and answer sheet are not published.

Questions are filed by chapter (section `CHEM n`). Run this before
scripts/build-chem-final.py, which tags them into Final Review EPIC.
Deterministic and safe to re-run: it replaces only its own items and keeps any
`extraReviews` tags already on them.

Run: python3 scripts/build-chem-mock.py
"""
from pathlib import Path
import json
import math

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data.json'
MOCK = 'chem-mock-final'
VERSION = 'chem-mock-2026-12-06'
# Highlighted answers on the professor's mock final key, Q1–Q45.
KEY = 'BBADBABCBDBCDDBBCDBADDCDCBCDACCBBACCBABCCCCDD'
assert len(KEY) == 45

D = json.loads(DATA.read_text(encoding='utf-8'))
old_tags = {q['id']: q['extraReviews'] for q in D['questions'] if q.get('review') == MOCK and q.get('extraReviews')}
D['questions'] = [q for q in D['questions'] if q.get('review') != MOCK]
D['reviews'] = [r for r in D['reviews'] if r['id'] != MOCK]


def close(a, b, rel=0.005):
    assert abs(a - b) <= rel * abs(b), (a, b)


Q = []


def add(n, ch, title, body, choices, why, traps, figure=None, alt=None):
    """`traps` maps a wrong letter to why that choice is a mistake."""
    ci = ord(KEY[n - 1]) - 65
    assert len(choices) == 4 and len(set(choices)) == 4, n
    assert KEY[n - 1] not in traps and set(traps) <= set('ABCD'), n
    body = body if isinstance(body, list) else [body]
    lead = f'{KEY[n - 1]}. {choices[ci]}'
    x = dict(id=f'CHEM-MF-{n:02}', review=MOCK, section=f'CHEM {ch}', title=title, kind='mcq',
             source='Mock final exam', sourceQuestion=n, practiceSet='chem-mock-source',
             choices=choices, correctChoices=[ci], choiceVersion=VERSION, body=body,
             answer={'blocks': [lead, why], 'text': lead + '\n\n' + why},
             choiceRationale={str(ord(k) - 65): v for k, v in sorted(traps.items())})
    if figure:
        x['figure'] = f'figures/chem-mock/{figure}'
        x['figureAlt'] = alt
        assert (ROOT / x['figure']).is_file(), x['figure']
    if f'CHEM-MF-{n:02}' in old_tags:
        x['extraReviews'] = old_tags[f'CHEM-MF-{n:02}']
    Q.append(x)


R_ATM, R, NA, H, C = 0.0821, 8.314, 6.022e23, 6.63e-34, 3.00e8   # course formula sheet
AM = dict(H=1.00794, C=12.0107, O=15.9994, Cl=35.4527, Mn=54.938049)   # exam periodic table

# 1 ------------------------------------------------------------------------
q1, q2, q3 = 15 * 4.184 * 95, 15 * 2260, 15 * 2.03 * 5
close((q1 + q2 + q3) / 1000, 40.0)
close(15 * 2.03 * 100 / 1000, 3.04)
add(1, 9, 'Heating water through boiling',
    ['How much energy does it take to warm 15 g of water from 5 °C to 105 °C?',
     {'math': r'\begin{array}{l}C_{\text{liq}} = 4.184\ \mathrm{J/(g\cdot{}^\circ C)}\\ C_{\text{gas}} = 2.03\ \mathrm{J/(g\cdot{}^\circ C)}\\ T_{\text{boil}} = 100\ {}^\circ\mathrm C\\ \Delta H_{\text{vap}} = 2260\ \mathrm{J/g}\end{array}'}],
    ['4.18 kJ', '40.0 kJ', '3.04 kJ', '33.9 kJ'],
    f'Heat it in three steps. Liquid 5 → 100 °C: 15 × 4.184 × 95 = {q1 / 1000:.2f} kJ. Boiling at 100 °C: 15 × 2260 = '
    f'{q2 / 1000:.1f} kJ. Steam 100 → 105 °C: 15 × 2.03 × 5 = {q3 / 1000:.3f} kJ. Total = {(q1 + q2 + q3) / 1000:.1f} kJ; '
    'vaporization is most of it.',
    {'A': 'Too small: warming the liquid to 100 °C alone takes 5.96 kJ, and boiling adds 33.9 kJ.',
     'C': '15 × 2.03 × 100 = 3.04 kJ uses the steam heat capacity for the whole range and skips boiling.',
     'D': '15 × 2260 J = 33.9 kJ is only the boiling step; the liquid and the steam still have to warm.'})

# 2 ------------------------------------------------------------------------
add(2, 8, 'Which molecule hydrogen bonds?',
    'Which of the following species is capable of hydrogen bonding as a pure substance?',
    ['Structure a (H₂C=O)', 'Structure b (CH₃NH₂)', 'Structure c (CH₃OCH₃)', 'All of these'],
    'A hydrogen bond needs H covalently bonded to N, O or F (the donor) and a lone pair on N, O or F (the acceptor). '
    'Only CH₃NH₂ has an N–H bond, so only it hydrogen bonds with itself. In H₂C=O and CH₃OCH₃ every H is on carbon: '
    'their O lone pairs can accept a hydrogen bond (from water, say), but neither molecule can donate one.',
    {'A': 'Both H atoms are bonded to C. The O can accept a hydrogen bond, but there is no O–H to donate one.',
     'C': 'Every H is on a carbon. The ether O has lone pairs but no O–H.',
     'D': 'Only structure b has an N–H, O–H or F–H bond.'},
    'q02.png', 'Three Lewis structures. a) formaldehyde: C double-bonded to O (two lone pairs) and bonded to two H. '
    'b) methylamine: a CH₃ group bonded to N, which has one lone pair and two H. '
    'c) dimethyl ether: two CH₃ groups bonded to an O with two lone pairs.')

# 3 ------------------------------------------------------------------------
dh3 = -2440 / 2 + 1184 / 2 + 234
assert dh3 == -394
add(3, 9, 'Hess’s law for burning carbon',
    ['Given the data below, find ΔH of the following reaction: C(s, gr) + O₂(g) → CO₂(g).',
     {'math': r'\begin{array}{ll}\mathrm{SrO}(s) + \mathrm{CO_2}(g) \rightarrow \mathrm{SrCO_3}(s) & \Delta H = -234\ \mathrm{kJ}\\ 2\,\mathrm{SrO}(s) \rightarrow 2\,\mathrm{Sr}(s) + \mathrm{O_2}(g) & \Delta H = +1184\ \mathrm{kJ}\\ 2\,\mathrm{SrCO_3}(s) \rightarrow 2\,\mathrm{Sr}(s) + 2\,\mathrm C(s,\text{gr}) + 3\,\mathrm{O_2}(g) & \Delta H = +2440\ \mathrm{kJ}\end{array}'}],
    ['−394 kJ', '−1216 kJ', '+952 kJ', '+2148 kJ'],
    'Reverse and halve equation 3: Sr + C + 3/2 O₂ → SrCO₃, ΔH = −1220 kJ. Halve equation 2: SrO → Sr + ½ O₂, '
    'ΔH = +592 kJ. Reverse equation 1: SrCO₃ → SrO + CO₂, ΔH = +234 kJ. Sr, SrO, SrCO₃ and ½ O₂ cancel, leaving '
    'C + O₂ → CO₂ with ΔH = −1220 + 592 + 234 = −394 kJ.',
    {'B': 'Recheck the factors: halving an equation halves its ΔH, and reversing it flips the sign. The three adjusted '
          'values are −1220, +592 and +234 kJ.',
     'C': 'Burning carbon releases heat, so ΔH must be negative. Equation 3 enters reversed and halved (−1220 kJ).',
     'D': 'A positive ΔH means equation 3 was used as written. It must be reversed and halved: −1220 kJ.'})

# 4 ------------------------------------------------------------------------
add(4, 12, 'Temperature, K and volume for NO₂ ⇌ N₂O₄',
    ['For the reaction below at equilibrium, if temperature is increased, the value of K will ________. If the volume '
     'is increased, the equilibrium will shift to the ________ to compensate for the change.',
     {'math': r'2\,\mathrm{NO_2}(g) \rightleftharpoons \mathrm{N_2O_4}(g) \qquad \Delta H = -57.2\ \mathrm{kJ}'}],
    ['increase, right', 'increase, left', 'decrease, right', 'decrease, left'],
    'ΔH < 0, so heat acts as a product: raising T shifts the equilibrium left, and K for an exothermic reaction '
    'decreases. A larger volume lowers the pressure, so the equilibrium shifts toward more moles of gas: 2 mol NO₂ on '
    'the left versus 1 mol N₂O₄ on the right. Left.',
    {'A': 'K rises with temperature only for an endothermic reaction, and a larger volume favors the side with more '
          'gas moles (the left).',
     'B': 'K falls when an exothermic reaction is heated.',
     'C': 'K does decrease, but a larger volume favors the side with more gas moles: 2 NO₂ on the left.'})

# 5 ------------------------------------------------------------------------
close(math.log(3.0 / 2.0) / math.log(0.018 / 0.012), 1.0, 1e-9)
close(math.log(8.0 / 2.0) / math.log(0.024 / 0.012), 2.0, 1e-9)
add(5, 11, 'Reaction order from initial rates',
    ['What is the reaction order with respect to ClO₂(aq)?',
     {'math': r'2\,\mathrm{ClO_2}(aq) + 2\,\mathrm{OH^-}(aq) \rightarrow \mathrm{ClO_3^-}(aq) + \mathrm{ClO_2^-}(aq) + \mathrm{H_2O}(l)'},
     {'math': r'\begin{array}{c|c|c|c}\text{Trial}&[\mathrm{ClO_2}]\ (\mathrm M)&[\mathrm{OH^-}]\ (\mathrm M)&\text{Rate}\ (\mathrm{M/s})\\\hline 1&0.012&0.012&2.0\times10^{-4}\\ 2&0.018&0.012&3.0\times10^{-4}\\ 3&0.012&0.024&8.0\times10^{-4}\end{array}'}],
    ['Zeroth order', 'First order', 'Second order', 'Cannot be determined'],
    'Trials 1 and 2 hold [OH⁻] fixed. [ClO₂] rises by 0.018/0.012 = 1.5 and the rate rises by 3.0/2.0 = 1.5, so '
    '1.5ᵐ = 1.5 and m = 1. (Trials 1 and 3 show second order in OH⁻: doubling [OH⁻] quadruples the rate.)',
    {'A': 'The rate changed when [ClO₂] changed (trials 1 → 2), so the order is not zero.',
     'C': 'Second order is the order in OH⁻ (trials 1 → 3). For ClO₂ a 1.5× increase gives a 1.5× rate, not 2.25×.',
     'D': 'Trials 1 and 2 change only [ClO₂], which isolates its order.'})

# 6 ------------------------------------------------------------------------
add(6, 11, 'Rate law from the slow step',
    ['The elementary steps for the formation of nitrogen and water from nitric oxide and hydrogen are given below. '
     'What is the overall rate law for this reaction?',
     {'math': r'\begin{array}{ll}2\,\mathrm{NO}(g) \rightarrow \mathrm{N_2O_2}(g) & \text{slow}\\ \mathrm{N_2O_2}(g) + \mathrm{H_2}(g) \rightarrow \mathrm{N_2O}(g) + \mathrm{H_2O}(g) & \text{fast}\\ \mathrm{N_2O}(g) + \mathrm{H_2}(g) \rightarrow \mathrm{N_2}(g) + \mathrm{H_2O}(g) & \text{fast}\end{array}'}],
    [r'Rate = \(k[\mathrm{NO}]^2\)', r'Rate = \(k[\mathrm{NO}][\mathrm{H_2}]\)', r'Rate = \(k[\mathrm{NO}]^2[\mathrm{H_2}]\)',
     r'Rate = \(k[\mathrm{NO}]^2[\mathrm{H_2}]^2\)'],
    'The slow first step is rate-determining, and because it is elementary its rate law follows its coefficients: '
    'rate = k[NO]². H₂ enters only in the fast steps after it, so it does not appear.',
    {'B': 'The slow step involves two NO molecules and no H₂.',
     'C': 'This would be right only if H₂ took part in the slow step.',
     'D': 'This copies the overall equation (2 NO + 2 H₂ → N₂ + 2 H₂O). Rate laws come from the slow step, not the '
          'overall coefficients.'})

# 7 ------------------------------------------------------------------------
ds7 = R * math.log(0.5 / 1.5)
add(7, 10, 'Process with negative ΔS',
    'For which process is ΔS negative?',
    ['Evaporation of 1 mol of CCl₄(l)', 'Compressing 1 mole of Ne at constant temperature from 1.5 L to 0.5 L',
     'Mixing 5 mL ethanol with 25 mL of water', 'Raising the temperature of 100 g Cu from 275 K to 295 K'],
    f'Squeezing a gas into a third of its volume at constant T leaves its atoms fewer positions: ΔS = nR ln(V₂/V₁) = '
    f'(1)(8.314) ln(0.5/1.5) = {ds7:.2f} J/K. Evaporation, mixing and heating all increase entropy.'.replace('-', '−'),
    {'A': 'Liquid → gas greatly increases entropy.',
     'C': 'Mixing spreads each liquid through a larger volume, so ΔS > 0.',
     'D': 'Heating increases the motion of the atoms, so ΔS > 0.'})

# 8 ------------------------------------------------------------------------
fr = {'CH₄': AM['C'] / (AM['C'] + 4 * AM['H']), 'CCl₄': AM['C'] / (AM['C'] + 4 * AM['Cl']),
      'C₂H₄': 2 * AM['C'] / (2 * AM['C'] + 4 * AM['H']), 'CH₂Cl₂': AM['C'] / (AM['C'] + 2 * AM['H'] + 2 * AM['Cl'])}
assert max(fr, key=fr.get) == 'C₂H₄'
p8 = {k: f'{100 * v:.3g}' for k, v in fr.items()}
add(8, 3, 'Greatest mass of carbon',
    'Which of the following substances contains the greatest mass of carbon?',
    ['100 g CH₄', '100 g CCl₄', '100 g C₂H₄', '100 g CH₂Cl₂'],
    f'The samples weigh the same, so compare mass percent carbon: CH₄ {p8["CH₄"]}%, CCl₄ {p8["CCl₄"]}%, C₂H₄ '
    f'{p8["C₂H₄"]}%, CH₂Cl₂ {p8["CH₂Cl₂"]}%. 100 g of C₂H₄ holds {p8["C₂H₄"]} g of carbon.',
    {'A': f'CH₄ is {p8["CH₄"]}% carbon. C₂H₄ has fewer H per C, so it is richer in carbon ({p8["C₂H₄"]}%).',
     'B': f'The heavy Cl atoms make CCl₄ only {p8["CCl₄"]}% carbon.',
     'D': f'CH₂Cl₂ is only {p8["CH₂Cl₂"]}% carbon.'})

# 9 ------------------------------------------------------------------------
add(9, 2, 'Particles in ¹⁹⁷Au⁺',
    'A cation of the most common isotope of gold, ¹⁹⁷Au⁺, has ________ protons, ________ neutrons, and ________ electrons.',
    ['118, 79, 78', '79, 118, 78', '79, 197, 79', '118, 197, 79'],
    'Gold is element 79: 79 protons. Neutrons = 197 − 79 = 118. A +1 cation has lost one electron: 79 − 1 = 78.',
    {'A': 'Protons and neutrons are swapped: the atomic number (79) counts protons.',
     'C': '197 is the mass number (protons + neutrons), and a +1 ion has 78 electrons, not 79.',
     'D': 'The atomic number 79 counts protons; 197 is protons plus neutrons.'})

# 10 -----------------------------------------------------------------------
# Interpolate the boundaries at 158 K: liquid-gas (ln P linear in 1/T) and solid-liquid (linear).
p_vap = math.exp(math.log(0.37) + (1 / 152.0 - 1 / 158) / (1 / 152.0 - 1 / 165.0) * math.log(1 / 0.37))
p_melt = 0.37 + (158 - 152.0) / (161.3 - 152.0) * (1 - 0.37)
assert 0.2 < 0.37 and 152.0 < 158 < 161.3 and p_vap < p_melt
add(10, 8, 'Compressing a gas on a phase diagram',
    ['Use the information in the table below to sketch a phase diagram of unknown element X. Then use the phase '
     'diagram to answer the following question.',
     {'math': r'\begin{array}{l|l}\text{Normal melting point} & 161.3\ \mathrm K\\ \text{Normal boiling point} & 165.0\ \mathrm K\\ \text{Triple point} & 0.37\ \mathrm{atm},\ 152.0\ \mathrm K\\ \text{Critical point} & 57.6\ \mathrm{atm},\ 289.7\ \mathrm K\end{array}'},
     'Fill in the blank: When a sample of X starting at 0.2 atm and 158 K is compressed (increased pressure) at '
     'constant temperature, the first phase change observed is ________.'],
    ['Sublimation', 'Melting', 'Freezing', 'Condensation'],
    'Three boundaries leave the triple point (152.0 K, 0.37 atm): solid–gas below it, liquid–gas up to the normal '
    'boiling point (165.0 K, 1 atm), and solid–liquid up through the normal melting point (161.3 K, 1 atm). At 0.2 atm '
    '(below the triple-point pressure) and 158 K (above the triple-point temperature), X is a gas. Compressing at '
    f'158 K first reaches the liquid–gas curve (roughly {p_vap:.1f} atm), so the gas condenses. Only at a higher '
    f'pressure (roughly {p_melt:.1f} atm) does it cross the solid–liquid line and freeze.',
    {'A': 'Sublimation is solid → gas. The sample starts as a gas, and compression pushes it toward denser phases.',
     'B': 'Melting is solid → liquid, but the sample starts as a gas.',
     'C': 'Freezing does happen, but only after the gas condenses at a lower pressure.'})

# 11 -----------------------------------------------------------------------
add(11, 6, 'Identifying an element from ionization energies',
    'The graph below shows the first 3 ionization energies for Na, Mg, and Al. Which element is represented by the '
    'labeled curve A?',
    ['Na', 'Mg', 'Al', 'Cannot be determined from the data'],
    'A large jump appears once the valence shell is empty and a core electron must be removed. Curve A climbs gently '
    'from IE₁ to IE₂, then jumps about fivefold at IE₃, so its atom has two valence electrons: Mg ([Ne]3s²). The green '
    'curve jumps at IE₂ (one valence electron: Na); the blue curve has no jump through IE₃ (three valence electrons: Al).',
    {'A': 'Na has one valence electron, so its big jump comes at IE₂: that is the green curve.',
     'C': 'Al has three valence electrons, so it shows no big jump through IE₃: that is the blue curve.',
     'D': 'Where the big jump falls tells how many valence electrons the atom has.'},
    'q11.png', 'Line graph of ionization energy (0–8000 kJ/mol) against number of electrons removed (1–3). Curve A '
    '(orange) rises slowly from about 740 to about 1450 kJ/mol, then jumps to about 7700 kJ/mol for the third electron. '
    'A green curve jumps from about 500 to about 4560 kJ/mol at the second electron and reaches about 6900 kJ/mol. '
    'A blue curve rises steadily from about 580 to about 1820 to about 2750 kJ/mol.')

# 12 -----------------------------------------------------------------------
add(12, 5, 'Helium and oxygen balloons',
    'Consider a balloon filled with helium, He (MM: 4.00 g/mol), and a balloon filled with oxygen, O₂ (MM: 32.00 g/mol). '
    'The balloons have been filled to identical volumes under identical temperature and pressure conditions. Both '
    'gases may be considered to be ideal. Which of the following statements is true?',
    ['When the temperature of both balloons decreases, the volume of both balloons increases.',
     'The helium balloon contains more moles of gas than the oxygen balloon.',
     'The weight of the helium balloon is lighter than the weight of the oxygen balloon.',
     'When the pressure of both balloons increases, the volume of the two balloons increases.'],
    'Equal P, V and T mean equal moles (n = PV/RT, Avogadro’s law). Mass = n × MM, so the helium holds 4.00/32.00 = 1/8 '
    'the mass of the oxygen.',
    {'A': 'V ∝ T (Charles’s law): cooling shrinks both balloons.',
     'B': 'The same P, V and T give the same number of moles, whatever the gas.',
     'D': 'V ∝ 1/P (Boyle’s law): raising the pressure shrinks both balloons.'})

# 13 -----------------------------------------------------------------------
v = {g: math.sqrt(3 * R * T / (mm / 1000)) for g, (mm, T) in
     {'Ar': (39.95, 300), 'Ne': (20.18, 400), 'Kr': (83.80, 300), 'He': (4.00, 400)}.items()}
assert max(v, key=v.get) == 'He'
add(13, 5, 'Fastest average molecular speed',
    'Which of the following gases will have the highest average molecular speed?',
    ['0.100 mol Ar (39.95 g/mol) at 300 K in a 1 L container', '0.100 mol Ne (20.18 g/mol) at 400 K in a 1 L container',
     '0.100 mol Kr (83.80 g/mol) at 300 K in a 1 L container', '0.100 mol He (4.00 g/mol) at 400 K in a 1 L container'],
    f'Molecular speed depends only on T and molar mass: v_rms = √(3RT/MM); the amount and container are the same for '
    f'all four. He at 400 K: √(3 × 8.314 × 400 / 0.00400) = {v["He"]:.0f} m/s, versus Ne {v["Ne"]:.0f}, Ar '
    f'{v["Ar"]:.0f} and Kr {v["Kr"]:.0f} m/s. The lightest gas at the higher temperature is fastest.',
    {'A': f'Ar is ten times heavier than He and colder: about {v["Ar"]:.0f} m/s.',
     'B': f'Ne is at 400 K too, but it is five times heavier than He: about {v["Ne"]:.0f} m/s.',
     'C': f'Kr is the heaviest gas, at the lower temperature: the slowest, about {v["Kr"]:.0f} m/s.'})

# 14 -----------------------------------------------------------------------
dh14 = 12.0 / 44 * -2220
close(dh14, -605)
close(-2220 * 44 / 12.0, -8140, 0.001)
add(14, 9, 'Enthalpy of burning 12.0 g of propane',
    r'The molar enthalpy of combustion (\(\Delta H_{\text{rxn}}\)) for propane C₃H₈ is −2220 kJ/mol. Write and balance '
    'the chemical equation for the combustion of propane, then calculate the change in enthalpy when 12.0 g of propane '
    '(MM: 44 g/mol) is reacted with excess oxygen.',
    ['−8140 kJ', '−2220 kJ', '−1110 kJ', '−605 kJ'],
    'C₃H₈(g) + 5 O₂(g) → 3 CO₂(g) + 4 H₂O. The −2220 kJ is per mole of propane, whose coefficient is 1. '
    f'12.0 g ÷ 44 g/mol = {12.0 / 44:.3f} mol, so ΔH = {12.0 / 44:.3f} mol × (−2220 kJ/mol) = −605 kJ.',
    {'A': '−2220 × 44/12.0 = −8140 kJ inverts the mass ratio; 12.0 g is less than one mole.',
     'B': '−2220 kJ is for a full mole (44 g); only 12.0 g burns.',
     'C': '−1110 kJ would be half a mole (22 g); 12.0 g is 0.273 mol.'})

# 15 -----------------------------------------------------------------------
lam = H * C / 4.88e-20
close(lam, 4.08e-6)
close(1.097e7 * (1 / 16 - 1 / 25), 2.47e5)
add(15, 6, 'Wavelength of an n = 5 → 4 photon',
    'What is the wavelength of light that is emitted when an excited electron in the hydrogen atom falls from n = 5 to '
    'n = 4? The photon that is emitted has 4.88 × 10⁻²⁰ J of energy.',
    ['2.47 × 10⁵ m', '4.08 × 10⁻⁶ m', '4.90 × 10⁻²⁰ m', '1.46 × 10⁻⁶ m'],
    'λ = hc/E = (6.63 × 10⁻³⁴ J·s)(3.00 × 10⁸ m/s) ÷ (4.88 × 10⁻²⁰ J) = 4.08 × 10⁻⁶ m (4080 nm, infrared).',
    {'A': 'About 2.47 × 10⁵ is 1/λ in m⁻¹ (E/hc, or the Rydberg formula for 5 → 4), not λ.',
     'C': 'This is close to the photon energy in joules, not a wavelength.',
     'D': 'This does not follow from λ = hc/E with these values.'})

# 16 -----------------------------------------------------------------------
add(16, 7, 'O–S–O angle in sulfate',
    'Draw a Lewis dot structure for SO₄²⁻. Predict the molecular geometry. What is the approximate O–S–O bond angle?',
    ['90°', '109.5°', '120°', '180°'],
    'SO₄²⁻ has 6 + 4(6) + 2 = 32 valence electrons. S bonds to four O atoms and has no lone pair, so its four electron '
    'domains are tetrahedral and the O–S–O angle is 109.5°. Drawing S=O double bonds does not change the shape.',
    {'A': '90° angles belong to square planar or octahedral arrangements; S here has four electron domains.',
     'C': '120° needs three electron domains (trigonal planar); S has four.',
     'D': '180° needs two electron domains (linear).'})

# 17 -----------------------------------------------------------------------
q_fe = 53.3 * 0.444 * (85.58 - 19.68)
q_w = 75.0 * 4.184 * (19.68 - 16.95)
c_cal = (q_fe - q_w) / (19.68 - 16.95)
close(c_cal, 257)
add(17, 9, 'Heat capacity of a calorimeter',
    'A calorimeter contains 75.0 g of water with an initial temperature of 16.95 °C. A 53.3 g sample of iron initially '
    'at 85.58 °C is placed in the calorimeter. The final temperature is 19.68 °C. Calculate the heat capacity of the '
    'calorimeter in J/°C. The specific heat capacities of water and iron are 4.184 J/g°C and 0.444 J/g°C, respectively.',
    ['−257 J/°C', '−383 J/°C', '257 J/°C', '383 J/°C'],
    f'Heat lost by the iron: 53.3 × 0.444 × (85.58 − 19.68) = {q_fe:.0f} J. Heat gained by the water: 75.0 × 4.184 × '
    f'(19.68 − 16.95) = {q_w:.0f} J. The calorimeter absorbed the rest, {q_fe - q_w:.0f} J, while warming 2.73 °C: '
    f'C_cal = {q_fe - q_w:.0f} J ÷ 2.73 °C = {c_cal:.0f} J/°C.',
    {'A': 'A heat capacity is never negative: the calorimeter warmed, so it absorbed heat.',
     'B': 'A heat capacity is never negative: the calorimeter warmed, so it absorbed heat.',
     'D': f'Check the balance: {q_fe:.0f} J lost by the iron − {q_w:.0f} J gained by the water leaves {q_fe - q_w:.0f} J '
          'for the calorimeter, over 2.73 °C.'})

# 18 -----------------------------------------------------------------------
n18 = 45.0 / 100.09
v18 = n18 * R_ATM * 800 / (645 / 760)
close(v18, 34.8)
close(n18 * R_ATM * 800 * 645 / 760, 25.0)
add(18, 5, 'CO₂ volume from decomposing CaCO₃',
    ['What volume (in L) of CO₂ gas at 645 torr and 800. K could be produced by the decomposition of 45.0 g of CaCO₃? '
     '(MM: 100.09 g/mol)',
     {'math': r'\mathrm{CaCO_3}(s) \rightarrow \mathrm{CaO}(s) + \mathrm{CO_2}(g)'}],
    ['0.449 L', '22.4 L', '25.0 L', '34.8 L'],
    f'n(CO₂) = n(CaCO₃) = 45.0 g ÷ 100.09 g/mol = {n18:.4f} mol. P = 645/760 = {645 / 760:.4f} atm. '
    f'V = nRT/P = ({n18:.4f})(0.0821)(800.) ÷ {645 / 760:.4f} = {v18:.1f} L.',
    {'A': '0.449 is the moles of CO₂, not its volume.',
     'B': '22.4 L is the molar volume of one mole at STP; this is 0.450 mol at 800. K and 0.849 atm.',
     'C': '25.0 L comes from multiplying by the pressure in atm instead of dividing by it.'})

# 19 -----------------------------------------------------------------------
v19 = 13.7 * 0.129 / 0.135
close(v19, 13.1)
close(13.7 * 0.129 * 0.135, 0.24, 0.01)
close(13.7 * 0.135 / 0.129, 14.3)
close(0.135 / (13.7 * 0.129), 0.076, 0.01)
add(19, 4, 'Equivalence-point volume',
    'When titrating 13.7 mL of 0.129 M HCl, at what volume (mL) of 0.135 M NaOH do you expect to see the equivalence point?',
    ['0.24 mL', '13.1 mL', '14.3 mL', '0.076 mL'],
    f'HCl and NaOH react 1 : 1. HCl = 13.7 mL × 0.129 M = {13.7 * 0.129:.3f} mmol, so NaOH volume = '
    f'{13.7 * 0.129:.3f} mmol ÷ 0.135 M = {v19:.1f} mL.',
    {'A': '13.7 × 0.129 × 0.135 = 0.24 multiplies by the NaOH molarity instead of dividing by it.',
     'C': '13.7 × 0.135/0.129 = 14.3 mL inverts the concentration ratio. The more concentrated NaOH needs less volume.',
     'D': '0.135/(13.7 × 0.129) = 0.076 puts the ratio upside down.'})

# 20 -----------------------------------------------------------------------
nP, nW = 29.3 / 208.2373, 9.14 / 18.0152
hcl_P, hcl_W = 5 * nP, 5 / 4 * nW
assert hcl_W < hcl_P
y20 = hcl_W * 36.4606
close(y20, 23.1)
close(hcl_P * 36.4606, 25.7)
add(20, 4, 'Theoretical yield of HCl',
    ['What is the theoretical yield of HCl (in grams) that can be produced by combining 29.3 g of PCl₅ with 9.14 g of '
     'H₂O according to the reaction below? (Hint: Is it balanced?)',
     {'math': r'\mathrm{PCl_5} + 4\,\mathrm{H_2O} \rightarrow \mathrm{H_3PO_4} + 5\,\mathrm{HCl}'},
     'MM PCl₅: 208.2373 g/mol; MM H₂O: 18.0152 g/mol; MM HCl: 36.4606 g/mol'],
    ['23.1 g', '25.7 g', '92.4 g', '103.8 g'],
    f'The equation is balanced (P 1, Cl 5, H 8, O 4 on each side). PCl₅: 29.3 ÷ 208.2373 = {nP:.4f} mol → 5 × {nP:.4f} = '
    f'{hcl_P:.4f} mol HCl. H₂O: 9.14 ÷ 18.0152 = {nW:.4f} mol → (5/4) × {nW:.4f} = {hcl_W:.4f} mol HCl. Water gives '
    f'less, so it is limiting: {hcl_W:.4f} mol × 36.4606 g/mol = {y20:.1f} g HCl.',
    {'B': '25.7 g is what the PCl₅ could make, but the water runs out first.',
     'C': 'About 92 g uses 5 HCl per H₂O; the ratio is 5 HCl per 4 H₂O.',
     'D': 'More than either reactant can supply; check the mole ratios and the limiting reactant.'})

# 21 -----------------------------------------------------------------------
m21 = 4.76 / 105.99 / 0.0500
close(2 * m21, 1.80)
close(m21, 0.898)
add(21, 3, 'Molarity of Na⁺ in Na₂CO₃ solution',
    'If you have 4.76 g of Na₂CO₃ (MM: 105.99 g/mol) that is dissolved to give 50.0 mL of solution, what is the '
    'molarity of the sodium ions?',
    ['0.000898 M', '0.449 M', '0.898 M', '1.80 M'],
    f'Na₂CO₃: 4.76 ÷ 105.99 = {4.76 / 105.99:.5f} mol in 0.0500 L = {m21:.3f} M. Each formula unit releases 2 Na⁺, so '
    f'[Na⁺] = 2 × {m21:.3f} = {2 * m21:.2f} M.',
    {'A': 'Divides by 50.0 mL instead of 0.0500 L.',
     'B': 'Halves the concentration; each Na₂CO₃ gives two Na⁺, so double it instead.',
     'C': '0.898 M is the Na₂CO₃ concentration; each formula unit releases two Na⁺.'})

# 22 -----------------------------------------------------------------------
ksp = {'NiS': 3.0e-19, 'ZnS': 2.0e-25, 'FeS': 6.0e-19, 'MnS': 3.0e-14}
s22 = {k: math.sqrt(x) for k, x in ksp.items()}
assert max(s22, key=s22.get) == 'MnS' and all(x < 1e-6 for x in s22.values())   # all saturated at 1 µM


def sci2(x):
    e = math.floor(math.log10(x))
    return f'{x / 10 ** e:.1f} × 10' + str(e).translate(str.maketrans('0123456789-', '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'))


add(22, 12, 'Highest sulfide concentration from Ksp',
    r'Which of the following 1 µM solutions is predicted to contain the highest concentration of aqueous sulfide ions, [S²⁻]?',
    [r'NiS (\(K_{\text{sp}} = 3.0\times10^{-19}\))', r'ZnS (\(K_{\text{sp}} = 2.0\times10^{-25}\))',
     r'FeS (\(K_{\text{sp}} = 6.0\times10^{-19}\))', r'MnS (\(K_{\text{sp}} = 3.0\times10^{-14}\))'],
    'Each salt dissolves 1 : 1 (MS ⇌ M²⁺ + S²⁻), so [S²⁻] = s = √Ksp and the largest Ksp gives the most sulfide. '
    f'MnS: √(3.0 × 10⁻¹⁴) = {sci2(s22["MnS"])} M, far above FeS ({sci2(s22["FeS"])} M), NiS ({sci2(s22["NiS"])} M) and '
    f'ZnS ({sci2(s22["ZnS"])} M). Each of these is below 1 µM, so every solution is saturated.',
    {'A': 'NiS has a smaller Ksp than MnS, so less sulfide dissolves.',
     'B': 'ZnS has the smallest Ksp of the four, so it gives the least sulfide.',
     'C': 'FeS has a smaller Ksp than MnS, so less sulfide dissolves.'})

# 23 -----------------------------------------------------------------------
mm23 = AM['Mn'] + 2 * AM['O']
o23 = 19.1 / mm23 * 2 * NA
close(o23, 2.65e23)
close(2 * o23, 5.29e23)
add(23, 3, 'Oxygen atoms in manganese(IV) oxide',
    'How many oxygen atoms are in a 19.1 gram sample of manganese (IV) oxide?',
    ['1.89 × 10⁻²² O atoms', '2 O atoms', '2.65 × 10²³ O atoms', '5.29 × 10²³ O atoms'],
    f'Manganese(IV) is Mn⁴⁺, so the oxide is MnO₂ ({mm23:.2f} g/mol). 19.1 g ÷ {mm23:.2f} g/mol = {19.1 / mm23:.4f} mol '
    f'MnO₂ → {2 * 19.1 / mm23:.4f} mol O atoms × 6.022 × 10²³ = 2.65 × 10²³ O atoms.',
    {'A': 'A 19.1 g sample holds far more than one atom; this number is less than one.',
     'B': 'Two O atoms are in one formula unit of MnO₂, not in the whole sample.',
     'D': 'Twice the right count: MnO₂ has 2 O per formula unit, not 4.'})

# 24 -----------------------------------------------------------------------
add(24, 3, 'Net ionic equation for Fe₂S₃',
    ['What is the net ionic equation for the balanced chemical reaction written below between aqueous solutions of '
     'ammonium sulfide and iron(III) chloride?',
     {'math': r'3\,(\mathrm{NH_4})_2\mathrm S(aq) + 2\,\mathrm{FeCl_3}(aq) \rightarrow 6\,\mathrm{NH_4Cl}(aq) + \mathrm{Fe_2S_3}(s)'}],
    ['3 (NH₄)₂S(aq) + 2 FeCl₃(aq) → 6 NH₄Cl(aq) + Fe₂S₃(s)', '6 NH₄⁺(aq) + 6 Cl⁻(aq) → 6 NH₄Cl(s)',
     '6 NH₄⁺(aq) + 3 S²⁻(aq) + 2 Fe³⁺(aq) + 6 Cl⁻(aq) → 6 NH₄⁺(aq) + 6 Cl⁻(aq) + Fe₂S₃(s)',
     '3 S²⁻(aq) + 2 Fe³⁺(aq) → Fe₂S₃(s)'],
    'Write the soluble salts as ions (the complete ionic equation, choice C), then cancel the spectators that appear '
    'unchanged on both sides: 6 NH₄⁺ and 6 Cl⁻. What remains is the precipitation: 3 S²⁻(aq) + 2 Fe³⁺(aq) → Fe₂S₃(s).',
    {'A': 'This is the molecular equation; the soluble salts are not split into ions.',
     'B': 'NH₄Cl is soluble. NH₄⁺ and Cl⁻ are the spectator ions that cancel.',
     'C': 'This is the complete ionic equation; the spectator ions still need to cancel.'})

# 25 -----------------------------------------------------------------------
add(25, 7, 'Largest dipole moment',
    'Which of the following compounds do you expect to be most polar (i.e. have the largest dipole moment)? Selected '
    'electronegativities: H = 2.1, C = 2.5, S = 2.6, Cl = 3.0, N = 3.1, F = 4.0',
    ['SCl₄', 'CH₃CH₂CH₃', 'NH₃', 'CF₄'],
    'CF₄ is tetrahedral, so its four C–F dipoles cancel: nonpolar. Propane has only C–C and C–H bonds (ΔEN ≤ 0.4): '
    'nearly nonpolar. SCl₄ is a polar seesaw, but its S–Cl bonds differ by only 0.4. NH₃ is trigonal pyramidal with a '
    'lone pair on N and three N–H bonds that differ by 1.0, all pointing the same way: the largest dipole.',
    {'A': 'SCl₄ is polar (seesaw), but its S–Cl bonds are only weakly polar (ΔEN = 0.4).',
     'B': 'C–H and C–C bonds are nearly nonpolar.',
     'D': 'CF₄ has very polar bonds, but its tetrahedral symmetry cancels them: no net dipole.'})

# 26 -----------------------------------------------------------------------
dh26 = (-110.5 - 241.8) - (-393.5 + 0)
ds26 = (197.7 + 188.8) - (213.7 + 130.7)
t26 = dh26 * 1000 / ds26
close(dh26, 41.2, 1e-9)
close(ds26, 42.1, 1e-9)
close(t26, 979, 0.001)
add(26, 10, 'Temperature range where K > 1',
    ['Use the thermodynamic data below for the given reaction to determine the temperature range at which the '
     'equilibrium constant K > 1.',
     {'math': r'\mathrm{CO_2}(g) + \mathrm{H_2}(g) \rightarrow \mathrm{CO}(g) + \mathrm{H_2O}(g)'},
     {'math': r'\begin{array}{l|cccc} & \mathrm{CO_2}(g) & \mathrm{H_2}(g) & \mathrm{CO}(g) & \mathrm{H_2O}(g)\\\hline \Delta H_f^\circ\ (\mathrm{kJ/mol}) & -393.5 & 0 & -110.5 & -241.8\\ S^\circ\ (\mathrm{J/(mol\cdot K)}) & 213.7 & 130.7 & 197.7 & 188.8\end{array}'}],
    ['T < 979 K', 'T > 979 K', 'All temperatures', 'No temperatures'],
    'ΔH° = (−110.5 − 241.8) − (−393.5 + 0) = +41.2 kJ. ΔS° = (197.7 + 188.8) − (213.7 + 130.7) = +42.1 J/K. K > 1 when '
    'ΔG° = ΔH° − TΔS° < 0, that is T > ΔH°/ΔS° = 41 200 J ÷ 42.1 J/K = 979 K. Both are positive, so products are '
    'favored only at high temperature.',
    {'A': 'With ΔH° > 0 and ΔS° > 0, ΔG° becomes negative above 979 K, not below it.',
     'C': 'All temperatures would need ΔH° < 0 and ΔS° > 0.',
     'D': 'No temperature would need ΔH° > 0 and ΔS° < 0.'})

# 27 -----------------------------------------------------------------------
known = 0.7899 * 23.985 + 0.1000 * 24.986
m27 = (24.305 - known) / 0.1101
close(m27, 25.98, 0.0005)
avg27 = {k: known + 0.1101 * m for k, m in {'A': 24.55, 'B': 23.75, 'D': 26.37}.items()}
add(27, 2, 'Mass of the third Mg isotope',
    'Magnesium has three naturally occurring isotopes: ²⁴Mg (23.985 amu) with 78.99% abundance, ²⁵Mg (24.986 amu) with '
    '10.00% abundance and a third with 11.01% abundance. If the average atomic mass of magnesium is 24.305 amu, '
    'calculate the mass of the third isotope.',
    ['24.55 amu', '23.75 amu', '25.98 amu', '26.37 amu'],
    f'24.305 = 0.7899(23.985) + 0.1000(24.986) + 0.1101 m. The two known isotopes contribute {known:.3f} amu, leaving '
    f'{24.305 - known:.4f} amu = 0.1101 m, so m = {m27:.2f} amu (²⁶Mg).',
    {k: f'With {v} amu the weighted average would be {avg27[k]:.3f} amu, not 24.305.'
     for k, v in {'A': '24.55', 'B': '23.75', 'D': '26.37'}.items()})

# 28 -----------------------------------------------------------------------
add(28, 6, 'Unpaired d electrons in Fe',
    'Determine the electron configuration for iron. Fe has ___ that is/are unpaired in its d orbitals.',
    ['one electron', 'two electrons', 'three electrons', 'four electrons'],
    'Fe (Z = 26) is [Ar] 4s² 3d⁶. Hund’s rule puts one electron in each of the five 3d orbitals before any pair; the '
    'sixth pairs up in one of them, leaving 4 unpaired d electrons.',
    {'A': 'Only one 3d orbital is doubly occupied in 3d⁶; the other four hold single electrons.',
     'B': '3d⁶ gives one pair and four single electrons, not two.',
     'C': 'Three unpaired electrons fit 3d³ or 3d⁷; Fe is 3d⁶.'})

# 29 -----------------------------------------------------------------------
th29 = 2.50 / 267.21 * 223.2
y29 = 1.57 / th29 * 100
close(y29, 75.2)
add(29, 4, 'Percent yield of PbO',
    ['Lead (II) carbonate (MM: 267.21 g/mol) decomposes to give lead (II) oxide (MM: 223.2 g/mol) and carbon dioxide '
     'according to the following balanced equation.',
     {'math': r'\mathrm{PbCO_3}(s) \rightarrow \mathrm{PbO}(s) + \mathrm{CO_2}(g)'},
     'In one experiment, the decomposition of 2.50 g of lead (II) carbonate produced 1.57 grams of lead (II) oxide. '
     'What was the percent yield of this reaction?'],
    ['75.2%', '2.09%', '24.8%', '132%'],
    f'Theoretical PbO = 2.50 g ÷ 267.21 g/mol × 223.2 g/mol = {th29:.3f} g. Percent yield = 1.57 ÷ {th29:.3f} × 100 = '
    f'{y29:.1f}%.',
    {'B': '2.09 is the theoretical yield in grams, not a percentage.',
     'C': '24.8% is the shortfall (100 − 75.2), not the yield.',
     'D': 'Above 100% means the ratio is upside down: percent yield is actual ÷ theoretical.'})

# 30 -----------------------------------------------------------------------
add(30, 7, 'Shortest single bond',
    'Which of the following is the shortest single bond?',
    ['C–Cl', 'H–Cl', 'H–F', 'C–F'],
    'Bond length tracks the sizes of the two atoms. H is the smallest atom, and F is smaller than Cl, so H–F is the '
    'shortest (about 92 pm, versus about 127 pm for H–Cl, 135 pm for C–F and 177 pm for C–Cl).',
    {'A': 'C and Cl are both larger than H and F: C–Cl is the longest of the four.',
     'B': 'Cl is larger than F, so H–Cl is longer than H–F.',
     'D': 'C is larger than H, so C–F is longer than H–F.'})

# 31 -----------------------------------------------------------------------
add(31, 8, 'Lowest boiling point',
    'Based on intermolecular forces, which of the following should have the lowest boiling point?',
    ['HF', 'NH₃', 'N₂', 'H₂O'],
    'HF, NH₃ and H₂O all hydrogen bond. N₂ is small and nonpolar, held only by weak London dispersion forces, so it '
    'boils lowest (−196 °C).',
    {'A': 'HF hydrogen bonds, which raises its boiling point far above that of N₂.',
     'B': 'NH₃ hydrogen bonds, which raises its boiling point far above that of N₂.',
     'D': 'H₂O hydrogen bonds extensively; it has the highest boiling point of the four.'})

# 32 -----------------------------------------------------------------------
add(32, 1, 'Classifying pure NH₃',
    'Which of the following is the best description of pure NH₃?',
    ['An element', 'A compound', 'A homogenous mixture of N and H', 'A heterogenous mixture of N and H'],
    'NH₃ is a single substance made of two elements chemically bonded in a fixed ratio: a compound. A pure substance is '
    'not a mixture.',
    {'A': 'An element contains only one kind of atom; NH₃ contains N and H.',
     'C': 'The N and H are chemically bonded in a fixed 1 : 3 ratio, not mixed.',
     'D': 'Pure NH₃ is uniform with a fixed composition; it is not a mixture.'})

# 33 -----------------------------------------------------------------------
t1, t2 = 15 + 273.15, 25 + 273.15
ea = R * math.log(16.0 / 5.5) / (1 / t1 - 1 / t2)
close(ea / 1000, 76, 0.01)
add(33, 11, 'Firefly activation energy',
    'The flashing of fireflies is the result of a chemical reaction, and the rate of flashing can be described by the '
    'Arrhenius equation. A certain batch of fireflies were observed to flash with a rate constant of 16.0 min⁻¹ at '
    '25 °C and with a rate constant of 5.5 min⁻¹ at 15 °C. Use these data to find the apparent activation energy for '
    'the reaction that causes the flies to flash.',
    ['−76 kJ/mol', '76 kJ/mol', '76000 kJ/mol', '−76000 kJ/mol'],
    f'ln(k₂/k₁) = (Ea/R)(1/T₁ − 1/T₂) with T₁ = 288.15 K (k₁ = 5.5 min⁻¹) and T₂ = 298.15 K (k₂ = 16.0 min⁻¹). '
    f'ln(16.0/5.5) = {math.log(16.0 / 5.5):.3f} and 1/288.15 − 1/298.15 = {(1 / t1 - 1 / t2) * 1e4:.3f} × 10⁻⁴ K⁻¹, so '
    f'Ea = 8.314 × {math.log(16.0 / 5.5):.3f} ÷ ({(1 / t1 - 1 / t2) * 1e4:.3f} × 10⁻⁴) = {ea:.0f} J/mol ≈ 76 kJ/mol.',
    {'A': 'Ea is positive: the rate rose with temperature.',
     'C': '76 000 is the value in J/mol; in kJ/mol it is 76.',
     'D': 'Both the sign and the unit are wrong: Ea = +76 000 J/mol = +76 kJ/mol.'})

# 34 -----------------------------------------------------------------------
k34 = math.log(1 / 0.125) / 40.0
close(math.log(2) / k34, 13.3)
add(34, 11, 'Half-life from 12.5% remaining',
    'A substance undergoes first-order decomposition. After 40.0 min at 500 °C, only 12.5% of the original sample '
    'remains. What is the half-life of the reaction at 500 °C?',
    ['13.3 min', '20.0 min', '40.0 min', '120.0 min'],
    f'12.5% = 1/8 = (1/2)³, so 40.0 min is three half-lives: t½ = 40.0 ÷ 3 = 13.3 min. (Check: k = ln 8 ÷ 40.0 = '
    f'{k34:.4f} min⁻¹ and t½ = 0.693 ÷ {k34:.4f} = 13.3 min.)',
    {'B': '20.0 min means two half-lives in 40 min, which would leave 25%.',
     'C': '40.0 min is the total time, which is three half-lives.',
     'D': 'Multiplies 40.0 min by 3 instead of dividing.'})

# 35 -----------------------------------------------------------------------
x35 = (200 - 196.3) / 2
kp = (50 + x35) * (50 + 3 * x35) ** 3 / 196.3 ** 2
close(kp, 231, 0.002)
close(1 / kp, 0.00434, 0.002)
close((50 + 2 * x35) * (50 + 2 * x35) ** 3 / 196.3 ** 2, 216, 0.002)
add(35, 12, 'Kp from an ammonia reactor',
    ['An ammonia reactor that performs the balanced reaction below is initially filled with 50 atm of N₂ and H₂ and '
     '200 atm of NH₃ gases. After equilibrium is reached (temperature stays constant), the equilibrium partial pressure '
     'of NH₃ is 196.3 atm. Determine Kp for the reaction.',
     {'math': r'2\,\mathrm{NH_3}(g) \rightleftharpoons \mathrm{N_2}(g) + 3\,\mathrm{H_2}(g)'}],
    [r'\(K_\mathrm{p} = 216\)', r'\(K_\mathrm{p} = 0.00434\)', r'\(K_\mathrm{p} = 231\)', r'\(K_\mathrm{p} = 0.00463\)'],
    f'NH₃ fell by 200 − 196.3 = 3.7 atm = 2x, so x = {x35:.2f} atm. N₂ = 50 + {x35:.2f} = {50 + x35:.2f} atm; '
    f'H₂ = 50 + 3({x35:.2f}) = {50 + 3 * x35:.2f} atm. Kp = ({50 + x35:.2f})({50 + 3 * x35:.2f})³ ÷ (196.3)² = {kp:.0f}.',
    {'A': '216 adds the full 3.7 atm to both N₂ and H₂; use the 2 : 1 : 3 ratio (x = 1.85 atm).',
     'B': '0.00434 = 1/231: the expression is upside down. Products go on top.',
     'D': '0.00463 = 1/216: the expression is upside down, and the changes ignore the 2 : 1 : 3 ratio.'})

# 36 -----------------------------------------------------------------------
r36 = 6 / 4 * 4.23e-4
close(r36, 6.35e-4)
add(36, 11, 'Rate of water formation',
    ['Ammonia can also react with oxygen. When it does, it produces nitric oxide and water according to the balanced '
     'reaction below.',
     {'math': r'4\,\mathrm{NH_3}(g) + 5\,\mathrm{O_2}(g) \rightarrow 4\,\mathrm{NO}(g) + 6\,\mathrm{H_2O}(g)'},
     'If ammonia is consumed in an experiment at a rate of 4.23 × 10⁻⁴ M/s, at what rate is water vapor produced?'],
    ['5.29 × 10⁻⁴ M/s', '4.23 × 10⁻⁴ M/s', '6.35 × 10⁻⁴ M/s', '2.54 × 10⁻³ M/s'],
    'Rates scale with the coefficients: 6 H₂O form for every 4 NH₃ used. Rate(H₂O) = (6/4)(4.23 × 10⁻⁴ M/s) = '
    '6.35 × 10⁻⁴ M/s.',
    {'A': '(5/4) × 4.23 × 10⁻⁴ is the rate at which O₂ is consumed.',
     'B': 'This is the rate NO forms (1 : 1 with NH₃); water has coefficient 6.',
     'D': 'Multiplies by 6 without dividing by 4.'})

# 37 -----------------------------------------------------------------------
k37 = 5.7e-6 ** 2 / 2.9e-4
close(k37, 1.1e-7, 0.02)
close(2.9e-4 * 5.7e-6 ** 2, 9.4e-15)
close(2 * 5.7e-6 / 2.9e-4, 0.039, 0.01)
add(37, 12, 'Combining equilibrium constants',
    ['Reactions 1 and 2 have been determined to have the following equilibrium constants.',
     {'math': r'\begin{array}{ll}(1)\ \mathrm A(g) \rightleftharpoons 2\,\mathrm B(g) + 2\,\mathrm C(g) & K = 2.9\times10^{-4}\\ (2)\ 2\,\mathrm D(g) \rightleftharpoons \mathrm B(g) + \mathrm E(g) & K = 5.7\times10^{-6}\end{array}'},
     'Using the equilibrium constant values above, determine the equilibrium constant value for the following '
     'reaction, Reaction 3.',
     {'math': r'(3)\ 2\,\mathrm C(g) + 4\,\mathrm D(g) \rightleftharpoons 2\,\mathrm E(g) + \mathrm A(g) \qquad K = ?'}],
    ['K = −3.0 × 10⁻⁹', 'K = 1.1 × 10⁻⁷', 'K = 9.4 × 10⁻¹⁵', 'K = 0.039'],
    'Reverse reaction 1 (2 B + 2 C ⇌ A): K = 1/(2.9 × 10⁻⁴). Double reaction 2 (4 D ⇌ 2 B + 2 E): K = (5.7 × 10⁻⁶)². '
    'Adding them cancels 2 B and gives reaction 3: K = (5.7 × 10⁻⁶)² ÷ (2.9 × 10⁻⁴) = 1.1 × 10⁻⁷.',
    {'A': 'An equilibrium constant can never be negative.',
     'C': 'K₁ × K₂² = 9.4 × 10⁻¹⁵ keeps reaction 1 forward. It must be reversed, so divide by K₁.',
     'D': '2K₂/K₁ = 0.039 doubles K₂. Doubling a reaction squares its K.'})

# 38 -----------------------------------------------------------------------
add(38, 6, 'Quantum numbers in zinc',
    'Which of the following sets of quantum numbers (n, l, m_l, m_s) could represent the highest energy electron in '
    'zinc (atomic number 30)?',
    ['3, 2, −1, +1/2', '3, 1, +1, −1/2', '3, 2, −3, +1/2', '3, 3, 0, −1/2'],
    'Zn is [Ar] 4s² 3d¹⁰, and the last subshell filled is 3d: n = 3 and l = 2, with m_l from −2 to +2. Only '
    '3, 2, −1, +1/2 fits. (When Zn ionizes it loses its 4s electrons first, but no choice has n = 4.)',
    {'B': 'l = 1 is a 3p electron, which lies lower in energy than 3d.',
     'C': 'For l = 2, m_l runs from −2 to +2; −3 is not allowed.',
     'D': 'l must be less than n, so l = 3 is impossible for n = 3.'})

# 39 -----------------------------------------------------------------------
drawn = 2 * 4 + 2 + 2 + 2 * 4 + 6     # 2 double bonds, 1 single bond, lone pairs on I, O=, O=, O–
valence = 7 + 3 * 6
assert drawn - valence == 1
add(39, 7, 'Charge of an iodine–oxygen structure',
    'Consider the Lewis structure below. Is this a neutral compound (overall charge of zero) or a polyatomic ion? '
    'What is its charge?',
    ['−2', '−1', '0', '+1'],
    'Count the electrons drawn: two double bonds (8) + one single bond (2) + lone pairs on I (2), on the two '
    'double-bonded O (8) and on the single-bonded O (6) = 26. Neutral I + 3 O has 7 + 3(6) = 25 valence electrons, so '
    'the drawing has one extra: charge −1 (iodate, IO₃⁻). Formal charges agree: I 0, each double-bonded O 0, and the '
    'single-bonded O −1.',
    {'A': '−2 would need 27 electrons in the drawing; it shows 26.',
     'C': 'Neutral IO₃ has 25 valence electrons; the drawing shows 26.',
     'D': '+1 would need 24 electrons, two fewer than drawn.'},
    'q39.png', 'Lewis structure: iodine in the center with one lone pair, double-bonded to two oxygen atoms that each '
    'carry two lone pairs, and single-bonded to a third oxygen atom that carries three lone pairs.')

# 40 -----------------------------------------------------------------------
g40 = (-587.4 - -38.77) / 4
close(g40, -137.2, 0.001)
add(40, 10, 'ΔG°f of CO from Ni(CO)₄',
    ['Calculate the Gibb’s Free Energy of formation (ΔG°f) for CO(g) given the reaction below and the ΔG°f of '
     'Ni(CO)₄(g) = −587.4 kJ/mol.',
     {'math': r'\mathrm{Ni}(s) + 4\,\mathrm{CO}(g) \rightarrow \mathrm{Ni(CO)_4}(g) \qquad \Delta G^\circ_{\text{rxn}} = -38.77\ \mathrm{kJ}'}],
    ['−38.77 kJ/mol', '−94.31 kJ/mol', '−137.2 kJ/mol', '−587.4 kJ/mol'],
    'ΔG°rxn = ΔG°f[Ni(CO)₄] − 4 ΔG°f[CO] − ΔG°f[Ni], and ΔG°f of an element in its standard state is 0. '
    '−38.77 = −587.4 − 4x, so 4x = −548.63 kJ and x = −137.2 kJ/mol.',
    {'A': '−38.77 kJ is ΔG°rxn for the whole reaction, not ΔG°f of CO.',
     'B': 'Rearrange carefully: 4x = −587.4 − (−38.77) = −548.63 kJ, then divide by 4.',
     'D': '−587.4 kJ/mol is ΔG°f of the product, Ni(CO)₄.'})

# 41 -----------------------------------------------------------------------
q41 = {'A': -54 - 41, 'B': -32 - -17, 'C': -32 - -64}
assert [k for k, v in q41.items() if v > 0] == ['C']
add(41, 9, 'When is heat added? (q = ΔE − w)',
    'In which case is heat (q) added to the system?',
    ['ΔE = −54 J, w = 41 J', 'ΔE = −32 J, w = −17 J', 'ΔE = −32 J, w = −64 J', 'None of these'],
    'ΔE = q + w, so q = ΔE − w. (a) −54 − 41 = −95 J; (b) −32 − (−17) = −15 J; (c) −32 − (−64) = +32 J. Only (c) has '
    'q > 0: the system does 64 J of work, more than its 32 J energy drop, so 32 J of heat must flow in.',
    {'A': 'q = −54 − 41 = −95 J: heat leaves the system.',
     'B': 'q = −32 − (−17) = −15 J: heat leaves the system.',
     'D': 'Case (c) gives q = +32 J.'})

# 42 -----------------------------------------------------------------------
def t_final(c):
    return (10 * c * 75 + 100.0 * 4.184 * 15) / (10 * c + 100.0 * 4.184)


t_cu, t_au = t_final(0.385), t_final(0.130)
assert 15 < t_au < t_cu < 75
add(42, 9, 'Gold vs copper in cold water',
    'The specific heat of gold is 0.130 J/g°C and that of copper is 0.385 J/g°C. Suppose that we heat both a 10-g '
    'sample of gold and a 10-g sample of copper to 75 °C and then drop them into identical beakers containing 100.0 mL '
    'of cold water at 15 °C. When each beaker reaches thermal equilibrium, which of the following will be true?',
    ['Both beakers will be at the same temperature, less than 15 °C.',
     'Both beakers will be at the same temperature, greater than 75 °C.',
     'The beaker with the copper sample in it will be at a higher temperature.',
     'The beaker with the gold sample in it will be at a higher temperature.'],
    'Copper’s specific heat is about three times gold’s, so the same mass cooling over the same range gives the water '
    f'about three times as much heat. Balancing m c ΔT: copper beaker ≈ {t_cu:.2f} °C, gold beaker ≈ {t_au:.2f} °C. '
    'Both end between 15 and 75 °C.',
    {'A': 'Hot metal cannot cool the water below its starting 15 °C.',
     'B': 'The final temperature must lie between 15 °C and 75 °C.',
     'D': 'Gold has the lower specific heat, so it releases less heat.'})

# 43 -----------------------------------------------------------------------
add(43, 11, 'Linear plot for a zero-order reaction',
    'A reaction A → B follows the rate law: Rate = 5.0 × 10⁻³ M/s. A plot of which of the following would be most '
    'linear for this reaction?',
    ['1/[A] versus time at constant temperature', 'ln[A] versus time at constant temperature',
     '[A] versus time at constant temperature', 'None of the above'],
    'The rate does not depend on [A] (rate = k), so the reaction is zero order: [A]ₜ = [A]₀ − kt. [A] versus t is a '
    'straight line with slope −k = −5.0 × 10⁻³ M/s.',
    {'A': '1/[A] versus t is linear for a second-order reaction.',
     'B': 'ln[A] versus t is linear for a first-order reaction.',
     'D': 'A zero-order reaction gives a linear [A] versus t plot.'})

# 44 -----------------------------------------------------------------------
assert 86 - 24 == 62
add(44, 11, 'Reverse activation energy',
    'A particular reaction X → Y has an activation energy of 86 kJ and a ΔH of 24 kJ. Which of the following '
    'statements is true?',
    ['A catalyzed version of X → Y may have an activation energy of 110 kJ', 'The reverse reaction Y → X is endothermic',
     'The activation energy of the reverse reaction Y → X is 110 kJ',
     'The activation energy of the reverse reaction Y → X is 62 kJ'],
    'Y sits 24 kJ above X, and the transition state 86 kJ above X. From Y the barrier is 86 − 24 = 62 kJ.',
    {'A': 'A catalyst lowers the activation energy; it cannot raise it to 110 kJ.',
     'B': 'The reverse of an endothermic reaction is exothermic (ΔH = −24 kJ).',
     'C': 'Adds ΔH instead of subtracting it: Y is already 24 kJ uphill, so its barrier is smaller.'})

# 45 -----------------------------------------------------------------------
add(45, 12, 'Shifting C + O₂ ⇌ CO₂',
    ['The following equilibrium is established in a closed container:',
     {'math': r'\mathrm C(s) + \mathrm{O_2}(g) \rightleftharpoons \mathrm{CO_2}(g) \qquad \Delta H^\circ = -393\ \mathrm{kJ}'},
     'Which of the following disturbances to the system will create more CO₂(g)?'],
    ['Decreasing the pressure of O₂(g)', 'Adding more C(s)', 'Heating the reaction', 'Increasing the pressure of O₂(g)'],
    'Raising P(O₂) adds reactant, so the system shifts right and forms more CO₂. A pure solid does not appear in K or '
    'Q, so extra C(s) changes nothing, and the reaction is exothermic, so heating shifts it left.',
    {'A': 'Removing O₂ (a reactant) shifts the equilibrium left, consuming CO₂.',
     'B': 'C(s) is a pure solid and does not appear in Q, so adding it causes no shift.',
     'C': 'The reaction is exothermic, so heating shifts it left.'})

# ============================================================ assemble
assert [q['sourceQuestion'] for q in Q] == list(range(1, 46))
review = dict(id=MOCK, title='MOCK EXAM', course='CHEM 107',
              description='The professor’s 45-question mock final in exam order, with worked answers and why each '
                          'wrong choice is wrong. Filter by chapter.',
              sortTopics=True, questionOrder=[q['id'] for q in Q])
at = next(i for i, r in enumerate(D['reviews']) if r['id'] == 'chem-final') + 1
D['reviews'].insert(at, review)
D['questions'].extend(Q)
assert all(q['section'] in D['topics'] for q in Q)
DATA.write_text(json.dumps(D, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

# ============================================================ coverage doc
by_ch = {}
for q in Q:
    by_ch.setdefault(int(q['section'].split()[1]), []).append(q['sourceQuestion'])
rows = ['| Chapter | Questions | Count |', '| --- | --- | ---: |']
for ch in sorted(by_ch):
    rows.append(f'| {D["topics"][f"CHEM {ch}"]} | {", ".join(map(str, by_ch[ch]))} | {len(by_ch[ch])} |')
rows.append(f'| **Total** | | **{len(Q)}** |')
key_rows = ' '.join(f'{n}.{k}' for n, k in enumerate(KEY, 1))
doc = f"""# CHEM 107 · MOCK EXAM coverage

Generated by `scripts/build-chem-mock.py`. Do not edit by hand. Open it at `?review=chem-mock-final`.

The professor’s 45-question mock final (`CHEM-MF-01` to `CHEM-MF-45`), in exam order with the original a–d
choices. Every question has a worked answer and a “why not” note for each wrong choice. The questions also join
Final Review EPIC as the `final-mock` set through `extraReviews` (see `scripts/build-chem-final.py`).

## By chapter

{chr(10).join(rows)}

## Answer key

{key_rows}

All 45 keyed answers match an independent solution. Numerical answers are recomputed in the build script and
asserted against the keyed choice. Notes:

- Q10 asks for a sketch. Interpolating the table at 158 K, the liquid–gas curve is near {p_vap:.1f} atm and the
  solid–liquid line near {p_melt:.1f} atm, so the gas condenses before it freezes.
- Q22 says “1 µM solutions”. Each salt’s molar solubility is below 1 µM, so every solution is saturated and
  [S²⁻] = √Ksp.
- Q38 keys the 3d electron. When Zn ionizes, its 4s electrons go first, but no choice has n = 4.

## Figures

Q2, Q11 and Q39 use crops of the question pages (`figures/chem-mock/`). The PDFs, cover page and answer key pages
are not published.
"""
(ROOT / 'docs' / 'chemistry-mock-coverage.md').write_text(doc, encoding='utf-8')
print(json.dumps({'questions': len(Q), 'byChapter': {ch: len(v) for ch, v in sorted(by_ch.items())},
                  'keyLetters': {k: KEY.count(k) for k in 'ABCD'}, 'figures': sum('figure' in q for q in Q)},
                 ensure_ascii=False))
