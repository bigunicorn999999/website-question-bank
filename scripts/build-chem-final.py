"""Build CHEM 107 · Final Review EPIC (review id `chem-final-epic`).

EPIC aggregates every CHEM 107 final-exam resource in one tab without copying it:

* reused through `extraReviews: ["chem-final-epic"]` (ids, bookmarks and progress stay shared):
  the professor's 50-question final review and 16 notes questions (chem-final),
  Fall 2026 Exam 1 Form C and Exam 2 Form A (chem-1-5, chem-6-8), the 121 hard
  variants (chem-final-hard), the professor's 45-question mock final
  (chem-mock-final, built by scripts/build-chem-mock.py; run that first), and the
  Chapter 1-8 guides;
* new, owned by EPIC: FN- variants of final-review questions (practiceSet final-new),
  FG- gap questions weighted to Chapters 9-12 (practiceSet final-gap), and
  Chapter 9-12 guides.

Every numerical answer below is recomputed here and asserted against the marked
choice. Deterministic and safe to re-run: it removes its own items first and only
touches other reviews by adding the `extraReviews` tag.

Run: python3 scripts/build-chem-final.py
"""
from pathlib import Path
import collections
import json
import math
import random
import re

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data.json'
EPIC = 'chem-final-epic'
VERSION = 'final-2026-12'
D = json.loads(DATA.read_text(encoding='utf-8'))

# ---------------------------------------------------------------- idempotence
D['questions'] = [q for q in D['questions'] if q.get('review') != EPIC]
D['guides'] = [g for g in D['guides'] if g.get('review') != EPIC]
D['reviews'] = [r for r in D['reviews'] if r['id'] != EPIC]
for x in D['questions'] + D['guides']:
    if EPIC in x.get('extraReviews', []):
        x['extraReviews'] = [r for r in x['extraReviews'] if r != EPIC]
        if not x['extraReviews']:
            del x['extraReviews']
BY_ID = {q['id']: q for q in D['questions']}

# ---------------------------------------------------------------- formatting
SUP = str.maketrans('0123456789-', '⁰¹²³⁴⁵⁶⁷⁸⁹⁻')


def minus(s):
    return s.replace('-', '−')


def num(x, sf=3):
    """x to sf significant figures in plain notation (keeps trailing zeros)."""
    if x == 0:
        return '0'
    e = math.floor(math.log10(abs(x)))
    r = round(x, sf - 1 - e)
    if r != 0 and math.floor(math.log10(abs(r))) != e:
        e += 1
    d = sf - 1 - e
    s = f'{x:.{d}f}' if d >= 0 else str(int(round(x, d)))
    return minus(s)


def sci(x, sf=3):
    """x as m.mm × 10ⁿ with Unicode exponent."""
    e = math.floor(math.log10(abs(x)))
    m = x / 10 ** e
    if round(abs(m), sf - 1) >= 10:
        e += 1
        m = x / 10 ** e
    return minus(f'{m:.{sf - 1}f}') + ' × 10' + str(e).translate(SUP)


def opts(correct, wrong, f, tol=0.02):
    """Formatted numeric choices: correct first, distractors from real mistakes.
    Asserts distinct strings and that every distractor is clearly separated."""
    vals = [correct] + list(wrong)
    out = [f(v) for v in vals]
    assert len(set(out)) == len(out), out
    for v in wrong:
        assert abs(v - correct) > tol * abs(correct), (correct, v)
    return out


def close(a, b, rel=0.005):
    assert abs(a - b) <= rel * abs(b), (a, b)


# ---------------------------------------------------------------- families
# FF01-FF50 follow the professor's 50-question final review (CHEM-F-01..50).
FF = {
    1: 'Isotope notation: protons, neutrons, electrons', 2: 'Average atomic mass and isotope abundance',
    3: 'Counting atoms in a sample', 4: 'Density, volume and moles of a solid', 5: 'Balancing equations',
    6: 'Predicting precipitates', 7: 'Net ionic equations and spectator ions',
    8: 'Ion concentration after mixing or dilution', 9: 'Empirical formulas and mass percent',
    10: 'Limiting reactant → mass of product', 11: 'Percent yield', 12: 'Acid–base titration stoichiometry',
    13: 'Ideal gas law', 14: 'Molar mass from gas data', 15: 'Gas stoichiometry',
    16: 'Kinetic molecular theory: speed and molar mass', 17: 'Ion configurations and quantum numbers',
    18: 'Orbital diagrams: Pauli, Hund and aufbau', 19: 'Counting electrons by quantum number',
    20: 'Ionization-energy trends and exceptions', 21: 'Lone pairs in Lewis structures',
    22: 'Formal charge and the best Lewis structure', 23: 'Molecular shape and bond angle',
    24: 'Electron geometry versus molecular shape', 25: 'Molecular polarity (dipole moment)',
    26: 'Hybridization', 27: 'Intermolecular forces → vapor pressure and boiling point',
    28: 'Reading phase diagrams', 29: 'Clausius–Clapeyron', 30: 'Thermal equilibrium when mixing',
    31: 'Heat budget with a phase change', 32: 'Heating curves', 33: 'Hess’s law', 34: 'Bond enthalpies',
    35: 'Reaction heat with a limiting reactant', 36: 'ΔH° from enthalpies of formation',
    37: 'ΔS° from standard entropies', 38: 'Predicting entropy changes', 39: 'ΔG = ΔH − TΔS',
    40: 'Rate law from initial rates', 41: 'Activation energy and energy diagrams',
    42: 'Mechanisms, intermediates and the slow step', 43: 'Arrhenius equation',
    44: 'First-order kinetics and half-life', 45: 'Molar solubility from Ksp', 46: 'Le Chatelier’s principle',
    47: 'Weak-acid equilibrium', 48: 'ΔG° and K', 49: 'Comparing acid strength (Ka)', 50: 'K from an ICE table',
}
# FE01-FE21: concepts the exams, notes or slides test that the final review does not.
FE = {
    1: (1, 'Measurement, significant figures and units'), 2: (1, 'Matter and physical vs chemical change'),
    3: (2, 'Naming compounds and writing formulas'), 4: (3, 'Electrolytes and dissolved particles'),
    5: (5, 'Dalton’s law and mole fractions'), 6: (5, 'Effusion and Graham’s law'),
    7: (4, 'Precipitation stoichiometry'), 8: (6, 'Photons, transitions and matter waves'),
    9: (6, 'Atomic and ionic radii'), 10: (7, 'Bond length and bond order'),
    11: (9, 'Energy, the first law and units'), 12: (9, 'Calorimetry and heat flow'),
    13: (9, 'Thermochemical equations and formation reactions'), 14: (10, 'Second and third laws'),
    15: (10, 'ΔG° from formation data; spontaneity vs rate'), 16: (11, 'Rates and stoichiometry'),
    17: (11, 'Integrated rate laws and reaction order'), 18: (11, 'Catalysts and collision theory'),
    19: (12, 'Equilibrium expressions and Kp'), 20: (12, 'Reaction quotient and K'),
    21: (12, 'Ksp and Kb calculations'),
}


def fam_id(f):
    return f if isinstance(f, str) else f'FF{f:02}'


def fam_title(fid):
    return FF[int(fid[2:])] if fid.startswith('FF') else FE[int(fid[2:])][1]


def fam_label(fid):
    n = int(fid[2:])
    return f'Q{n} · {FF[n]}' if fid.startswith('FF') else f'Ch {FE[n][0]} · {FE[n][1]}'


# ---------------------------------------------------------------- reused items
FAMILY_OF = {}
SECTION_OVERRIDES = {}
# Professor final review: family = its own number. Chapters follow the slide
# coverage; Q29 (Clausius-Clapeyron) is Chapter 8 and Q40 (rate law) Chapter 11.
PROF_CH = {**{n: 2 for n in (1, 2)}, **{n: 3 for n in range(3, 10)}, **{n: 4 for n in (10, 11, 12)},
           **{n: 5 for n in range(13, 17)}, **{n: 6 for n in range(17, 21)}, **{n: 7 for n in range(21, 27)},
           **{n: 8 for n in (27, 28, 29)}, **{n: 9 for n in range(30, 37)}, **{n: 10 for n in (37, 38, 39)},
           **{n: 11 for n in range(40, 45)}, **{n: 12 for n in range(45, 51)}}
for n in range(1, 51):
    qid = f'CHEM-F-{n:02}'
    assert BY_ID[qid]['sourceQuestion'] == n and BY_ID[qid]['practiceSet'] == 'chem-final-source'
    FAMILY_OF[qid] = fam_id(n)
    SECTION_OVERRIDES[qid] = f'CHEM {PROF_CH[n]}'
NOTES = {1: ('FE01', 1), 2: (20, 6), 3: ('FE03', 2), 4: (9, 3), 5: ('FE05', 5), 6: (16, 5), 7: ('FE08', 6),
         8: (22, 7), 9: (29, 8), 10: ('FE11', 9), 11: ('FE12', 9), 12: (39, 10), 13: ('FE17', 11),
         14: (41, 11), 15: (48, 12), 16: ('FE19', 12)}
for n, (f, ch) in NOTES.items():
    qid = f'CHEM-F-N{n:02}'
    assert BY_ID[qid]['practiceSet'] == 'chem-final-notes'
    FAMILY_OF[qid] = fam_id(f)
    SECTION_OVERRIDES[qid] = f'CHEM {ch}'
EXAM1 = {1: 2, 2: 3, 3: 'FE02', 4: 'FE03', 5: 12, 6: 9, 7: 15, 8: 5, 9: 13, 10: 16, 11: 7, 12: 1, 13: 4,
         14: 8, 15: 'FE07', 16: 16, 17: 'FE05', 18: 3, 19: 11, 20: 10}
EXAM2 = {1: 18, 2: 22, 3: 'FE09', 4: 24, 5: 19, 6: 17, 7: 22, 8: 'FE08', 9: 'FE08', 10: 27, 11: 17, 12: 27,
         13: 'FE08', 14: 20, 15: 23, 16: 26, 17: 25, 18: 29, 19: 'FE10', 20: 21}
for rid, table in (('chem-1-5', EXAM1), ('chem-6-8', EXAM2)):
    qs = [q for q in D['questions'] if q['review'] == rid]
    assert len(qs) == 20
    for q in qs:
        FAMILY_OF[q['id']] = fam_id(table[q['sourceQuestion']])
HARD = {'01': 4, '02': 2, '03': 9, '04': 8, '05': 'FE07', '06': 11, '07': 12, '08': 15, '09': 'FE05', '10': 19,
        '11': 'FE08', '12': 'FE08', '13': 'FE08', '14': 22, '15': 24, '16': 29, '17': 28, '18': 31, '19': 33,
        '20': 34, '21': 36, '22': 35, '23': 37, '24': 39, '25': 40, '26': 42, '27': 43, '28': 44, '29': 45,
        '30': 47, '31': 48, '32': 50, 'E1C11': 7, 'E1C18': 3, 'E1C19': 11, 'E2B02': 17, 'E2B03': 21,
        'E2B09': 22, 'E2B11': 'FE09', 'E2B12': 'FE08'}
hard_qs = [q for q in D['questions'] if q['review'] == 'chem-final-hard']
assert len(hard_qs) == 121
for q in hard_qs:
    group = re.fullmatch(r'CHEM-FH-(\d\d|E\d[BC]\d\d)[A-D]', q['id']).group(1)
    FAMILY_OF[q['id']] = fam_id(HARD[group])
# Mock final (chem-mock-final): filed under its own chapter section, so no override.
MOCK = {1: 31, 2: 27, 3: 33, 4: 46, 5: 40, 6: 42, 7: 38, 8: 9, 9: 1, 10: 28, 11: 20, 12: 13, 13: 16, 14: 'FE13',
        15: 'FE08', 16: 23, 17: 'FE12', 18: 15, 19: 12, 20: 10, 21: 8, 22: 45, 23: 3, 24: 7, 25: 25, 26: 39, 27: 2,
        28: 18, 29: 11, 30: 'FE10', 31: 27, 32: 'FE02', 33: 43, 34: 44, 35: 50, 36: 'FE16', 37: 'FE19', 38: 17,
        39: 22, 40: 'FE15', 41: 'FE11', 42: 30, 43: 'FE17', 44: 41, 45: 46}
mock_qs = [q for q in D['questions'] if q['review'] == 'chem-mock-final']
assert len(mock_qs) == 45, 'run scripts/build-chem-mock.py first'
for q in mock_qs:
    f = MOCK[q['sourceQuestion']]
    FAMILY_OF[q['id']] = fam_id(f)
    assert q['section'] == f'CHEM {FE[int(f[2:])][0] if isinstance(f, str) else PROF_CH[f]}', q['id']
REUSED_REVIEWS = ('chem-final', 'chem-1-5', 'chem-6-8', 'chem-final-hard', 'chem-mock-final')
reused = [q for q in D['questions'] if q['review'] in REUSED_REVIEWS]
assert len(reused) == 66 + 20 + 20 + 121 + 45 and all(q['id'] in FAMILY_OF for q in reused)

# ---------------------------------------------------------------- new questions
Q = []


def add(qid, fam, ch, title, body, choices, correct, why, traps=None, diff='exam', note=None):
    """Author with the right answer at index `correct`; choices are shuffled
    deterministically by id (as build-chem-exam2.py does). `traps` maps an
    authoring index to why that wrong option is a common mistake."""
    fid = fam_id(fam)
    fix = lambda t: re.sub(r'(?<=[\s(=\[/,;:])-(?=\d)', '−', t)
    body = [fix(b) for b in (body if isinstance(body, list) else [body])]
    choices = [fix(c) for c in choices]
    why = fix(why)
    traps = {k: fix(v) for k, v in (traps or {}).items()}
    assert 4 <= len(choices) <= 5 and len(set(choices)) == len(choices), qid
    pairs = list(enumerate(choices))
    random.Random(qid).shuffle(pairs)
    order = [i for i, _ in pairs]
    shown = [c for _, c in pairs]
    ci = order.index(correct)
    letter = chr(65 + ci)
    gap = qid.startswith('FG-')
    x = dict(id=qid, review=EPIC, section=f'CHEM {ch}', title=title, body=body, choices=shown,
             correctChoices=[ci], multiple=False, kind='mcq', practiceSet='final-gap' if gap else 'final-new',
             family=fid, familyTitle=fam_title(fid), choiceVersion=VERSION, difficulty=diff,
             source=f'EPIC gap practice · Chapter {ch}' if gap else f'EPIC variant · final review Q{int(fid[2:])}',
             answer={'blocks': [f'{letter}. {shown[ci]}', 'Why: ' + why + (' ' + note if note else '')]})
    if traps:
        assert correct not in traps
        x['choiceRationale'] = {str(order.index(i)): t for i, t in sorted(traps.items())}
    Q.append(x)
    return x


R_ATM = 0.0821   # L·atm·mol⁻¹·K⁻¹, as on the course formula sheet
R = 8.314        # J·mol⁻¹·K⁻¹
NA = 6.022e23


# ============================================================ FN: variants of final-review Q1-Q29
# Two variants where chem-final-hard has no sibling; one different-twist variant otherwise.

# Q1 · isotope notation
add('FN-01A', 1, 2, 'Ion symbol from particle counts',
    'Which symbol represents an ion with 34 protons, 45 neutrons, and 36 electrons?',
    [r'\({}^{79}_{34}\mathrm{Se}^{2-}\)', r'\({}^{79}_{34}\mathrm{Se}^{2+}\)', r'\({}^{81}_{36}\mathrm{Kr}^{2-}\)',
     r'\({}^{45}_{34}\mathrm{Se}^{2-}\)'], 0,
    'Z = 34 is selenium; A = 34 + 45 = 79. Two more electrons than protons gives a 2− charge.',
    {1: 'Extra electrons make an ion negative, not positive.',
     2: 'The proton count (34) sets the element, not the electron count.',
     3: 'The mass number is protons + neutrons, not neutrons alone.'})
add('FN-01B', 1, 2, 'Which pair has equal neutron counts?',
    'Which pair contains the same number of neutrons in each species?',
    [r'\({}^{56}\mathrm{Fe}^{3+}\) and \({}^{58}\mathrm{Ni}^{2+}\)', r'\({}^{56}\mathrm{Fe}^{3+}\) and \({}^{56}\mathrm{Mn}^{2+}\)',
     r'\({}^{40}\mathrm{Ca}^{2+}\) and \({}^{40}\mathrm{Ar}\)', r'\({}^{39}\mathrm{K}^{+}\) and \({}^{40}\mathrm{Ar}\)'], 0,
    'Neutrons = A − Z: Fe 56 − 26 = 30 and Ni 58 − 28 = 30. Charge changes electrons, never neutrons.',
    {1: 'Same mass number, but Mn has Z = 25: 31 neutrons versus 30.',
     2: 'Same mass number, but Ca has 20 neutrons and Ar has 22.',
     3: 'K⁺ and Ar share 18 electrons, not neutron counts (20 vs 22).'})

# Q2 · average atomic mass (FH-02 varies the two-isotope case)
m_si, a_si = [27.9769, 28.9765, 29.9738], [0.9223, 0.0467]
a3 = 1 - sum(a_si)
avg_si = sum(m * a for m, a in zip(m_si, a_si + [a3]))
add('FN-02A', 2, 2, 'Three isotopes, one abundance missing',
    'Silicon has three stable isotopes: ²⁸Si (27.9769 u, 92.23%), ²⁹Si (28.9765 u, 4.67%), and ³⁰Si (29.9738 u). What is the average atomic mass of silicon?',
    opts(avg_si, [m_si[0] * a_si[0] + m_si[1] * a_si[1], sum(m_si) / 3, m_si[0] * a_si[0] + m_si[1] * a_si[1] + m_si[2] * (1 - a_si[0])],
         lambda v: num(v, 4) + ' u'), 0,
    f'³⁰Si is 100 − 92.23 − 4.67 = {a3 * 100:.2f}%. 27.9769(0.9223) + 28.9765(0.0467) + 29.9738(0.0310) = {avg_si:.2f} u.',
    {1: 'The third isotope’s 3.10% must still be included.', 2: 'An unweighted mean ignores abundance.',
     3: 'The third abundance is 100 − 92.23 − 4.67, not 100 − 92.23.'})
close(avg_si, 28.0855, 1e-4)

# Q3 · counting atoms (no hard sibling)
h = {'A': 2 * 25.0 / 18.02, 'B': 3 * 0.750, 'C': 4 * 4.50e23 / NA, 'D': 6 * 17.0 / 30.07}
assert max(h, key=h.get) == 'D' and sorted(h.values())[-1] - sorted(h.values())[-2] > 0.3
add('FN-03A', 3, 3, 'Most hydrogen atoms',
    ['Molar masses: H₂O 18.02, NH₃ 17.03, CH₄ 16.04, C₂H₆ 30.07 g/mol; Nₐ = 6.022 × 10²³ mol⁻¹.',
     'Which sample contains the greatest number of hydrogen atoms?'],
    ['17.0 g of C₂H₆', '25.0 g of H₂O', '0.750 mol of NH₃', '4.50 × 10²³ molecules of CH₄'], 0,
    f'Moles of H: C₂H₆ 6(17.0/30.07) = {h["D"]:.2f}; H₂O 2(25.0/18.02) = {h["A"]:.2f}; NH₃ 3(0.750) = {h["B"]:.2f}; CH₄ 4(0.747) = {h["C"]:.2f}.',
    {1: 'The largest mass is not the most atoms: 25.0 g of water holds only 2.77 mol H.',
     2: 'Most molecules, but only 3 H each: 2.25 mol H.'})
t = {'A': 3 * 1.00, 'B': 5 * 20.0 / 16.04, 'C': 2 * 2.00, 'D': 1.20e24 / NA}
assert max(t, key=t.get) == 'B'
add('FN-03B', 3, 3, 'Most atoms of any kind',
    ['Molar mass: CH₄ 16.04 g/mol; Nₐ = 6.022 × 10²³ mol⁻¹.', 'Which sample contains the greatest total number of atoms?'],
    ['20.0 g of CH₄', '1.00 mol of CO₂', '2.00 mol of O₂', '1.20 × 10²⁴ atoms of Ne'], 0,
    f'Moles of atoms: CH₄ 5(20.0/16.04) = {t["B"]:.2f}; O₂ 2(2.00) = 4.00; CO₂ 3(1.00) = 3.00; Ne 1.20 × 10²⁴/Nₐ = {t["D"]:.2f}.',
    {3: 'A large count of single atoms (1.99 mol) is still fewer atoms than 1.25 mol of five-atom CH₄.',
     2: '2.00 mol O₂ is 4.00 mol of atoms, fewer than 6.23 mol.'})

# Q4 · density and moles (FH-01 does foil thickness; this inverts to a length)
v_al = 2.50 * 26.98 / 2.70
add('FN-04A', 4, 3, 'Edge length of a cube from moles',
    'A solid aluminum cube contains 2.50 mol Al (26.98 g/mol; density 2.70 g/cm³). What is the length of one edge?',
    opts(v_al ** (1 / 3), [v_al, v_al ** 0.5, (2.50 * 26.98 * 2.70) ** (1 / 3)], lambda v: num(v, 3) + ' cm'), 0,
    f'V = (2.50 × 26.98 g)/2.70 g/cm³ = {v_al:.1f} cm³; edge = ∛{v_al:.1f} = {v_al ** (1 / 3):.2f} cm.',
    {1: 'That is the volume in cm³; a cube’s edge is its cube root.', 2: 'A cube’s edge is the cube root, not the square root.',
     3: 'Volume is mass ÷ density, not mass × density.'})

# Q5 · balancing (no hard sibling)
assert 2 * 3 == 6 * 1 and 2 * 8 == 8 * 2 and 2 * 1 + 9 * 2 == 6 * 2 + 8 * 1   # C, H, O for 2C3H8O + 9O2
add('FN-05A', 5, 3, 'Balance the combustion of an alcohol',
    'Balance with the smallest whole-number coefficients: C₃H₈O(l) + O₂(g) → CO₂(g) + H₂O(l). What is the coefficient of O₂?',
    ['9', '10', '5', '18'], 0,
    '2C₃H₈O + 9O₂ → 6CO₂ + 8H₂O. Products hold 12 + 8 = 20 O; the alcohol supplies 2, so O₂ supplies 18 (9 O₂).',
    {1: 'Propanol already contains one O per molecule; subtract those 2 O before dividing by 2.',
     2: 'That is the coefficient for propane, C₃H₈, which contains no oxygen.',
     3: 'Doubling 2C₃H₈O + 9O₂ is not the smallest whole-number set.'})
assert 2 == 2 * 1 and 3 * 1 == 3 and 3 * 4 == 3 * 4 and 3 * 2 == 2 * 3   # Fe, S, Ba/SO4, OH
add('FN-05B', 5, 3, 'Sum of coefficients in a double displacement',
    'Balance with the smallest whole numbers: Fe₂(SO₄)₃(aq) + Ba(OH)₂(aq) → Fe(OH)₃(s) + BaSO₄(s). What is the sum of all coefficients?',
    ['9', '6', '12', '8'], 0,
    'Fe₂(SO₄)₃ + 3Ba(OH)₂ → 2Fe(OH)₃ + 3BaSO₄: 1 + 3 + 2 + 3 = 9. Both products precipitate.',
    {2: 'Six Ba(OH)₂ would supply 6 Ba but only 3 BaSO₄ form; Ba no longer balances.'})

# Q6 · precipitates (no hard sibling); judged with the course solubility chart
add('FN-06A', 6, 3, 'Precipitate from a fluoride exception',
    'Using the course solubility chart, which pair of aqueous solutions forms a precipitate when mixed?',
    ['CaCl₂ and NaF', 'Ba(OH)₂ and NaNO₃', 'NH₄Cl and K₂CO₃', 'MgSO₄ and KCl'], 0,
    'CaF₂ precipitates: fluorides are usually soluble, but Mg²⁺, Ca²⁺, Sr²⁺, Ba²⁺ and Pb²⁺ fluorides are exceptions.',
    {1: 'Ba²⁺ is an exception to the hydroxide rule, so Ba(OH)₂ stays dissolved; NaNO₃ is soluble.',
     2: 'Ammonium and potassium salts are all soluble, so no product precipitates.',
     3: 'MgCl₂ and K₂SO₄ are both soluble; Mg²⁺ is not a sulfate exception.'})
add('FN-06B', 6, 3, 'Which mixture stays clear?',
    'Using the course solubility chart, which pair of aqueous solutions does NOT form a precipitate when mixed?',
    ['Ba(NO₃)₂ and NaOH', 'Sr(NO₃)₂ and Na₂SO₄', 'AgNO₃ and K₂CrO₄', 'Pb(NO₃)₂ and NaCl'], 0,
    'Ba(OH)₂ is a listed exception to the insoluble hydroxides, and NaNO₃ is soluble, so nothing precipitates.',
    {1: 'SrSO₄ precipitates: Sr²⁺ is a sulfate exception.', 2: 'Ag₂CrO₄ precipitates: chromates are insoluble except Na⁺, K⁺, NH₄⁺.',
     3: 'PbCl₂ precipitates: Pb²⁺ is a chloride exception.'})

# Q7 · net ionic (FH-E1C11 covers strong electrolytes; this uses a weak acid)
add('FN-07A', 7, 3, 'Net ionic equation with a weak acid',
    'HF is a weak acid, so it is mostly un-ionized in water. Which is the net ionic equation for HF(aq) + KOH(aq) → KF(aq) + H₂O(l)?',
    ['HF(aq) + OH⁻(aq) → F⁻(aq) + H₂O(l)', 'H⁺(aq) + OH⁻(aq) → H₂O(l)', 'K⁺(aq) + F⁻(aq) → KF(s)',
     'HF(aq) + K⁺(aq) + OH⁻(aq) → KF(aq) + H₂O(l)'], 0,
    'Weak acids stay molecular; KOH and KF are strong electrolytes. K⁺ is the only spectator.',
    {1: 'That net equation is for a strong acid; HF is not split into H⁺ and F⁻.',
     2: 'KF is soluble, so it does not precipitate.', 3: 'K⁺ appears unchanged on both sides and must be cancelled.'})

# Q8 · ion concentration after mixing (FH-04 finds a concentration; this solves for a volume)
v8 = (0.400 * 0.0500 - 0.100 * 0.0500) / (3 * 0.250 - 0.400)
add('FN-08A', 8, 3, 'Volume needed to reach a target ion concentration',
    'What volume of 0.250 M Na₃PO₄ must be added to 50.0 mL of 0.100 M NaCl so that [Na⁺] = 0.400 M after mixing? Assume volumes add.',
    opts(v8 * 1000, [20.0, 0.400 * 0.0500 / (3 * 0.250 - 0.400) * 1000, 0.400 * 0.0500 / 0.250 * 1000], lambda v: num(v, 3) + ' mL'), 0,
    f'Na⁺ balance: 0.750V + 0.00500 = 0.400(V + 0.0500), so 0.350V = 0.0150 and V = {v8 * 1000:.1f} mL.',
    {1: 'The added solution also dilutes the mixture; the total volume is V + 50.0 mL.',
     2: 'The NaCl already supplies 0.00500 mol Na⁺.', 3: 'Each Na₃PO₄ supplies three Na⁺, and the volumes combine.'})

# Q9 · empirical formula (FH-03, N04 cover molecular/combustion; this needs a ×2 step)
fe, o = 69.94 / 55.845, 30.06 / 15.999
close(o / fe, 1.5, 0.002)
add('FN-09A', 9, 3, 'An empirical formula that needs a multiplier',
    'An iron oxide is 69.94% Fe and 30.06% O by mass (Fe 55.845, O 15.999 g/mol). What is its empirical formula?',
    ['Fe₂O₃', 'FeO', 'FeO₂', 'Fe₃O₄'], 0,
    f'Fe {fe:.4f} mol and O {o:.4f} mol per 100 g give O/Fe = {o / fe:.3f} ≈ 1.5; doubling gives Fe₂O₃.',
    {1: 'O:Fe is 1.50, not 1; ratios ending in .5 must be doubled, not rounded.',
     2: 'Rounding 1.5 up to 2 changes the formula; multiply by 2 instead.',
     3: 'Fe₃O₄ has O:Fe = 1.33, not 1.50.'})

# Q10 · limiting reactant → product mass (no hard sibling for the solid-product case)
n_h2, n_o2 = 4.00 / 2.016, 16.0 / 32.00
assert n_o2 < n_h2 / 2
m_h2o = 2 * n_o2 * 18.02
add('FN-10A', 10, 4, 'More grams does not mean more moles',
    ['Molar masses: H₂ 2.016, O₂ 32.00, H₂O 18.02 g/mol.', 'A mixture of 4.00 g H₂ and 16.0 g O₂ reacts completely: 2H₂(g) + O₂(g) → 2H₂O(l). What mass of water forms?'],
    opts(m_h2o, [n_h2 * 18.02, 20.0, n_o2 * 18.02], lambda v: num(v, 3) + ' g'), 0,
    f'H₂ {n_h2:.3f} mol needs {n_h2 / 2:.3f} mol O₂, but only {n_o2:.3f} mol is present, so O₂ limits: 2({n_o2:.3f}) mol H₂O × 18.02 = {m_h2o:.1f} g.',
    {1: 'That uses H₂ as limiting; H₂ is in excess.', 2: 'Mass is conserved only if both reactants are used up; excess H₂ remains.',
     3: 'Each O₂ gives two H₂O, not one.'})
n_n2, n_h = 28.0 / 28.02, 5.00 / 2.016
assert n_h < 3 * n_n2
left = 28.0 - (n_h / 3) * 28.02
add('FN-10B', 10, 4, 'Mass of the excess reactant left over',
    ['Molar masses: N₂ 28.02, H₂ 2.016 g/mol.', '28.0 g N₂ and 5.00 g H₂ react: N₂(g) + 3H₂(g) → 2NH₃(g). What remains after reaction is complete?'],
    [f'{left:.2f} g of N₂', f'{28.0 - left:.1f} g of N₂', f'{left:.2f} g of H₂', f'{5.00 - n_n2 * 2.016:.2f} g of H₂'], 0,
    f'H₂ ({n_h:.3f} mol) needs {n_h / 3:.4f} mol N₂ of the {n_n2:.4f} mol present, so H₂ limits; N₂ left = 28.0 − {(n_h / 3) * 28.02:.2f} = {left:.2f} g.',
    {1: 'That is the N₂ consumed, not the N₂ left.', 2: 'H₂ is the limiting reactant, so none of it remains.',
     3: 'That assumes a 1:1 ratio; the reaction uses 3 H₂ per N₂.'})
close(left, 4.84, 0.002)

# Q11 · percent yield (FH-06/E1C19 work backward from yield; this goes forward)
cao = 25.0 / 100.09 * 56.08
add('FN-11A', 11, 4, 'Actual mass from a percent yield',
    ['Molar masses: CaCO₃ 100.09, CaO 56.08 g/mol.', 'Heating 25.0 g CaCO₃ gives CaO and CO₂ with an 85.0% yield. What mass of CaO is collected?'],
    opts(cao * 0.850, [cao, cao / 0.850, 25.0 * 0.850], lambda v: num(v, 3) + ' g'), 0,
    f'Theoretical CaO = (25.0/100.09)(56.08) = {cao:.2f} g; actual = 0.850 × {cao:.2f} = {cao * 0.85:.1f} g.',
    {1: 'That is the theoretical yield; the actual yield is 85.0% of it.', 2: 'Dividing by 0.850 finds a starting mass, not an actual yield.',
     3: 'Percent yield applies to the product’s theoretical mass, not the reactant’s mass.'})

# Q12 · titration (FH-07 finds volumes/molarity; this finds a molar mass)
mm_acid = 0.2500 / (0.02780 * 0.1000 / 2)
add('FN-12A', 12, 4, 'Molar mass of a diprotic acid by titration',
    'A 0.2500 g sample of a diprotic acid H₂A is titrated to the second equivalence point (H₂A + 2NaOH → Na₂A + 2H₂O) with 27.80 mL of 0.1000 M NaOH. What is the molar mass of H₂A?',
    opts(mm_acid, [mm_acid / 2, mm_acid / 4, mm_acid / 1000], lambda v: num(v, 4) + ' g/mol'), 0,
    f'mol NaOH = 0.02780 × 0.1000 = 2.780 × 10⁻³; mol H₂A = half of that; 0.2500 g ÷ 1.390 × 10⁻³ mol = {mm_acid:.1f} g/mol.',
    {1: 'That treats the acid as monoprotic.', 2: 'Moles of H₂A are half the NaOH, not double.',
     3: 'Convert 27.80 mL to liters before multiplying by molarity.'})

# Q13 · ideal gas law (one twist: units)
n13 = (1520 / 760) * 12.0 / (R_ATM * 298.15)
add('FN-13A', 13, 5, 'Mass of gas in a tank with unit traps',
    'What mass of O₂ (32.00 g/mol) is in a 12.0 L tank at 25 °C and 1520 mmHg? R = 0.0821 L·atm·mol⁻¹·K⁻¹.',
    opts(n13 * 32.00, [2.000 * 12.0 / (R_ATM * 25) * 32.00, 1520 * 12.0 / (R_ATM * 298.15) * 32.00, n13 * 16.00],
         lambda v: (sci(v, 3) if v > 1e4 else num(v, 3)) + ' g'), 0,
    f'P = 2.000 atm, T = 298.15 K: n = PV/RT = {n13:.4f} mol; × 32.00 = {n13 * 32:.1f} g.',
    {1: 'Temperature must be in kelvins.', 2: 'Convert mmHg to atm (÷ 760) to match R.', 3: 'Oxygen gas is O₂, 32.00 g/mol.'})

# Q14 · molar mass from gas data (no hard sibling)
mm14 = 1.78 * R_ATM * 273.15
close(mm14, 39.95, 0.002)
assert abs(1.78 * R_ATM * 298.15 - 44.01) / 44.01 < 0.012   # the room-temperature slip lands on CO₂
add('FN-14A', 14, 5, 'Identify a gas from its density',
    'An unknown gas has a density of 1.78 g/L at 0.00 °C and 1.00 atm. Which gas is it? R = 0.0821 L·atm·mol⁻¹·K⁻¹.',
    ['Ar', 'CO₂', 'O₂', 'C₂H₆'], 0,
    f'M = dRT/P = 1.78 × 0.0821 × 273.15 = {mm14:.1f} g/mol, matching Ar (39.95 g/mol).',
    {1: 'Using 25 °C (298 K) instead of 0 °C gives about 43.6 g/mol, close to CO₂.',
     2: 'O₂ is 32.00 g/mol; M = dRT/P is near 40.'})
n14 = (745 / 760) * 0.2500 / (R_ATM * 373.15)
add('FN-14B', 14, 5, 'Molar mass of a vaporized liquid',
    'A 0.500 g sample of a volatile liquid exactly fills a 250.0 mL flask as vapor at 100.0 °C and 745 torr. What is its molar mass? R = 0.0821 L·atm·mol⁻¹·K⁻¹.',
    opts(0.500 / n14, [0.500 / (n14 * 373.15 / 100.0), 0.500 / (745 * 0.2500 / (R_ATM * 373.15)), 0.500 / (n14 * 1000)],
         lambda v: num(v, 3) + ' g/mol'), 0,
    f'n = (745/760 atm)(0.2500 L)/(0.0821 × 373.15 K) = {n14:.3e} mol; M = 0.500 g ÷ n = {0.5 / n14:.1f} g/mol.'.replace('e-03', ' × 10⁻³'),
    {1: 'Temperature must be in kelvins.', 2: 'Convert 745 torr to atm (÷ 760) to match R.', 3: 'Use 0.2500 L, not 250.0.'})

# Q15 · gas stoichiometry (FH-08 finds product volume; this finds reactant volume)
n15 = 10.0 / 44.10 * 5
add('FN-15A', 15, 5, 'Volume of oxygen to burn a fuel',
    'What volume of O₂ at 1.00 atm and 298 K is needed to burn 10.0 g of propane (44.10 g/mol) completely? C₃H₈ + 5O₂ → 3CO₂ + 4H₂O. R = 0.0821 L·atm·mol⁻¹·K⁻¹.',
    opts(n15 * R_ATM * 298, [n15 / 5 * R_ATM * 298, n15 * 3 / 5 * R_ATM * 298, n15 * 22.4], lambda v: num(v, 3) + ' L'), 0,
    f'mol O₂ = 5(10.0/44.10) = {n15:.3f}; V = nRT/P = {n15:.3f} × 0.0821 × 298 = {n15 * R_ATM * 298:.1f} L.',
    {1: 'Five O₂ are needed per propane.', 2: 'The 3 is the CO₂ coefficient; use O₂’s 5.',
     3: '22.4 L/mol applies only at 0 °C and 1 atm, not 298 K.'})

# Q16 · molecular speeds (no hard sibling)
ratio16 = math.sqrt(32.00 / 4.003)
add('FN-16A', 16, 5, 'Speed ratio at one temperature',
    'At the same temperature, by what factor is the root-mean-square speed of He (4.003 g/mol) greater than that of O₂ (32.00 g/mol)?',
    opts(ratio16, [32.00 / 4.003, 1 / ratio16, 1.0], lambda v: num(v, 3)), 0,
    f'v_rms ∝ √(1/M): √(32.00/4.003) = {ratio16:.2f}. Same T means equal average kinetic energy, so the lighter gas moves faster.',
    {1: 'Speed depends on the square root of the mass ratio.', 2: 'The lighter gas is faster, so the factor exceeds 1.',
     3: 'Equal temperature gives equal kinetic energy, not equal speed.'})
v16 = {g: math.sqrt(3 * R * T / (M / 1000)) for g, (T, M) in
       {'He': (100, 4.003), 'N2': (600, 28.02), 'Ar': (1200, 39.95), 'H2': (40, 2.016)}.items()}
assert max(v16, key=v16.get) == 'Ar' and min(v16['Ar'] - v for g, v in v16.items() if g != 'Ar') > 60
add('FN-16B', 16, 5, 'Fastest molecules at different temperatures',
    'Which sample has the highest root-mean-square molecular speed? Molar masses: He 4.003, N₂ 28.02, Ar 39.95, H₂ 2.016 g/mol.',
    ['Ar at 1200 K', 'He at 100 K', 'N₂ at 600 K', 'H₂ at 40 K'], 0,
    'v_rms = √(3RT/M) ∝ √(T/M): Ar √(1200/39.95) = 5.48, He 5.00, N₂ 4.63, H₂ 4.45 → about 866, 789, 731 and 703 m/s.',
    {3: 'The lightest gas is not fastest when its temperature is very low: √(T/M) decides.',
     1: 'He is light, but at 100 K √(T/M) = 5.00 is below Ar’s 5.48.'}, diff='hard')

# Q17 · ion configuration (FH-E2B02 asks valence electrons of atoms)
add('FN-17A', 17, 6, 'Which electron leaves first?',
    'When a ground-state Fe atom ([Ar] 4s² 3d⁶) forms Fe²⁺, which set of quantum numbers (n, ℓ, mℓ, mₛ) could describe an electron that is removed?',
    ['(4, 0, 0, −½)', '(3, 2, +2, −½)', '(4, 1, 0, +½)', '(3, 1, −1, +½)'], 0,
    'Transition metals lose their ns electrons before (n−1)d electrons: Fe²⁺ is [Ar] 3d⁶, so the 4s electrons (n = 4, ℓ = 0) leave.',
    {1: '3d electrons stay; 4s is emptied first when the ion forms.', 2: 'Ground-state Fe has no 4p electrons.',
     3: '3p is a core subshell and is not ionized here.'})

# Q18 · orbital diagrams (no hard sibling); [ ] is an empty orbital
add('FN-18A', 18, 6, 'Which rule does each diagram break?',
    'Which orbital diagram for a nitrogen atom (2s² 2p³) violates Hund’s rule but not the Pauli exclusion principle? A box [ ] is one orbital.',
    ['2s [↑↓]   2p [↑↓][↑][ ]', '2s [↑↓]   2p [↑][↑][↑]', '2s [↑↑]   2p [↑][↑][↑]', '2s [↑]   2p [↑↓][↑][↑]'], 0,
    'Hund’s rule fills degenerate 2p orbitals singly with parallel spins before pairing; pairing in one while another stays empty breaks it.',
    {1: 'This is the correct ground state: three unpaired 2p electrons.', 2: 'Two parallel spins in one orbital break the Pauli principle.',
     3: 'This puts an electron in 2p before 2s is full (aufbau). Its 2p pairing is forced, since there are four 2p electrons.'})
add('FN-18B', 18, 6, 'Ground state of a transition-metal ion',
    'Which describes the ground-state electron configuration of Fe³⁺ (Fe: Z = 26)?',
    ['[Ar] 3d⁵, with five unpaired electrons', '[Ar] 4s² 3d³, with three unpaired electrons',
     '[Ar] 4s¹ 3d⁴, with five unpaired electrons', '[Ar] 3d⁵, with one unpaired electron'], 0,
    'Fe is [Ar] 4s² 3d⁶; remove both 4s electrons and one 3d electron. Hund’s rule puts one electron in each of the five 3d orbitals.',
    {1: 'Ions lose 4s electrons before 3d.', 2: 'Fe³⁺ has 23 electrons and all 4s electrons are removed first.',
     3: 'Five electrons occupy five 3d orbitals singly before any pairing.'})

# Q19 · counting by quantum number (FH-10 counts mℓ / n,mₛ; this counts ℓ)
add('FN-19A', 19, 6, 'Electrons with ℓ = 1',
    'How many electrons in a ground-state bromine atom ([Ar] 4s² 3d¹⁰ 4p⁵) have ℓ = 1?',
    ['17', '5', '12', '18'], 0,
    'ℓ = 1 is every p electron: 2p⁶ + 3p⁶ + 4p⁵ = 17.',
    {1: 'Core 2p and 3p electrons also have ℓ = 1.', 2: 'Include the five 4p electrons.', 3: 'Br has 4p⁵, not a filled 4p⁶.'})

# Q20 · ionization energy (N02 covers successive IE)
add('FN-20A', 20, 6, 'An exception at the start of a period',
    'Which atom has the highest first ionization energy?', ['Be', 'B', 'Mg', 'Al'], 0,
    'IE falls down a group (Be > Mg, B > Al), and Be > B because boron’s 2p electron is easier to remove than beryllium’s 2s electron (Be 899, B 801 kJ/mol).',
    {1: 'B lies to the right of Be, but its single 2p electron is easier to remove than a 2s electron.',
     2: 'Mg lies below Be, so its outer electron is farther from the nucleus.'})
add('FN-20B', 20, 6, 'Half-filled subshell exception',
    'Which order of first ionization energy, lowest to highest, is correct?',
    ['S < P < Cl', 'P < S < Cl', 'Cl < S < P', 'P < Cl < S'], 0,
    'S’s fourth 3p electron is paired, and the repulsion makes it easier to remove than P’s half-filled 3p³ (S 1000 < P 1012 < Cl 1251 kJ/mol).',
    {1: 'The strict left-to-right trend misses the half-filled 3p³ exception.', 2: 'IE generally rises across a period, so Cl is highest.'})

# Q21 · lone pairs (FH-E2B03 counts central-atom lone pairs; this counts all)
assert 2 * 4 + 3 * 1 + 2 * 6 + 1 - 2 * (3 + 1 + 2 + 1) == 2 * 5
add('FN-21A', 21, 7, 'All lone pairs in acetate',
    'How many lone pairs are in the Lewis structure of the acetate ion, CH₃COO⁻ (one major resonance form)?',
    ['5', '4', '6', '8'], 0,
    '24 valence electrons; 7 bonding pairs (3 C–H, C–C, C=O counted as 2, C–O) use 14, leaving 10 = 5 lone pairs: 2 on the C=O oxygen and 3 on O⁻.',
    {1: 'Count the extra electron of the 1− charge: 24 electrons, not 23.', 2: 'The C=O double bond uses two pairs, leaving 5 lone pairs, not 6.'})

# Q22 · formal charge (FH-14, E2B09, N08 cover other ions)
fc = lambda v, lone, bonds: v - lone - bonds
assert fc(7, 2, 3) == 2 and fc(7, 2, 5) == 0 and fc(7, 2, 6) == -1 and fc(6, 6, 1) == -1 and fc(6, 4, 2) == 0
add('FN-22A', 22, 7, 'Minimizing formal charge in chlorate',
    'For ClO₃⁻ drawn with three Cl–O single bonds, octets on every atom, and one lone pair on Cl, what is the formal charge on Cl? How many Cl=O double bonds does the structure that minimizes formal charges have?',
    ['+2; two', '+2; three', '0; none', '+1; one'], 0,
    'Single bonds: FC(Cl) = 7 − 2 − 3 = +2. Two Cl=O bonds give FC(Cl) = 7 − 2 − 5 = 0 and leave the 1− charge on the single-bonded O.',
    {1: 'Three double bonds give Cl a formal charge of 7 − 2 − 6 = −1, which is worse.',
     2: 'In the all-single-bond structure, Cl owns 2 + 3 = 5 electrons, not 7.'})

# Q23 · shape and angle (one twist: lone pair on a trigonal-planar center)
add('FN-23A', 23, 7, 'Shape and angle with one lone pair',
    'What are the molecular shape and approximate O–S–O bond angle of SO₂?',
    ['Bent, slightly less than 120°', 'Linear, 180°', 'Bent, about 109.5°', 'Trigonal planar, 120°'], 0,
    'S has three electron domains (two bonding groups + one lone pair): trigonal-planar electron geometry and a bent shape compressed below 120°.',
    {1: 'S keeps a lone pair, unlike CO₂.', 2: 'S has three domains, not four.', 3: 'Lone pairs are not counted in the molecular shape.'})

# Q24 · electron vs molecular geometry (FH-15 covers ordinary cases)
add('FN-24A', 24, 7, 'Linear shape, non-linear electron geometry',
    'Which species has a trigonal bipyramidal electron-domain geometry but a linear molecular shape?',
    ['I₃⁻', 'CO₂', 'BeCl₂', 'HCN'], 0,
    'The central I has 2 bonds + 3 lone pairs = 5 domains (trigonal bipyramidal); the lone pairs sit equatorially, leaving a linear I–I–I.',
    {1: 'CO₂ has only two domains (linear electron geometry).', 2: 'Be has two domains and no lone pairs.',
     3: 'The central C has two domains: linear electron geometry.'})

# Q25 · zero dipole (FH-15 has one polarity item; two different twists here)
add('FN-25A', 25, 7, 'Polar bonds, lone pairs, zero dipole',
    'Which molecule has polar bonds and lone pairs on its central atom, yet a zero net dipole moment?',
    ['XeF₄', 'SF₄', 'NF₃', 'OF₂'], 0,
    'XeF₄ is square planar: its two lone pairs sit opposite each other and the four Xe–F dipoles cancel.',
    {1: 'SF₄ is seesaw-shaped, so its bond dipoles do not cancel.', 2: 'NF₃ is trigonal pyramidal and polar.', 3: 'OF₂ is bent and polar.'})
add('FN-25B', 25, 7, 'Find the polar molecule',
    'Which molecule is polar?', ['ClF₃', 'PCl₅', 'SF₆', 'CO₂'], 0,
    'ClF₃ has 3 bonds + 2 lone pairs on Cl: T-shaped, so its dipoles do not cancel. The other three are symmetric.',
    {1: 'Trigonal bipyramidal with identical ligands: dipoles cancel.', 2: 'Octahedral with identical ligands: nonpolar.',
     3: 'Linear and symmetric: the two C=O dipoles cancel.'})

# Q26 · hybridization (FH-15 covers it; this mixes four central atoms)
add('FN-26A', 26, 7, 'Match each center to its hybridization',
    'Which central-atom hybridization is correct?', ['SF₄: sp³d', 'CO₂: sp²', 'NH₄⁺: sp²', 'BF₃: sp³'], 0,
    'S in SF₄ has 4 bonds + 1 lone pair = 5 domains: sp³d. CO₂ is sp (2 domains), NH₄⁺ sp³ (4), BF₃ sp² (3).',
    {1: 'C in CO₂ has two domains: sp.', 2: 'N in NH₄⁺ has four domains: sp³.', 3: 'B in BF₃ has three domains: sp².'})

# Q27 · vapor pressure / boiling point (no hard sibling)
add('FN-27A', 27, 8, 'Highest vapor pressure among similar molecules',
    'Which liquid has the highest vapor pressure at 25 °C?', ['CH₃OCH₃', 'CH₃OH', 'CH₃CH₂OH', 'H₂O'], 0,
    'Dimethyl ether has an O but no O–H donor, so it cannot hydrogen-bond to itself. The three others can, and they hold their molecules more tightly.',
    {1: 'Methanol has an O–H donor and hydrogen-bonds to itself.', 2: 'Ethanol has an O–H donor and is heavier than the ether.',
     3: 'Water forms the most hydrogen bonds per molecule, giving the lowest vapor pressure here.'})
add('FN-27B', 27, 8, 'Boiling points down group 16',
    'Which ranks normal boiling points from lowest to highest?', ['H₂S < H₂Se < H₂O', 'H₂O < H₂S < H₂Se', 'H₂Se < H₂S < H₂O', 'H₂S < H₂O < H₂Se'], 0,
    'H₂S → H₂Se rises with size and dispersion; H₂O is far higher because it hydrogen-bonds (−60, −41, 100 °C).',
    {1: 'Molar mass alone misses water’s hydrogen bonding.', 3: 'Water’s hydrogen bonds outweigh the larger dispersion forces of H₂Se.'})

# Q28 · phase diagram (FH-17 covers the melting line; this uses the triple point)
add('FN-28A', 28, 8, 'Below the triple-point pressure',
    'A substance has its triple point at 0.40 atm and −20 °C. A solid sample at 0.20 atm is heated slowly at constant pressure. What happens?',
    ['It sublimes directly to gas.', 'It melts, then boils.', 'It melts and stays liquid.', 'It stays solid at any temperature.'], 0,
    'Below the triple-point pressure the liquid region is never crossed: the solid–gas boundary is the only phase change.',
    {1: 'Liquid is stable only above the triple-point pressure.'})

# Q29 · Clausius-Clapeyron (FH-16, N09 find ΔHvap or boiling points; this finds a vapor pressure)
k29 = 38600 / R * (1 / 298.15 - 1 / 351.45)
p29 = 760 * math.exp(-k29)
add('FN-29A', 29, 8, 'Vapor pressure below the normal boiling point',
    'Ethanol boils normally at 78.3 °C (760 torr) with ΔHvap = 38.6 kJ/mol. Estimate its vapor pressure at 25.0 °C. Treat ΔHvap as constant; R = 8.314 J·mol⁻¹·K⁻¹.',
    opts(p29, [760 * math.exp(k29), 760 * math.exp(-38.6 / R * (1 / 298.15 - 1 / 351.45)), p29 / 760],
         lambda v: (sci(v, 3) if v > 1e3 else num(v, 3)) + ' torr'), 0,
    f'ln(P/760) = −(38600/8.314)(1/298.15 − 1/351.45) = −{k29:.3f}, so P = 760 e^(−{k29:.3f}) = {p29:.1f} torr.',
    {1: 'A sign slip: below the boiling point the vapor pressure must be less than 760 torr.',
     2: 'ΔHvap must be in J/mol to match R.', 3: 'e^(−2.36) is P/760; multiply by 760 torr.'})

# ============================================================ FN: variants of final-review Q30-Q50

# Q30 · thermal equilibrium (no hard sibling)
t30 = (50.0 * 0.449 * 150.0 + 100.0 * 4.184 * 20.0) / (50.0 * 0.449 + 100.0 * 4.184)
swap = (50.0 * 4.184 * 150.0 + 100.0 * 0.449 * 20.0) / (50.0 * 4.184 + 100.0 * 0.449)
add('FN-30A', 30, 9, 'Hot metal dropped into water',
    'A 50.0 g piece of iron (c = 0.449 J/g·°C) at 150.0 °C is dropped into 100.0 g of water (c = 4.184 J/g·°C) at 20.0 °C in an insulated cup. What is the final temperature?',
    opts(t30, [(50 * 150 + 100 * 20) / 150, 85.0, swap], lambda v: num(v, 3) + ' °C'), 0,
    f'Heat lost by iron = heat gained by water: 50.0(0.449)(150 − T) = 100.0(4.184)(T − 20.0), so T = {t30:.1f} °C.',
    {1: 'A mass-weighted average ignores the very different specific heats.', 2: 'A plain average ignores both masses and specific heats.',
     3: 'The specific heats were swapped between iron and water.'})
q_w = 60.0 * 4.184 * (25.4 - 22.0)
c30 = q_w / (22.0 * (98.0 - 25.4))
add('FN-30B', 30, 9, 'Specific heat of an unknown metal',
    'A 22.0 g metal sample at 98.0 °C is placed in 60.0 g of water at 22.0 °C (c = 4.184 J/g·°C). The final temperature is 25.4 °C. What is the specific heat of the metal?',
    opts(c30, [q_w / (22.0 * (98.0 - 22.0)), 22.0 * 4.184 * 3.4 / (60.0 * 72.6), q_w / (22.0 * 25.4)], lambda v: num(v, 3) + ' J/g·°C'), 0,
    f'q(water) = 60.0 × 4.184 × 3.4 = {q_w:.0f} J = −q(metal); c = {q_w:.0f} ÷ (22.0 × 72.6) = {c30:.3f} J/g·°C.',
    {1: 'The metal ends at 25.4 °C, so its ΔT is 98.0 − 25.4 = 72.6 °C.', 2: 'The masses were swapped.',
     3: 'Use the metal’s temperature change, not its final temperature.'}, diff='hard')

# Q31 · phase-change heat budget (FH-18 finds final states; this solves for a mass)
m31 = 200.0 * 4.18 * 60.0 / 334
add('FN-31A', 31, 9, 'Ice needed to cool water to 0 °C',
    'What mass of ice at 0 °C must be added to 200. g of water at 60.0 °C so that the final mixture is all liquid at exactly 0 °C? c(water) = 4.18 J/g·°C; ΔHfus = 334 J/g; ΔHvap = 2260 J/g.',
    opts(m31, [200.0 * 60.0 / 334, 200.0 * 4.18 * 60.0 / 2260, 200.0], lambda v: num(v, 3) + ' g'), 0,
    f'Heat released cooling the water = 200 × 4.18 × 60.0 = {200 * 4.18 * 60:.0f} J melts m × 334 J/g, so m = {m31:.0f} g.',
    {1: 'Multiply by the specific heat, 4.18 J/g·°C.', 2: 'Melting uses ΔHfus, not ΔHvap.',
     3: 'Ice absorbs latent heat while melting; it is not equal-mass mixing.'})

# Q32 · heating curves (no hard sibling)
add('FN-32A', 32, 9, 'Why the boiling plateau is longer',
    'On a heating curve for water heated at a constant rate, the plateau at 100 °C is much longer than the plateau at 0 °C. What does this show?',
    ['ΔHvap is much larger than ΔHfus, so vaporization needs more energy.', 'Liquid water has a larger specific heat than ice.',
     'The temperature is higher at 100 °C, so any process there takes longer.', 'Gaseous water has stronger intermolecular forces than liquid water.'], 0,
    'Plateau length = heat absorbed at constant T = n·ΔH(phase change). Vaporization separates the molecules completely, so ΔHvap (40.7) ≫ ΔHfus (6.01 kJ/mol).',
    {1: 'Specific heat sets the slope of a sloped region, not a plateau’s length.',
     3: 'Vaporizing removes almost all intermolecular attraction.'})
q32 = 36.0 * 2.09 * 10.0 + 36.0 * 334 + 36.0 * 4.18 * 25.0
add('FN-32B', 32, 9, 'Heat to take cold ice to warm water',
    'How much heat is needed to turn 36.0 g of ice at −10.0 °C into liquid water at 25.0 °C? c(ice) = 2.09 and c(water) = 4.18 J/g·°C; ΔHfus = 334 J/g.',
    opts(q32 / 1000, [(36.0 * 2.09 * 10.0 + 36.0 * 4.18 * 25.0) / 1000, 36.0 * 4.18 * 35.0 / 1000, (36.0 * 334 + 36.0 * 4.18 * 25.0) / 1000],
         lambda v: num(v, 3) + ' kJ', tol=0.03), 0,
    f'Warm the ice: 36.0(2.09)(10.0) = 752 J; melt it: 36.0(334) = 12,024 J; warm the water: 36.0(4.18)(25.0) = 3,762 J. Total {q32 / 1000:.1f} kJ.',
    {1: 'The melting plateau (36.0 g × 334 J/g) dominates; it cannot be skipped.', 2: 'This skips melting and uses water’s c across both phases.',
     3: 'Include warming the ice from −10.0 °C to 0 °C.'}, diff='hard')

# Q33 · Hess (FH-19 does reversal/scaling with three equations)
h33 = -393.5 - (-283.0)
add('FN-33A', 33, 9, 'Enthalpy of a reaction you cannot run cleanly',
    'Given C(s) + O₂(g) → CO₂(g), ΔH = −393.5 kJ and CO(g) + ½O₂(g) → CO₂(g), ΔH = −283.0 kJ, what is ΔH for C(s) + ½O₂(g) → CO(g)?',
    opts(h33, [-393.5 - 283.0, -h33, -393.5 + 2 * 283.0], lambda v: ('+' if v > 0 else '') + num(v, 4) + ' kJ'), 0,
    'Keep the first equation and reverse the second (CO₂ → CO + ½O₂, +283.0 kJ). Sum: −393.5 + 283.0 = −110.5 kJ.',
    {1: 'The second equation must be reversed before adding.', 2: 'Reverse only the CO equation, not the result.',
     3: 'The CO equation is used once, not doubled.'})

# Q34 · bond enthalpies (FH-20 varies small molecules; this is a combustion)
broken, formed = 4 * 413 + 2 * 495, 2 * 799 + 4 * 463
add('FN-34A', 34, 9, 'Combustion enthalpy from bond energies',
    'Estimate ΔH for CH₄(g) + 2O₂(g) → CO₂(g) + 2H₂O(g). Bond enthalpies (kJ/mol): C–H 413, O=O 495, C=O (in CO₂) 799, O–H 463.',
    opts(broken - formed, [formed - broken, (4 * 413 + 495) - (2 * 799 + 2 * 463), broken - (2 * 799 + 2 * 463)],
         lambda v: ('+' if v > 0 else '−' if v < 0 else '') + str(abs(round(v))) + ' kJ'), 0,
    f'Broken: 4(413) + 2(495) = {broken}; formed: 2(799) + 4(463) = {formed}. ΔH ≈ {broken} − {formed} = {broken - formed} kJ.',
    {1: 'ΔH ≈ bonds broken − bonds formed, not the reverse.', 2: 'Two O₂ and two H₂O molecules: use the coefficients.',
     3: 'Each H₂O has two O–H bonds: four O–H bonds form.'})
close(broken - formed, -808, 1e-9)

# Q35 · heat with a limiting reactant (FH-22 covers exothermic cases)
n35 = {'N2': 10.0 / 28.02, 'O2': 10.0 / 32.00}
assert n35['O2'] < n35['N2']
add('FN-35A', 35, 9, 'Heat absorbed with a limiting reactant',
    'N₂(g) + O₂(g) → 2NO(g), ΔH = +180.6 kJ. How much heat is involved when 10.0 g N₂ (28.02 g/mol) reacts with 10.0 g O₂ (32.00 g/mol)?',
    [f'{n35["O2"] * 180.6:.1f} kJ absorbed', f'{n35["N2"] * 180.6:.1f} kJ absorbed', f'{2 * n35["O2"] * 180.6:.0f} kJ absorbed',
     f'{n35["O2"] * 180.6:.1f} kJ released'], 0,
    f'O₂ limits ({n35["O2"]:.4f} < {n35["N2"]:.4f} mol). ΔH is per mole of reaction (1 O₂): {n35["O2"]:.4f} × 180.6 = {n35["O2"] * 180.6:.1f} kJ, absorbed because ΔH > 0.',
    {1: 'N₂ is in excess; O₂ limits.', 2: '180.6 kJ is per mole of reaction as written (2 mol NO), not per mole of NO.',
     3: 'A positive ΔH means heat is absorbed.'})

# Q36 · ΔHf (FH-21 computes ΔH°rxn; this back-solves a ΔHf)
hf36 = 2 * -393.5 + 3 * -285.8 - (-1366.8)
add('FN-36A', 36, 9, 'Back out an enthalpy of formation',
    'C₂H₅OH(l) + 3O₂(g) → 2CO₂(g) + 3H₂O(l), ΔH° = −1366.8 kJ. With ΔH°f: CO₂(g) −393.5 and H₂O(l) −285.8 kJ/mol, what is ΔH°f of C₂H₅OH(l)?',
    opts(hf36, [-hf36, 2 * -393.5 + 3 * -285.8 + (-1366.8), -393.5 - 285.8 + 1366.8], lambda v: ('+' if v > 0 else '') + num(v, 4) + ' kJ/mol'), 0,
    f'ΔH°rxn = [2(−393.5) + 3(−285.8)] − ΔH°f(ethanol), so ΔH°f = −1644.4 + 1366.8 = {hf36:.1f} kJ/mol (O₂ is 0).',
    {1: 'Sign slip when solving for the reactant term.', 2: 'The reaction ΔH must be subtracted from the product sum, not added.',
     3: 'Multiply by the coefficients 2 and 3.'})

# Q37 · ΔS° (FH-23 builds from balancing; this tests phase choice)
s37 = 2 * 70.0 - (2 * 130.7 + 205.2)
add('FN-37A', 37, 10, 'Use the entropy for the right phase',
    '2H₂(g) + O₂(g) → 2H₂O(l). S° (J/mol·K): H₂(g) 130.7, O₂(g) 205.2, H₂O(l) 70.0, H₂O(g) 188.8. What is ΔS°?',
    opts(s37, [2 * 188.8 - (2 * 130.7 + 205.2), 70.0 - (130.7 + 205.2), -s37], lambda v: ('+' if v > 0 else '') + minus(f'{v:.1f}') + ' J/K'), 0,
    f'ΔS° = 2(70.0) − [2(130.7) + 205.2] = {s37:.1f} J/K: three moles of gas become liquid.',
    {1: 'The product is liquid water, so use 70.0, not the gas value.', 2: 'Multiply each S° by its coefficient.',
     3: 'Gas → liquid lowers entropy; ΔS° is negative.'})

# Q38 · sign of ΔS (FH-24 pairs it with ΔG; this uses gas dissolution, slide 11)
add('FN-38A', 38, 10, 'A dissolving process with ΔS < 0',
    'For which process is ΔS(system) negative?',
    ['CO₂(g) dissolving in water', 'NaCl(s) dissolving in water', 'Br₂(l) → Br₂(g)', 'N₂O₄(g) → 2NO₂(g)'], 0,
    'A gas already has very high entropy; dissolving confines its molecules in the liquid, so ΔS < 0 (unlike dissolving a solid).',
    {1: 'Dissolving an ionic solid frees the ions, so entropy increases.', 2: 'Liquid → gas increases entropy.',
     3: 'One gas molecule becomes two, so entropy increases.'})

# Q39 · ΔG (FH-24 covers signs and crossover; this is the J/kJ trap)
g39 = 44.0 - 298 * 118.9 / 1000
add('FN-39A', 39, 10, 'Gibbs energy with mixed units',
    'For H₂O(l) → H₂O(g) at 298 K, ΔH° = +44.0 kJ and ΔS° = +118.9 J/K. What is ΔG°, and is the process spontaneous under standard conditions?',
    [f'+{g39:.2f} kJ; nonspontaneous', f'−{g39:.2f} kJ; spontaneous', f'{sci(44.0 - 298 * 118.9, 3)} kJ; spontaneous',
     f'+{44.0 + 298 * 0.1189:.1f} kJ; nonspontaneous'], 0,
    f'ΔG° = 44.0 kJ − (298 K)(0.1189 kJ/K) = +{g39:.2f} kJ > 0. Water boils spontaneously at 1 atm only above 373 K.',
    {1: 'TΔS (35.4 kJ) is smaller than ΔH, so ΔG° stays positive.', 2: 'Convert ΔS° to kJ/K before subtracting.',
     3: 'ΔG = ΔH − TΔS: subtract TΔS.'})

# Q40 · rate law (FH-25 finds k values; this pairs order with units)
add('FN-40A', 40, 11, 'Rate law and the units of k',
    ['For A + B → C at constant T: [A] = 0.10 M, [B] = 0.10 M gives 2.0 × 10⁻³ M/s; [A] = 0.20 M, [B] = 0.10 M gives 8.0 × 10⁻³ M/s; [A] = 0.10 M, [B] = 0.30 M gives 2.0 × 10⁻³ M/s.',
     'Which gives the rate law and the units of k?'],
    ['rate = k[A]²; M⁻¹·s⁻¹', 'rate = k[A]²[B]; M⁻²·s⁻¹', 'rate = k[A]²; s⁻¹', 'rate = k[A][B]; M⁻¹·s⁻¹'], 0,
    'Doubling [A] quadruples the rate (2nd order); tripling [B] changes nothing (zero order). Overall order 2 means k has units M⁻¹·s⁻¹ (k = 0.20 M⁻¹·s⁻¹).',
    {1: 'B does not change the rate: zero order in B.', 2: 's⁻¹ is the unit for a first-order overall rate law.',
     3: 'Doubling [A] gave four times the rate: second order in A.'})

# Q41 · energy diagrams (no hard sibling)
add('FN-41A', 41, 11, 'Reverse activation energy of an exothermic step',
    'An exothermic reaction has ΔH = −60 kJ/mol and Ea(forward) = 45 kJ/mol. What is Ea(reverse)?',
    ['105 kJ/mol', '15 kJ/mol', '−15 kJ/mol', '45 kJ/mol'], 0,
    'ΔH = Ea(fwd) − Ea(rev), so Ea(rev) = 45 − (−60) = 105 kJ/mol. Products sit lower, so the climb back is longer.',
    {1: 'Ea(rev) = Ea(fwd) − ΔH = 45 + 60.', 2: 'Activation energies are never negative.',
     3: 'The forward and reverse barriers are equal only when ΔH = 0.'})
add('FN-41B', 41, 11, 'Read ΔH and Ea from an energy diagram',
    'On a reaction-energy diagram, the reactants sit at 50 kJ/mol, the transition state at 130 kJ/mol, and the products at 90 kJ/mol. Which is correct?',
    ['ΔH = +40 kJ/mol; Ea(forward) = 80 kJ/mol', 'ΔH = −40 kJ/mol; Ea(forward) = 80 kJ/mol', 'ΔH = +40 kJ/mol; Ea(forward) = 130 kJ/mol',
     'ΔH = +40 kJ/mol; Ea(forward) = 40 kJ/mol'], 0,
    'ΔH = 90 − 50 = +40 (endothermic). Ea(fwd) = 130 − 50 = 80; Ea(rev) = 130 − 90 = 40.',
    {1: 'Products are higher than reactants, so ΔH is positive.', 2: 'Ea is measured from the reactants, not from zero.',
     3: '40 kJ/mol is the reverse barrier (130 − 90).'})

# Q42 · mechanisms (FH-26 covers fast pre-equilibria; this has a slow first step)
add('FN-42A', 42, 11, 'Rate law from a slow first step',
    'Mechanism: (1) NO₂ + NO₂ → NO₃ + NO (slow); (2) NO₃ + CO → NO₂ + CO₂ (fast). Overall: NO₂ + CO → NO + CO₂. Which is correct?',
    ['rate = k[NO₂]², and NO₃ is an intermediate', 'rate = k[NO₂][CO], and NO₃ is an intermediate',
     'rate = k[NO₂]², and NO is an intermediate', 'rate = k[NO₃][CO], and NO₂ is a catalyst'], 0,
    'The slow step sets the rate and is bimolecular in NO₂. NO₃ forms in step 1 and is used up in step 2. CO does not appear in the rate law.',
    {1: 'The overall equation’s coefficients do not give the rate law.', 2: 'NO is a product of the overall reaction.',
     3: 'Step 2 is fast, so it does not control the rate.'})

# Q43 · Arrhenius (FH-27 gives rate ratios; this finds Ea)
inv = 1 / 300 - 1 / 310
ea43 = R * math.log(2) / inv
add('FN-43A', 43, 11, 'Activation energy from a doubled rate',
    'A rate constant doubles when the temperature rises from 300 K to 310 K. What is Ea? R = 8.314 J·mol⁻¹·K⁻¹.',
    opts(ea43 / 1000, [R * math.log(2) / (1 / 27 - 1 / 37) / 1000, R * 2 / inv / 1000, R * math.log10(2) / inv / 1000],
         lambda v: num(v, 3) + ' kJ/mol'), 0,
    f'ln(k₂/k₁) = (Ea/R)(1/T₁ − 1/T₂): Ea = 8.314 × ln 2 ÷ (1/300 − 1/310) = {ea43 / 1000:.1f} kJ/mol.',
    {1: 'Use kelvins: 1/27 − 1/37 treats °C as absolute.', 2: 'Take ln of the ratio (0.693), not the ratio itself.',
     3: 'The Arrhenius form uses the natural log.'})

# Q44 · first order (FH-28 uses whole half-lives; this one is non-integer)
f44 = math.exp(-0.0462 * 40.0)
add('FN-44A', 44, 11, 'Fraction left after a non-integer number of half-lives',
    'A first-order decomposition has k = 0.0462 min⁻¹. What percentage of the reactant remains after 40.0 min?',
    opts(100 * f44, [100 / (40.0 / (math.log(2) / 0.0462)), 100 * 10 ** (-0.0462 * 40.0), 100 * (1 - f44)], lambda v: num(v, 3) + '%'), 0,
    f'[A]/[A]₀ = e^(−kt) = e^(−0.0462 × 40.0) = {f44:.3f} → {100 * f44:.1f}%. (t½ = 15.0 min, so 2.67 half-lives: 0.5^2.67 agrees.)',
    {1: 'Half-lives multiply by ½ each time; they do not divide 100% linearly.', 2: 'Use e, not 10, in the integrated first-order law.',
     3: 'That is the percentage that has reacted.'})

# Q45 · molar solubility (FH-29 covers several salts; this is the Ksp-ranking trap)
s_agcl, s_crom = math.sqrt(1.8e-10), (1.1e-12 / 4) ** (1 / 3)
assert s_crom > s_agcl
add('FN-45A', 45, 12, 'Smaller Ksp, larger solubility',
    'AgCl has Ksp = 1.8 × 10⁻¹⁰ and Ag₂CrO₄ has Ksp = 1.1 × 10⁻¹². Which has the larger molar solubility in pure water?',
    [f'Ag₂CrO₄, s ≈ {sci(s_crom, 2)} M', f'AgCl, s ≈ {sci(s_agcl, 2)} M, because its Ksp is larger',
     f'Ag₂CrO₄, s ≈ {sci(1.1e-12 ** (1 / 3), 2)} M', f'AgCl, s ≈ {sci(1.8e-10, 2)} M'], 0,
    f'AgCl: s = √Ksp = {sci(s_agcl, 2)} M. Ag₂CrO₄: Ksp = (2s)²s = 4s³, so s = (Ksp/4)^⅓ = {sci(s_crom, 2)} M, larger despite the smaller Ksp.',
    {1: 'Ksp values compare directly only for salts with the same ion ratio.', 2: 'Ksp = 4s³ for Ag₂CrO₄; include the 4.',
     3: 's is √Ksp for AgCl, not Ksp itself.'}, diff='hard')

# Q46 · Le Chatelier (no hard sibling)
add('FN-46A', 46, 12, 'Raising the ammonia yield',
    'N₂(g) + 3H₂(g) ⇌ 2NH₃(g), ΔH < 0. Which change increases the equilibrium amount of NH₃?',
    ['Decreasing the container volume', 'Raising the temperature', 'Adding argon at constant volume', 'Adding an iron catalyst'], 0,
    'Smaller volume (higher pressure) favors the side with fewer gas moles: 2 < 4, so toward NH₃.',
    {1: 'For an exothermic reaction, heating shifts toward reactants and lowers K.',
     2: 'An inert gas at constant volume leaves every partial pressure unchanged: no shift.',
     3: 'A catalyst speeds both directions equally; the equilibrium amount is unchanged.'})
add('FN-46B', 46, 12, 'A change with no effect',
    'CaCO₃(s) ⇌ CaO(s) + CO₂(g) is endothermic. Which change does NOT alter the amount of CO₂ at equilibrium?',
    ['Adding more CaCO₃(s)', 'Removing some CO₂(g)', 'Raising the temperature', 'Decreasing the container volume'], 0,
    'Solids do not appear in K = [CO₂], so adding CaCO₃(s) leaves the equilibrium amount of CO₂ unchanged.',
    {1: 'Removing CO₂ lowers Q below K, so more CaCO₃ decomposes.', 2: 'Heating an endothermic reaction raises K = [CO₂].',
     3: 'Higher pressure shifts toward the side with less gas, consuming CO₂.'})

# Q47 · weak acid (FH-30 needs the quadratic; this asks for percent ionization)
x47 = (-1.8e-5 + math.sqrt(1.8e-5 ** 2 + 4 * 1.8e-5 * 0.100)) / 2
add('FN-47A', 47, 12, 'Percent ionization of a weak acid',
    'What is the percent ionization of 0.100 M acetic acid, HC₂H₃O₂ (Ka = 1.8 × 10⁻⁵)?',
    opts(100 * x47 / 0.100, [100 * math.sqrt(1.8e-5) / 0.100, 100 * 1.8e-5, x47 / 0.100],
         lambda v: (num(v, 2) if v >= 0.01 else f'{v:.4f}'.rstrip('0')) + '%'), 0,
    f'x = [H₃O⁺] ≈ √(Ka·C) = √(1.8 × 10⁻⁶) = 1.3 × 10⁻³ M (C/Ka > 400, so the approximation holds). % = x/C × 100 = {100 * x47 / 0.1:.1f}%.',
    {1: 'Multiply Ka by C before the square root.', 2: 'Ka is not the fraction ionized.', 3: 'Multiply x/C by 100 to get a percentage.'})

# Q48 · ΔG° and K (FH-31 finds ΔG° from K; this goes back)
k48 = math.exp(20000 / (R * 298))
add('FN-48A', 48, 12, 'Equilibrium constant from ΔG°',
    'A reaction has ΔG° = −20.0 kJ/mol at 298 K. What is K? R = 8.314 J·mol⁻¹·K⁻¹.',
    opts(k48, [1 / k48, 10 ** (20000 / (R * 298)), math.exp(20.0 / (R * 298))], lambda v: num(v, 3) if 0.1 < v < 100 else sci(v, 3)), 0,
    f'K = e^(−ΔG°/RT) = e^(20,000/(8.314 × 298)) = e^{20000 / (R * 298):.2f} = {sci(k48, 3)}. A negative ΔG° means K > 1.',
    {1: 'Sign slip: ΔG° < 0 must give K > 1.', 2: 'ΔG° = −RT ln K uses the natural log.', 3: 'Use J/mol with R in J/mol·K.'})

# Q49 · acid strength (no hard sibling)
add('FN-49A', 49, 12, 'Strongest conjugate base',
    'Ka values: HF 6.8 × 10⁻⁴, HNO₂ 4.5 × 10⁻⁴, HC₂H₃O₂ 1.8 × 10⁻⁵, HClO 3.0 × 10⁻⁸. Which conjugate base is the strongest base?',
    ['ClO⁻', 'F⁻', 'NO₂⁻', 'C₂H₃O₂⁻'], 0,
    'The weaker the acid, the stronger its conjugate base. HClO has the smallest Ka, so ClO⁻ is the strongest base.',
    {1: 'HF is the strongest acid here, so F⁻ is the weakest base.'})
add('FN-49B', 49, 12, 'Rank acids from Ka',
    'Ka: HCN 4.9 × 10⁻¹⁰, HC₂H₃O₂ 1.8 × 10⁻⁵, HF 6.8 × 10⁻⁴. Which list runs from weakest to strongest acid?',
    ['HCN < HC₂H₃O₂ < HF', 'HF < HC₂H₃O₂ < HCN', 'HC₂H₃O₂ < HCN < HF', 'HCN < HF < HC₂H₃O₂'], 0,
    'A larger Ka means more ionization and a stronger acid: 4.9 × 10⁻¹⁰ < 1.8 × 10⁻⁵ < 6.8 × 10⁻⁴.',
    {1: 'A smaller Ka means a weaker acid, not a stronger one.'})

# Q50 · ICE table (FH-32 uses concentrations; this uses pressures)
x50 = 0.780 / 2
kp50 = 0.780 ** 2 / (0.500 - x50) ** 2
add('FN-50A', 50, 12, 'Kp from an ICE table in pressures',
    'H₂(g) + I₂(g) ⇌ 2HI(g) starts with 0.500 atm H₂ and 0.500 atm I₂ and no HI. At equilibrium, P(HI) = 0.780 atm. What is Kp?',
    opts(kp50, [0.780 / (0.500 - x50) ** 2, 0.780 ** 2 / 0.500 ** 2, 1 / kp50], lambda v: num(v, 3)), 0,
    f'x = 0.780/2 = 0.390 atm, so P(H₂) = P(I₂) = 0.110 atm; Kp = (0.780)² / (0.110)² = {kp50:.1f}.',
    {1: 'Square P(HI): its coefficient is 2.', 2: 'Use equilibrium, not initial, pressures.', 3: 'Products go in the numerator.'})


# ============================================================ FG: gap practice (slide learning objectives
# not tested by the final review, the exams, the notes set or chem-final-hard; weighted to Ch 9-12)

# Chapter 1
add('FG-01', 'FE01', 1, 'Significant figures in a density',
    'A 12.47 g sample occupies 4.6 mL. What is its density, reported with the correct number of significant figures?',
    ['2.7 g/mL', '2.71 g/mL', '2.711 g/mL', '3 g/mL'], 0,
    '12.47 ÷ 4.6 = 2.711…; a quotient keeps the fewest significant figures of its inputs (4.6 has two), so 2.7 g/mL.',
    {1: 'Three significant figures overstates the precision of 4.6 mL.', 3: 'Two significant figures are justified, not one.'})
km = 32.0 * 1.609 / 3.785
add('FG-02', 'FE01', 1, 'Chained unit conversion',
    'A car gets 32.0 mi/gal. What is this in km/L? (1 mi = 1.609 km; 1 gal = 3.785 L)',
    opts(km, [32.0 * 3.785 / 1.609, 32.0 * 1.609 * 3.785, 32.0 / (1.609 * 3.785)], lambda v: num(v, 3) + ' km/L'), 0,
    f'32.0 mi/gal × (1.609 km/1 mi) × (1 gal/3.785 L) = {km:.1f} km/L. Arrange each factor so the old unit cancels.',
    {1: 'Both conversion factors are inverted.', 2: 'gal is in the denominator, so divide by 3.785 L/gal.', 3: 'Miles must be multiplied by 1.609 km/mi.'})
add('FG-03', 'FE02', 1, 'Physical versus chemical change',
    'Which process is a chemical change?',
    ['A silver fork tarnishes in air.', 'Frost forms on a window.', 'Sugar dissolves in tea.', 'Dry ice sublimes.'], 0,
    'Tarnish is a new substance (silver sulfide). The other three change only the physical form; composition is unchanged.',
    {1: 'A change of state is physical.', 2: 'Dissolved sugar is still sugar.', 3: 'Sublimation is a change of state.'})

# Chapter 2
add('FG-04', 'FE03', 2, 'Formula from a Stock name',
    'What is the formula of iron(III) sulfate?', ['Fe₂(SO₄)₃', 'FeSO₄', 'Fe₃(SO₄)₂', 'Fe(SO₄)₃'], 0,
    'Fe³⁺ and SO₄²⁻ balance as 2(+3) + 3(−2) = 0, giving Fe₂(SO₄)₃.',
    {1: 'FeSO₄ is iron(II) sulfate.', 2: 'The Roman numeral is iron’s charge, not a subscript.', 3: 'One Fe³⁺ cannot balance three SO₄²⁻ (−6).'})

# Chapter 3
add('FG-05', 'FE04', 3, 'Total dissolved particles',
    'Which 0.10 M aqueous solution has the highest total concentration of dissolved particles?',
    ['CaCl₂', 'NaCl', 'CH₃OH', 'HC₂H₃O₂'], 0,
    'CaCl₂ is a strong electrolyte giving three ions (0.30 M particles); NaCl gives 0.20 M; methanol is a nonelectrolyte; acetic acid is weak (≈0.10 M).',
    {1: 'NaCl gives only two ions per formula unit.', 3: 'Acetic acid is a weak electrolyte: only a few percent ionizes.'})
pn = 2 * 14.007 / 80.043 * 100
add('FG-06', 9, 3, 'Mass percent of one element',
    'What is the mass percent of nitrogen in ammonium nitrate, NH₄NO₃ (80.043 g/mol; N 14.007 g/mol)?',
    opts(pn, [pn / 2, 3 * 15.999 / 80.043 * 100, 4 * 1.008 / 80.043 * 100], lambda v: num(v, 3) + '%'), 0,
    f'NH₄NO₃ has two N: 2(14.007)/80.043 × 100 = {pn:.1f}%.',
    {1: 'Ammonium nitrate contains two N atoms (one in NH₄⁺, one in NO₃⁻).', 2: 'That is the oxygen percentage.', 3: 'That is the hydrogen percentage.'})

# Chapter 4
ag, cl = 0.0250 * 0.200, 0.0300 * 0.150
assert cl < ag
add('FG-07', 'FE07', 4, 'Mass of precipitate with a limiting ion',
    'Mixing 25.0 mL of 0.200 M AgNO₃ with 30.0 mL of 0.150 M NaCl precipitates AgCl (143.32 g/mol). What mass of AgCl forms?',
    opts(cl * 143.32, [ag * 143.32, (ag + cl) * 143.32, ag / 2 * 143.32], lambda v: num(v, 3) + ' g'), 0,
    f'Ag⁺ = {ag * 1000:.2f} mmol and Cl⁻ = {cl * 1000:.2f} mmol; Ag⁺ + Cl⁻ → AgCl is 1:1, so Cl⁻ limits: {cl:.5f} mol × 143.32 = {cl * 143.32:.3f} g.',
    {1: 'Cl⁻ (4.50 mmol), not Ag⁺, is limiting.', 2: 'Each AgCl needs one Ag⁺ and one Cl⁻; the amounts do not add.',
     3: 'The ratio is 1:1, not 2 Ag⁺ per AgCl.'})

# Chapter 5
mm8 = 32.00 / 0.791 ** 2
add('FG-08', 'FE06', 5, 'Molar mass from an effusion rate',
    'Under identical conditions, an unknown gas effuses 0.791 times as fast as O₂ (32.00 g/mol). What is its molar mass?',
    opts(mm8, [32.00 / 0.791, 32.00 * 0.791 ** 2, 32.00 * 0.791], lambda v: num(v, 3) + ' g/mol'), 0,
    f'rate(X)/rate(O₂) = √(M(O₂)/M(X)), so M(X) = 32.00/0.791² = {mm8:.1f} g/mol. A slower gas is heavier.',
    {1: 'Graham’s law has a square root: square the rate ratio.', 2: 'The slower gas must be heavier than O₂.', 3: 'Slower means heavier, and the ratio is squared.'})
nhe, no2 = 4.00 / 4.003, 16.0 / 32.00
p9 = no2 / (nhe + no2) * 3.00
add('FG-09', 'FE05', 5, 'Partial pressure from masses',
    'A mixture of 4.00 g He (4.003 g/mol) and 16.0 g O₂ (32.00 g/mol) has a total pressure of 3.00 atm. What is the partial pressure of O₂?',
    opts(p9, [16.0 / 20.0 * 3.00, 1.50, nhe / (nhe + no2) * 3.00], lambda v: num(v, 3) + ' atm'), 0,
    f'n(He) = {nhe:.3f} mol, n(O₂) = {no2:.3f} mol; χ(O₂) = {no2 / (nhe + no2):.3f}; P(O₂) = χ × 3.00 = {p9:.2f} atm.',
    {1: 'Partial pressure follows mole fraction, not mass fraction.', 2: 'Pressure splits by moles, not equally between two gases.',
     3: 'That is helium’s partial pressure.'})

# Chapter 9 · first law, units, calorimetry, thermochemical equations
add('FG-10', 'FE11', 9, 'Sign conventions for q and w',
    'A system absorbs 150 J of heat and does 200 J of work on its surroundings. What is ΔE of the system?',
    ['−50 J', '+350 J', '−350 J', '+50 J'], 0,
    'ΔE = q + w with q = +150 J (absorbed) and w = −200 J (work done by the system): ΔE = −50 J.',
    {1: 'Work done by the system is negative.', 2: 'Heat absorbed is positive.', 3: 'The system did more work than the heat it absorbed.'})
add('FG-11', 'FE11', 9, 'Food Calories to kilojoules',
    'A snack provides 250 nutritional Calories. How much energy is this? (1 Cal = 1 kcal; 1 cal = 4.184 J)',
    [f'{sci(250 * 4.184, 3)} kJ', f'{250 * 4.184 / 1000:.2f} kJ', f'{250 / 4.184:.1f} kJ', f'{sci(250 * 4.184 * 1000, 3)} kJ'], 0,
    '250 kcal × 4.184 kJ/kcal = 1046 kJ ≈ 1.05 × 10³ kJ. A nutritional Calorie is a kilocalorie.',
    {1: 'That treats Cal as the small calorie.', 2: 'Multiply by 4.184; do not divide.', 3: 'kcal → kJ already uses 4.184; no extra × 1000.'})
add('FG-12', 'FE11', 9, 'When ΔH and ΔE differ most',
    'At constant pressure, ΔH = ΔE + PΔV. For which reaction is ΔH most different from ΔE?',
    ['C₃H₈(g) + 5O₂(g) → 3CO₂(g) + 4H₂O(l)', 'H₂(g) + Cl₂(g) → 2HCl(g)', 'HCl(aq) + NaOH(aq) → NaCl(aq) + H₂O(l)', 'CaCO₃(s) → CaO(s) + CO₂(g)'], 0,
    'PΔV ≈ Δn(gas)RT. Propane combustion with liquid water has Δn(gas) = 3 − 6 = −3, the largest change listed.',
    {1: 'Two moles of gas become two moles of gas: Δn = 0.', 2: 'No gas: PΔV ≈ 0.', 3: 'Δn(gas) = +1, smaller than |−3|.'})
add('FG-13', 'FE12', 9, 'Same heat, different specific heats',
    'Equal masses of copper (c = 0.385 J/g·°C) and aluminum (c = 0.900 J/g·°C) absorb the same amount of heat. Which statement is correct?',
    ['Cu warms about 2.3 times as much as Al.', 'Al warms about 2.3 times as much as Cu.', 'Both warm equally because the heat is equal.', 'Cu warms about 0.43 times as much as Al.'], 0,
    'ΔT = q/(mc); with equal q and m, ΔT ∝ 1/c, so ΔT(Cu)/ΔT(Al) = 0.900/0.385 = 2.34.',
    {1: 'A larger specific heat means a smaller temperature change.', 2: 'ΔT depends on c as well as q.', 3: 'The ratio is inverted.'})
q14 = 100.0 * 4.18 * (28.7 - 22.0)
add('FG-14', 'FE12', 9, 'Coffee-cup calorimetry per mole',
    '50.0 mL of 1.00 M HCl and 50.0 mL of 1.00 M NaOH, both at 22.0 °C, are mixed in a coffee-cup calorimeter; the temperature rises to 28.7 °C. Assume 1.00 g/mL and c = 4.18 J/g·°C. What is ΔH per mole of water formed?',
    opts(-q14 / 0.0500 / 1000, [q14 / 0.0500 / 1000, -q14 / 0.100 / 1000, -q14 / 1000], lambda v: ('+' if v > 0 else '') + num(v, 3) + ' kJ/mol'), 0,
    f'q(soln) = (100.0 g)(4.18)(6.7) = {q14:.0f} J, so q(rxn) = −{q14:.0f} J. 0.0500 mol H₂O forms: ΔH = −{q14 / 0.05 / 1000:.1f} kJ/mol.',
    {1: 'The solution warmed, so the reaction released heat: ΔH < 0.', 2: 'Only 0.0500 mol of each reactant, so 0.0500 mol of water.',
     3: 'Divide by the moles of water formed.'})
add('FG-15', 'FE12', 9, 'A reaction that chills its cup',
    'A salt dissolves in a coffee-cup calorimeter and the water gets colder. Which statement is correct?',
    ['ΔH > 0: heat flows from the water into the dissolving system.', 'ΔH < 0: heat flows from the system into the water.',
     'ΔH > 0: the system releases heat to the water.', 'ΔH < 0: the temperature drop shows the system lost heat.'], 0,
    'q(rxn) = −q(water). The water lost heat (ΔT < 0), so the process absorbed it: endothermic, ΔH > 0.',
    {1: 'An exothermic process would warm the water.', 3: 'The water’s temperature fell; the system gained the heat.'})
add('FG-16', 'FE13', 9, 'Which equation is a formation reaction?',
    'Whose ΔH° equals the standard enthalpy of formation of CH₃OH(l)?',
    ['C(graphite) + 2H₂(g) + ½O₂(g) → CH₃OH(l)', 'CO(g) + 2H₂(g) → CH₃OH(l)', '2C(graphite) + 4H₂(g) + O₂(g) → 2CH₃OH(l)', 'C(diamond) + 2H₂(g) + ½O₂(g) → CH₃OH(l)'], 0,
    'A formation reaction makes exactly 1 mol of the compound from its elements in their standard states (graphite, H₂, O₂).',
    {1: 'CO is a compound, not an element.', 2: 'That makes 2 mol, so its ΔH is twice ΔH°f.', 3: 'Graphite, not diamond, is carbon’s standard state.'})
q17 = 10.0 / 26.98 / 4 * 3352
add('FG-17', 'FE13', 9, 'Heat to produce a mass of product',
    '2Al₂O₃(s) → 4Al(s) + 3O₂(g), ΔH = +3352 kJ. How much heat is absorbed when 10.0 g of Al (26.98 g/mol) is produced?',
    opts(q17, [q17 * 4, q17 * 2, q17 / 4], lambda v: (sci(v, 3) if v >= 1000 else num(v, 3)) + ' kJ'), 0,
    f'3352 kJ per 4 mol Al: (10.0/26.98 mol) × (3352 kJ/4 mol) = {q17:.0f} kJ.',
    {1: 'ΔH is for 4 mol Al, so divide by 4.', 2: 'The equation produces 4 mol Al, not 2.', 3: 'Divide by 4 once, not twice.'})
add('FG-18', 'FE13', 9, 'Reverse and scale a thermochemical equation',
    'Given 2H₂(g) + O₂(g) → 2H₂O(g), ΔH = −483.6 kJ, what is ΔH for H₂O(g) → H₂(g) + ½O₂(g)?',
    ['+241.8 kJ', '−241.8 kJ', '+483.6 kJ', '−967.2 kJ'], 0,
    'Reversing flips the sign (+483.6 kJ) and halving the amounts halves ΔH: +241.8 kJ.',
    {1: 'Reversing the equation changes the sign.', 2: 'Only 1 mol H₂O decomposes, so halve it.', 3: 'Halve, do not double.'})

# Chapter 10 · second and third laws, ΔG from formation data
ssurr = 120000 / 298
add('FG-19', 'FE14', 10, 'Entropy of the universe',
    'At 298 K a reaction has ΔH° = −120 kJ and ΔS°(sys) = −250 J/K. What is ΔS(universe), and is the reaction spontaneous?',
    [f'+{ssurr - 250:.0f} J/K; spontaneous', f'−{ssurr + 250:.0f} J/K; nonspontaneous', '−250 J/K; nonspontaneous', f'+{ssurr - 250:.0f} J/K; nonspontaneous'], 0,
    f'ΔS(surr) = −ΔH/T = +120,000/298 = +{ssurr:.0f} J/K; ΔS(univ) = {ssurr:.0f} − 250 = +{ssurr - 250:.0f} J/K > 0.',
    {1: 'An exothermic reaction raises the entropy of the surroundings.', 2: 'Convert ΔH to J before dividing by T.',
     3: 'ΔS(univ) > 0 means the process is spontaneous.'})
add('FG-20', 'FE14', 10, 'Spontaneous despite ΔS(sys) < 0',
    'A spontaneous process has ΔS(system) < 0. What must be true?',
    ['It is exothermic, and ΔS(surr) is larger than |ΔS(sys)|.', 'ΔS(surr) is also negative.', 'It must be endothermic.', 'It cannot happen: spontaneous processes always have ΔS(sys) > 0.'], 0,
    'Spontaneity requires ΔS(univ) = ΔS(sys) + ΔS(surr) > 0; a negative ΔS(sys) must be outweighed by ΔS(surr) = −ΔH/T > 0, which needs ΔH < 0.',
    {2: 'An endothermic process lowers ΔS(surr), so both terms would be negative.', 3: 'The second law concerns the universe, not the system alone.'})
add('FG-21', 'FE14', 10, 'Third law of thermodynamics',
    'Which has an absolute entropy of exactly zero?',
    ['A perfect crystal of a pure substance at 0 K', 'Any element in its standard state at 298 K', 'A pure liquid at its freezing point', 'An ideal gas at 0 °C'], 0,
    'The third law sets S = 0 only for a perfect crystal at absolute zero; every other state has S > 0, so S° values are absolute.',
    {1: 'Elements in their standard states have ΔH°f = 0, but S° > 0.', 3: '0 °C is 273 K, not absolute zero.'})
add('FG-22', 38, 10, 'Highest standard molar entropy',
    'Which has the highest standard molar entropy at 298 K?', ['Cl₂(g)', 'F₂(g)', 'Br₂(l)', 'I₂(s)'], 0,
    'Gases have far more entropy than liquids or solids, and among similar gases the heavier, larger molecule is higher: Cl₂(g) 223 > F₂(g) 203 > Br₂(l) 152 > I₂(s) 116 J/mol·K.',
    {1: 'Both are gases, but Cl₂ is larger and heavier.', 2: 'Br₂ is heavier, but a liquid has far less entropy than a gas.'})
s23 = 40700 / 373.15
add('FG-23', 'FE14', 10, 'Entropy of a reversible phase change',
    'What is ΔS for vaporizing 1.00 mol of water at its normal boiling point (ΔHvap = 40.7 kJ/mol)?',
    opts(s23, [40700 / 100, 40.7 / 373.15, -s23], lambda v: ('+' if v > 0 else '') + num(v, 3) + ' J/K'), 0,
    f'At the boiling point the change is reversible: ΔS = q(rev)/T = 40,700 J/373.15 K = +{s23:.0f} J/K.',
    {1: 'T must be in kelvins.', 2: 'Convert kJ to J to get J/K.', 3: 'Liquid → gas increases entropy.'})
g24 = 2 * -394.4 - 2 * -137.2
add('FG-24', 'FE15', 10, 'ΔG° from free energies of formation',
    'Using ΔG°f: CO(g) −137.2 and CO₂(g) −394.4 kJ/mol, what is ΔG° for 2CO(g) + O₂(g) → 2CO₂(g)?',
    opts(g24, [-394.4 + 137.2, 2 * -394.4 + 2 * -137.2, -g24], lambda v: ('+' if v > 0 else '') + num(v, 4) + ' kJ'), 0,
    f'ΔG° = 2(−394.4) − [2(−137.2) + 0] = {g24:.1f} kJ. ΔG°f of O₂(g), an element, is 0.',
    {1: 'Multiply by the coefficients (2).', 2: 'Subtract the reactant term.', 3: 'Products minus reactants, not the reverse.'})
add('FG-25', 'FE15', 10, 'Spontaneous but not observed',
    'For C(diamond) → C(graphite), ΔG° = −2.9 kJ/mol at 25 °C, yet diamonds last for centuries. Why?',
    ['The activation energy is very high; ΔG says whether a change is spontaneous, not how fast it is.', 'A negative ΔG° means the change is nonspontaneous.',
     'Diamond is the more stable form at 25 °C.', 'The system is already at equilibrium, so no net change can occur.'], 0,
    'A negative ΔG° makes graphite thermodynamically favored, but rearranging diamond’s bonds needs a large activation energy, so the rate is negligible.',
    {1: 'ΔG < 0 means spontaneous.', 2: 'Graphite has the lower free energy (ΔG°f = 0 vs +2.9 kJ/mol).'})

# Chapter 11 · rate expressions, integrated laws, collision theory, mechanisms
add('FG-26', 'FE16', 11, 'Relating rates through stoichiometry',
    'For 2H₂(g) + O₂(g) → 2H₂O(g), [O₂] is decreasing at 0.23 M/s. How fast is [H₂O] increasing?',
    ['0.46 M/s', '0.23 M/s', '0.12 M/s', '0.92 M/s'], 0,
    'rate = −Δ[O₂]/Δt = ½Δ[H₂O]/Δt, so Δ[H₂O]/Δt = 2(0.23) = 0.46 M/s.',
    {1: 'Two H₂O form per O₂ consumed.', 2: 'The ratio is inverted.'})
r27 = (0.1000 - 0.0820) / 100.0
add('FG-27', 'FE16', 11, 'Average rate from a table',
    '[C₄H₉Cl] is 0.1000 M at t = 0.0 s and 0.0820 M at t = 100.0 s. What is the average rate of disappearance of C₄H₉Cl?',
    [f'{sci(r27, 3)} M/s', f'−{sci(r27, 3)} M/s', f'{sci(0.0820 / 100.0, 3)} M/s', f'{sci(r27 * 10, 3)} M/s'], 0,
    f'rate = −Δ[A]/Δt = −(0.0820 − 0.1000)/100.0 = {sci(r27, 3)} M/s. The minus sign makes a reactant’s rate positive.',
    {1: 'Rates are reported as positive numbers.', 2: 'Use the change in concentration, not the final value.', 3: 'Divide by 100.0 s, not 10 s.'})
t28 = (0.80 - 0.20) / 0.0050
add('FG-28', 'FE17', 11, 'Zero-order time to reach a concentration',
    'A zero-order reaction has k = 0.0050 M/s and [A]₀ = 0.80 M. How long until [A] = 0.20 M?',
    opts(t28, [math.log(0.80 / 0.20) / 0.0050, 2 * 0.80 / (2 * 0.0050), (1 / 0.20 - 1 / 0.80) / 0.0050], lambda v: num(v, 3) + ' s'), 0,
    f'Zero order: [A] = [A]₀ − kt, so t = (0.80 − 0.20)/0.0050 = {t28:.0f} s.',
    {1: 'That uses the first-order law.', 2: 'Zero-order half-lives shrink as [A] falls; two equal half-lives do not apply.', 3: 'That uses the second-order law.'})
add('FG-29', 'FE17', 11, 'Second-order half-lives',
    'A second-order reaction (rate = k[A]²) has k = 0.50 M⁻¹·s⁻¹ and [A]₀ = 0.20 M. What is its first half-life, and how long is the next one?',
    ['10 s; the next half-life is 20 s.', '1.4 s; every half-life is the same.', '10 s; every half-life is the same.', '0.10 s; the next half-life is 0.05 s.'], 0,
    't½ = 1/(k[A]₀) = 1/(0.50 × 0.20) = 10 s. The next starts at 0.10 M, so t½ = 1/(0.50 × 0.10) = 20 s.',
    {1: 'ln2/k is the first-order half-life.', 2: 'Only first-order half-lives are constant.', 3: 't½ = 1/(k[A]₀), not k[A]₀.'})
add('FG-30', 'FE17', 11, 'Order from half-life behavior',
    'Doubling the initial concentration of a reactant doubles the reaction’s half-life. What is the order in that reactant?',
    ['Zero order', 'First order', 'Second order', 'It cannot be determined from half-lives.'], 0,
    'Zero order: t½ = [A]₀/2k ∝ [A]₀. First-order t½ is independent of [A]₀, and second-order t½ = 1/(k[A]₀) halves.',
    {1: 'A first-order half-life does not depend on [A]₀.', 2: 'A second-order half-life would halve.'})
add('FG-31', 'FE18', 11, 'A catalyst added at equilibrium',
    'A catalyst is added to a reaction mixture already at equilibrium. What happens?',
    ['Forward and reverse rates rise equally; K and ΔH are unchanged.', 'K increases, so more product forms.', 'Only the forward rate rises.', 'ΔH becomes more negative.'], 0,
    'A catalyst lowers the barrier for both directions by the same amount, so equilibrium is reached faster but not moved; ΔH is a state function.',
    {1: 'Only temperature changes K.', 2: 'The reverse reaction shares the same lowered barrier.', 3: 'ΔH depends only on reactants and products.'})
add('FG-32', 'FE18', 11, 'Surface area and collision frequency',
    'Powdered zinc reacts with HCl(aq) much faster than a single zinc pellet of the same mass. Why?',
    ['More surface is exposed, so more effective collisions happen per second.', 'Grinding lowers the reaction’s activation energy.', 'Powdered zinc gives a more negative ΔH.', 'The powder contains more zinc atoms.'], 0,
    'For a heterogeneous reaction, only surface atoms can collide with H⁺; a fine powder exposes far more of them.',
    {1: 'Ea is a property of the reaction pathway, not particle size.', 3: 'The masses, and so the numbers of atoms, are equal.'})
add('FG-33', 'FE18', 11, 'Why heating speeds a reaction',
    'Raising the temperature by about 10 K often doubles a reaction rate. What is the main reason, in collision theory?',
    ['A much larger fraction of collisions has energy ≥ Ea.', 'The activation energy decreases.', 'The collision frequency doubles.', 'The rate constant k decreases.'], 0,
    'In k = Ae^(−Ea/RT) the exponential term, the fraction of collisions energetic enough to react, grows sharply with T. Collision frequency rises only a few percent.',
    {1: 'Ea does not change with temperature.', 2: 'Collision frequency rises only slightly (about √T).', 3: 'k increases with temperature.'})
add('FG-34', 42, 11, 'Catalyst versus intermediate',
    'H₂O₂ decomposes by: (1) 2Br⁻ + H₂O₂ + 2H⁺ → Br₂ + 2H₂O; (2) Br₂ + H₂O₂ → 2Br⁻ + 2H⁺ + O₂. Which roles are correct?',
    ['Br⁻ is a catalyst and Br₂ is an intermediate.', 'Br₂ is a catalyst and Br⁻ is an intermediate.', 'Br⁻ and Br₂ are both intermediates.', 'Br⁻ is a reactant consumed in the overall reaction.'], 0,
    'A catalyst is present at the start and regenerated (Br⁻: used in step 1, re-formed in step 2). An intermediate is formed and then consumed (Br₂). Overall: 2H₂O₂ → 2H₂O + O₂.',
    {1: 'Br₂ is made in step 1 and used in step 2: an intermediate.', 3: 'Br⁻ cancels in the overall equation.'})
add('FG-35', 42, 11, 'Rate law of an elementary step',
    'The elementary step 2NO(g) + Cl₂(g) → 2NOCl(g) occurs in a single collision. Which is correct?',
    ['Termolecular; rate = k[NO]²[Cl₂]', 'Bimolecular; rate = k[NO][Cl₂]', 'Termolecular; rate = k[NO][Cl₂]', 'Its rate law cannot be written without experimental data.'], 0,
    'For an elementary step, order equals molecularity: three particles collide (2 NO + 1 Cl₂), so rate = k[NO]²[Cl₂].',
    {2: 'Each NO in the collision contributes, so [NO] is squared.', 3: 'That rule applies to overall reactions, not elementary steps.'})

# Chapter 12 · K expressions, Kp, Q, ΔG with Q, Ksp/Kb, approximation rule
add('FG-36', 'FE19', 12, 'Equilibrium expression with solids',
    'What is Kc for SnO₂(s) + 2CO(g) ⇌ Sn(s) + 2CO₂(g)?',
    ['[CO₂]² / [CO]²', '[Sn][CO₂]² / ([SnO₂][CO]²)', '[CO₂] / [CO]', '2[CO₂] / 2[CO]'], 0,
    'Pure solids are omitted; coefficients become exponents.',
    {1: 'Pure solids do not appear in K.', 2: 'The coefficients 2 become exponents.', 3: 'Coefficients are exponents, not multipliers.'})
kp37 = 2.8e2 * (R_ATM * 1000) ** -1
add('FG-37', 'FE19', 12, 'Convert Kc to Kp',
    '2SO₂(g) + O₂(g) ⇌ 2SO₃(g) has Kc = 2.8 × 10² at 1000 K. What is Kp? R = 0.0821 L·atm·mol⁻¹·K⁻¹.',
    opts(kp37, [2.8e2 * R_ATM * 1000, 2.8e2 / (R * 1000), 2.8e2 * (R_ATM * 1000) ** -3], lambda v: num(v, 3) if 0.1 < v < 1000 else sci(v, 3)), 0,
    f'Kp = Kc(RT)^Δn with Δn = 2 − 3 = −1: 2.8 × 10² ÷ (0.0821 × 1000) = {kp37:.2f}.',
    {1: 'Δn is −1, so divide by RT.', 2: 'Use R = 0.0821 L·atm·mol⁻¹·K⁻¹ with pressures in atm.', 3: 'Δn counts gas moles: 2 − 3 = −1, not −3.'})
q38 = 0.050 ** 2 / 0.20
assert q38 > 4.6e-3
add('FG-38', 'FE20', 12, 'Which way will it shift?',
    'For N₂O₄(g) ⇌ 2NO₂(g), Kc = 4.6 × 10⁻³ at 25 °C. A mixture has [N₂O₄] = 0.20 M and [NO₂] = 0.050 M. Which is correct?',
    [f'Q = {sci(q38, 3)}; the reaction shifts left, toward N₂O₄.', f'Q = {sci(q38, 3)}; the reaction shifts right, toward NO₂.',
     f'Q = {0.050 / 0.20:.2f}; the reaction shifts left, toward N₂O₄.', f'Q = {0.20 / 0.050 ** 2:.0f}; the reaction shifts right, toward NO₂.'], 0,
    f'Q = [NO₂]²/[N₂O₄] = (0.050)²/0.20 = {sci(q38, 3)} > K, so products convert back to reactants.',
    {1: 'Q > K means too much product: the shift is to the left.', 2: 'Square [NO₂].', 3: 'Products go in the numerator.'})
g39 = 4.73 + R * 298 * math.log(0.10 ** 2 / 0.50) / 1000
add('FG-39', 'FE20', 12, 'Nonstandard ΔG from Q',
    'For N₂O₄(g) ⇌ 2NO₂(g), ΔG° = +4.73 kJ at 298 K. In a mixture with P(N₂O₄) = 0.50 atm and P(NO₂) = 0.10 atm, what is ΔG, and which way does net reaction go?',
    [f'{num(g39, 3)} kJ; forward', f'+{4.73 - R * 298 * math.log(0.02) / 1000:.1f} kJ; reverse', '+4.73 kJ; reverse', f'{num(R * 298 * math.log(0.02) / 1000, 3)} kJ; forward'], 0,
    f'Q = (0.10)²/0.50 = 0.020. ΔG = ΔG° + RT ln Q = 4.73 + (8.314 × 298)(ln 0.020)/1000 = {g39:.2f} kJ < 0, so net reaction goes forward.',
    {1: 'ln 0.020 is negative, so RT ln Q lowers ΔG.', 2: 'ΔG° describes standard conditions (1 atm each), not this mixture.', 3: 'ΔG° must be included.'}, diff='hard')
add('FG-40', 'FE20', 12, 'Adding a reactant at constant temperature',
    'H₂ is added to an equilibrium mixture of N₂(g) + 3H₂(g) ⇌ 2NH₃(g) at constant temperature and volume. After equilibrium is re-established, which is correct?',
    ['K is unchanged and [NH₃] is higher.', 'K increases and [NH₃] is higher.', 'K decreases and [NH₃] is higher.', 'K is unchanged and [NH₃] is unchanged.'], 0,
    'Adding H₂ makes Q < K, so the reaction shifts right; only a temperature change alters K.',
    {1: 'Concentration changes shift the position, not K.', 3: 'The shift toward products raises [NH₃].'})
add('FG-41', 46, 12, 'Sign of ΔH° from K at two temperatures',
    'For H₂(g) + I₂(g) ⇌ 2HI(g), Kp = 794 at 298 K and 54 at 700 K. What does this show?',
    ['ΔH° < 0: K falls as T rises.', 'ΔH° > 0: heating favors HI.', 'ΔH° = 0 because the gas moles do not change.', 'Nothing about ΔH° without ΔS°.'], 0,
    'For an exothermic reaction, heating shifts toward reactants and lowers K, so the falling K shows ΔH° < 0.',
    {1: 'K decreased on heating, so heating disfavors HI.', 2: 'Δn(gas) = 0 removes the pressure effect, not the temperature effect.'})
s42 = 1.3e-4
add('FG-42', 'FE21', 12, 'Ksp from molar solubility',
    'The molar solubility of Ag₂CO₃ in pure water is 1.3 × 10⁻⁴ M. What is its Ksp?',
    opts(4 * s42 ** 3, [s42 ** 2, s42 ** 3, (2 * s42) ** 2], lambda v: sci(v, 2)), 0,
    f'Ag₂CO₃ ⇌ 2Ag⁺ + CO₃²⁻: [Ag⁺] = 2s, [CO₃²⁻] = s, so Ksp = (2s)²(s) = 4s³ = {sci(4 * s42 ** 3, 2)}.',
    {1: 's² fits a 1:1 salt; this one is 2:1.', 2: 'Square the 2s for Ag⁺.', 3: 'Include the carbonate concentration, s.'})
oh = math.sqrt(0.20 * 1.8e-5)
add('FG-43', 'FE21', 12, 'Hydroxide concentration of a weak base',
    'What is [OH⁻] in 0.20 M NH₃ (Kb = 1.8 × 10⁻⁵)?',
    opts(oh, [math.sqrt(1.8e-5), 0.20 * 1.8e-5, 0.20], lambda v: sci(v, 2) + ' M'), 0,
    f'Kb = x²/(0.20 − x) ≈ x²/0.20 (0.20/Kb ≫ 400), so x = √(3.6 × 10⁻⁶) = {sci(oh, 2)} M.',
    {1: 'Multiply Kb by the concentration before the square root.', 2: 'Take the square root.', 3: 'NH₃ is a weak base and ionizes only slightly.'})
assert 0.050 / 4.5e-4 < 400
add('FG-44', 47, 12, 'When x can be neglected',
    'To find [H₃O⁺] in 0.050 M HNO₂ (Ka = 4.5 × 10⁻⁴), can x be neglected in (0.050 − x)?',
    ['No: [HA]₀/Ka ≈ 111 < 400, so solve the quadratic.', 'Yes: Ka is less than 1.', 'Yes: [HA]₀/Ka ≈ 111 > 100.', 'No: a weak acid always needs the quadratic.'], 0,
    f'The course rule: neglect x only if [HA]₀/Ka > 400 (error < 5%). Here 0.050 ÷ (4.5 × 10⁻⁴) = {0.050 / 4.5e-4:.0f}, so keep x.',
    {1: 'A Ka below 1 alone does not make x small.', 2: 'The threshold is 400, not 100.', 3: 'When [HA]₀/Ka > 400 the approximation is fine.'})


# ============================================================ guides for Chapters 9-12 (Ch 1-8 guides are reused)
def guide(ch, title, intro, sections):
    return dict(review=EPIC, section=f'CHEM {ch}', title=title, body=intro,
                sections=[dict(title=t, body=b) for t, b in sections])


GUIDES = [
    guide(9, 'Energy, calorimetry and enthalpy', ['Chapter 9 tests sign conventions, heat-flow bookkeeping and enthalpy arithmetic. Most errors are signs, units (J vs kJ) or a missing mole step.'], [
        ('System, surroundings and the first law', [
            'ΔE = q + w. q > 0 when the system absorbs heat; w > 0 when work is done on the system. Work done by an expanding gas is negative.',
            'Energy is conserved: ΔE(system) = −ΔE(surroundings). ΔE is a state function: two paths with different q and w give the same ΔE.',
            'Units: 1 cal = 4.184 J; a food Calorie is 1 kcal = 4184 J.']),
        ('Heat capacity and calorimetry', [
            'q = mcΔT with ΔT = T(final) − T(initial). Larger c means a smaller temperature change for the same heat (water 4.18 vs Cu 0.385 J/g·°C).',
            'Mixing (insulated): q(hot) + q(cold) = 0 and both end at one final temperature. Solve m₁c₁(T − T₁) + m₂c₂(T − T₂) = 0.',
            'Coffee-cup (constant P) gives ΔH; bomb (constant V) gives ΔE. q(rxn) = −(m·c·ΔT of the water + C(cal)·ΔT). Divide by moles of the limiting reactant for kJ/mol.']),
        ('Enthalpy, phase changes and heating curves', [
            'ΔH = ΔE + PΔV; ΔH ≈ ΔE when the moles of gas barely change. Exothermic: ΔH < 0 (surroundings warm). Endothermic: ΔH > 0 (surroundings cool).',
            'Heating curve: sloped segments use q = mcΔT, and a steeper slope means a smaller heat capacity. Flat plateaus use q = n·ΔH(phase) at constant T.',
            'Melting, vaporization and sublimation are endothermic; freezing, condensation and deposition are exothermic. ΔHvap ≫ ΔHfus, so the boiling plateau is longest.']),
        ('Thermochemical equations and Hess’s law', [
            'ΔH is extensive: doubling the equation doubles ΔH. Reversing it flips the sign. Use ΔH like a mole ratio: kJ per mole of reaction as written.',
            'Hess’s law: arrange the given equations (reverse, scale) so they add to the target; everything not in the target must cancel.']),
        ('Formation and bond enthalpies', [
            'ΔH°rxn = Σ m·ΔH°f(products) − Σ n·ΔH°f(reactants). ΔH°f = 0 for an element in its standard state (O₂(g), C(graphite), Br₂(l)).',
            'A formation reaction makes exactly 1 mol of compound from its elements in their standard states.',
            'Bond enthalpies (gas phase, averages): ΔH ≈ Σ bonds broken − Σ bonds formed. Breaking costs energy and forming releases it.']),
    ]),
    guide(10, 'Entropy, the second law and Gibbs free energy', ['Spontaneous means it proceeds without a continuous energy input. It says nothing about speed.'], [
        ('Predicting the sign of ΔS', [
            'S = k ln W: more accessible microstates means more entropy. S(solid) < S(liquid) ≪ S(gas).',
            'ΔS > 0: melting, vaporizing, dissolving a solid, heating, expanding, more moles of gas. ΔS < 0: dissolving a gas in a liquid, fewer moles of gas.',
            'Within one phase, S° rises with molar mass and molecular complexity (CH₄ < C₂H₆ < C₃H₈). Compare phase first.']),
        ('Second and third laws', [
            'ΔS(univ) = ΔS(sys) + ΔS(surr) > 0 for a spontaneous process, and = 0 at equilibrium. ΔS(surr) = −ΔH(sys)/T (convert kJ to J).',
            'A process can lower ΔS(sys) if it is exothermic enough to raise ΔS(surr) by more.',
            'Third law: a perfect crystal at 0 K has S = 0, so S° values are absolute (unlike H). For a reversible change, ΔS = q(rev)/T, e.g. ΔHvap/T(bp).']),
        ('Calculating ΔS° and ΔG°', [
            'ΔS°rxn = Σ m·S°(products) − Σ n·S°(reactants). Balance first and use the S° for the stated phase.',
            'ΔG = ΔH − TΔS (put ΔS in kJ/K). ΔG < 0 spontaneous; ΔG > 0 nonspontaneous; ΔG = 0 at equilibrium.',
            'ΔG°rxn = Σ m·ΔG°f(products) − Σ n·ΔG°f(reactants); ΔG°f(element) = 0.',
            {'table': {'headers': ['ΔH', 'ΔS', 'Spontaneous'], 'rows': [['−', '+', 'At all T'], ['+', '−', 'At no T'], ['+', '+', 'Above T = ΔH/ΔS'], ['−', '−', 'Below T = ΔH/ΔS']]}}]),
    ]),
    guide(11, 'Chemical kinetics', ['Kinetics is about speed and mechanism. It is independent of thermodynamics: a very negative ΔG can still be slow.'], [
        ('Rates and rate laws', [
            'For aA + bB → cC: rate = −(1/a)Δ[A]/Δt = (1/c)Δ[C]/Δt. Rates are positive. The initial rate is the tangent slope at t = 0.',
            'rate = k[A]^m[B]^n. The orders come from experiment, not coefficients. Compare runs where only one concentration changes: (rate ratio) = (conc. ratio)^order.',
            'Units of k: M^(1 − overall order)·s⁻¹ (zero M·s⁻¹, first s⁻¹, second M⁻¹·s⁻¹).']),
        ('Integrated rate laws and half-lives', [
            {'table': {'headers': ['Order', 'Straight-line plot', 'Half-life'], 'rows': [['0', '[A] vs t (slope −k)', '[A]₀/2k'], ['1', 'ln[A] vs t (slope −k)', 'ln 2/k (constant)'], ['2', '1/[A] vs t (slope +k)', '1/(k[A]₀)']]}},
            'First order: after n half-lives the fraction left is (½)ⁿ; in general [A]/[A]₀ = e^(−kt).']),
        ('Collision theory and the Arrhenius equation', [
            'Effective collisions need enough energy (≥ Ea) and the right orientation. More concentration or surface area means more collisions.',
            'k = Ae^(−Ea/RT); ln(k₂/k₁) = (Ea/R)(1/T₁ − 1/T₂), with T in kelvins. Heating sharply raises the fraction of collisions above Ea.',
            'On an energy diagram: Ea(fwd) = TS − reactants, Ea(rev) = TS − products, ΔH = Ea(fwd) − Ea(rev).']),
        ('Mechanisms and catalysts', [
            'For an elementary step, order equals molecularity (A + B → … gives k[A][B]). The slow step sets the overall rate law.',
            'With a fast pre-equilibrium before the slow step, replace the intermediate using K of the fast step.',
            'An intermediate is formed and then consumed; a catalyst is present at the start and regenerated. A catalyst lowers Ea for both directions; ΔH and K are unchanged.']),
    ]),
    guide(12, 'Chemical equilibrium, acids, bases and solubility', ['At equilibrium the forward and reverse rates are equal, so concentrations stop changing. The reactions do not stop.'], [
        ('K, Kp and manipulating K', [
            'K = [products]^coeff/[reactants]^coeff, omitting pure solids and liquids. K depends only on temperature. K ≫ 1 favors products.',
            'Reverse the reaction: 1/K. Multiply it by n: Kⁿ. Add reactions: multiply the K values. Kp = Kc(RT)^Δn, with Δn = moles of gaseous product − reactant.']),
        ('Q, ICE tables and the 5% rule', [
            'Q uses current concentrations. Q < K → net forward; Q > K → net reverse; Q = K → at equilibrium.',
            'ICE table: write changes from the stoichiometry (−x, −3x, +2x). If [A]₀/K > 400, x can be neglected (error under 5%); otherwise solve the quadratic.']),
        ('Le Chatelier’s principle', [
            'Adding a reactant or removing a product shifts right. A smaller volume (higher pressure) shifts toward fewer gas moles. An inert gas at constant volume causes no shift.',
            'Temperature is the only change that alters K: for an endothermic reaction K rises with T; for an exothermic reaction K falls. A catalyst never shifts equilibrium.']),
        ('Free energy and K', [
            'ΔG = ΔG° + RT ln Q; at equilibrium ΔG = 0, so ΔG° = −RT ln K and K = e^(−ΔG°/RT). ΔG° < 0 ⇔ K > 1.']),
        ('Acids, bases and Ksp', [
            'Ka = [H₃O⁺][A⁻]/[HA]. A larger Ka means a stronger acid and a weaker conjugate base. Kb = [BH⁺][OH⁻]/[B].',
            'Weak acid: x = [H₃O⁺] ≈ √(Ka·C); percent ionization = x/C × 100.',
            'Ksp: AB → s²; AB₂ or A₂B → 4s³. Compare solubilities through s, not Ksp, when the ion ratios differ.']),
    ]),
]
D['guides'].extend(GUIDES)
for g in D['guides']:
    if g.get('review') in ('chem-1-5', 'chem-6-8'):
        g.setdefault('extraReviews', []).append(EPIC)

# ============================================================ assemble the review
assert len({q['id'] for q in Q}) == len(Q) and not {q['id'] for q in Q} & set(BY_ID)
for q in reused:
    q.setdefault('extraReviews', []).append(EPIC)
for q in Q:
    FAMILY_OF[q['id']] = q['family']
ALL = reused + Q
SET_RANK = {'chem-final-source': 0, 'chem-mock-source': 1, 'chem-final-notes': 3, 'final-new': 5, 'final-gap': 6}
NSETS = 7


def set_of(q):
    if q['review'] in ('chem-1-5', 'chem-6-8'):
        return 2
    if q['review'] == 'chem-final-hard':
        return 4
    return SET_RANK[q['practiceSet']]


def chapter(q):
    return int(SECTION_OVERRIDES.get(q['id'], q['section']).split()[1])


def fam_rank(fid):
    return int(fid[2:]) + (0 if fid.startswith('FF') else 100)


ORDER = sorted(ALL, key=lambda q: (chapter(q), fam_rank(FAMILY_OF[q['id']]), set_of(q), q['id']))
fam_ids = sorted(set(FAMILY_OF[q['id']] for q in ALL), key=fam_rank)
FAMILIES = [dict(id=f, title=fam_label(f), questionIds=[q['id'] for q in ORDER if FAMILY_OF[q['id']] == f]) for f in fam_ids]
assert {f'FF{n:02}' for n in range(1, 51)} <= set(fam_ids)
assert all(len(f['questionIds']) >= 2 for f in FAMILIES if f['id'].startswith('FF')), [f['id'] for f in FAMILIES if len(f['questionIds']) < 2]
review = dict(id=EPIC, title='Final Review EPIC', course='CHEM 107',
              description='Every CHEM 107 final-exam resource in one tab: the professor’s 50-question final review '
                          'and 45-question mock final, Exam 1 and Exam 2, the notes and hard practice sets, new variants of each final-review '
                          'question, and Chapter 9–12 gap practice. Filter by chapter, set or concept.',
              sortTopics=True, sectionOverrides=SECTION_OVERRIDES, families=FAMILIES, questionOrder=[q['id'] for q in ORDER])
at = next(i for i, r in enumerate(D['reviews']) if r['id'] == 'chem-final-hard') + 1
D['reviews'].insert(at, review)
D['questions'].extend(Q)
assert all(t in D['topics'] for t in (f'CHEM {n}' for n in range(1, 13)))
DATA.write_text(json.dumps(D, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

# ============================================================ counts, index.html labels, coverage doc
SETS = [('final-professor', 'Professor final review', lambda q: q.get('practiceSet') == 'chem-final-source'),
        ('final-mock', 'Mock exam', lambda q: q['review'] == 'chem-mock-final'),
        ('final-past-exams', 'Past exams 1–2', lambda q: q['review'] in ('chem-1-5', 'chem-6-8')),
        ('chem-final-notes', 'Notes gap practice', lambda q: q.get('practiceSet') == 'chem-final-notes'),
        ('final-hard', 'Hard practice', lambda q: q['review'] == 'chem-final-hard'),
        ('final-new', 'New EPIC variants', lambda q: q.get('practiceSet') == 'final-new'),
        ('final-gap', 'EPIC gap practice', lambda q: q.get('practiceSet') == 'final-gap')]
count = {k: sum(map(f, ALL)) for k, _, f in SETS}
html_path = ROOT / 'index.html'
with open(html_path, encoding='utf-8', newline='') as fh:   # keep the file's mixed CRLF/LF endings
    html = fh.read()
for k, label, _ in SETS:
    if k == 'chem-final-notes':
        continue
    html, n = re.subn(rf'(<option value="{k}" data-chem-epic hidden>{label} · )[^<]*(</option>)', rf'\g<1>{count[k]}\g<2>', html)
    assert n == 1, k
with open(html_path, 'w', encoding='utf-8', newline='') as fh:
    fh.write(html)

by_ch = collections.Counter((chapter(q), set_of(q)) for q in ALL)
rows = ['| Chapter | Professor | Mock exam | Past exams | Notes | Hard | New variants | Gap | Total |', '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |']
for ch in range(1, 13):
    cells = [by_ch[(ch, s)] for s in range(NSETS)]
    rows.append(f'| {ch} · {D["topics"][f"CHEM {ch}"].split(" · ", 1)[1]} | ' + ' | '.join(map(str, cells)) + f' | {sum(cells)} |')
tot = [sum(by_ch[(ch, s)] for ch in range(1, 13)) for s in range(NSETS)]
rows.append('| **Total** | ' + ' | '.join(f'**{t}**' for t in tot) + f' | **{sum(tot)}** |')


def ids(f, pred):
    return ', '.join(i for i in f['questionIds'] if pred(BY_ID.get(i) or next(q for q in Q if q['id'] == i))) or '—'


fam_rows = ['| Q | Concept (family) | Professor | Mock exam | Exam 1 / Exam 2 | Hard practice and notes | New EPIC variants |', '| --- | --- | --- | --- | --- | --- | --- |']
for f in FAMILIES:
    if not f['id'].startswith('FF'):
        continue
    fam_rows.append(f'| {int(f["id"][2:])} | {FF[int(f["id"][2:])]} (`{f["id"]}`) | {ids(f, lambda q: q.get("practiceSet") == "chem-final-source")} | '
                    f'{ids(f, lambda q: q["review"] == "chem-mock-final")} | '
                    f'{ids(f, lambda q: q["review"] in ("chem-1-5", "chem-6-8"))} | '
                    f'{ids(f, lambda q: q["review"] == "chem-final-hard" or q.get("practiceSet") == "chem-final-notes")} | '
                    f'{ids(f, lambda q: q["review"] == EPIC)} |')
extra_rows = ['| Family | Concept | Questions |', '| --- | --- | --- |']
for f in FAMILIES:
    if f['id'].startswith('FE'):
        extra_rows.append(f'| `{f["id"]}` | {f["title"]} | {", ".join(f["questionIds"])} |')

doc = f"""# CHEM 107 · Final Review EPIC coverage

Generated by `scripts/build-chem-final.py`. Do not edit by hand. Open it at `?review=chem-final-epic`.

EPIC aggregates every final-exam resource in one tab. Reused questions keep their ids, so bookmarks and progress
are shared with their home tabs; they join EPIC through `extraReviews`. New questions are owned by EPIC.

| Set (filter value) | Source | Questions |
| --- | --- | ---: |
| `final-professor` | Professor’s 50-question final review (CHEM-F-01…50) | {count['final-professor']} |
| `final-mock` | Professor’s 45-question mock final (CHEM-MF-01…45; own tab: MOCK EXAM) | {count['final-mock']} |
| `final-past-exams` | Fall 2026 Exam 1 Form C and Exam 2 Form A (CHEM-E1-*, CHEM-E2-*) | {count['final-past-exams']} |
| `chem-final-notes` | Lecture-notes gap practice (CHEM-F-N01…16) | {count['chem-final-notes']} |
| `final-hard` | Hard practice (CHEM-FH-*) | {count['final-hard']} |
| `final-new` | New variants of final-review questions (FN-*) | {count['final-new']} |
| `final-gap` | New gap practice from the slide objectives (FG-*) | {count['final-gap']} |
| | **Total** | **{len(ALL)}** |

New variants: two per final-review question that had no hard-practice sibling, and one different-twist variant
where `chem-final-hard` already varies the question. Every numerical answer is recomputed in the build script
and asserted against its marked choice; distractors come from named mistakes, shown after a wrong attempt.

## By chapter

{chr(10).join(rows)}

Chapters follow the slides. The professor’s topic sections are filed under chapters through `sectionOverrides`.
Q29 (Clausius–Clapeyron) sits in Chapter 8 with vapor pressure, and Q40 (rate law) in Chapter 11.

## Final Review question → concept family → questions

{chr(10).join(fam_rows)}

## Extra concept families

Concepts the exams, notes or slides test that the final review does not.

{chr(10).join(extra_rows)}

## Answer-key checks

- Mock final: all 45 keyed answers match an independent solution (see `docs/chemistry-mock-coverage.md`).
- Professor final review: all 50 keyed answers (1.A 2.D 3.B … 50.B) match an independent solution.
  Q47's key (1.65 × 10⁻² M) uses the x ≪ C approximation, which the 400 rule allows (0.400/6.8 × 10⁻⁴ = 588).
  The exact quadratic gives 1.62 × 10⁻² M.
- Exam 1 Form C and Exam 2 Form A: all 40 stored keys match the highlighted answers and an independent solution.
  Exam 2 Q18 computes to 7.63 kJ/mol (key 7.64), and Q13 to 254.95 nm (key 254.9). Both differ only in rounding.
  Forms B, C and D reorder the same questions.
- Hard practice and notes: all 137 keys re-solved independently; no disagreements.
"""
(ROOT / 'docs' / 'chemistry-final-coverage.md').write_text(doc, encoding='utf-8')

letters = collections.Counter(chr(65 + q['correctChoices'][0]) for q in Q)
print(json.dumps({'reused': len(reused), 'new': count['final-new'], 'gap': count['final-gap'], 'total': len(ALL),
                  'sets': count, 'chapters': {ch: sum(by_ch[(ch, s)] for s in range(NSETS)) for ch in range(1, 13)},
                  'newByChapter': {ch: by_ch[(ch, 5)] + by_ch[(ch, 6)] for ch in range(1, 13)},
                  'families': len(FAMILIES), 'answerLetters': dict(sorted(letters.items()))}, ensure_ascii=False))
