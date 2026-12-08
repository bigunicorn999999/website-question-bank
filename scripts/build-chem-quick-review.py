"""Build CHEM 107 · Before the Test (review id `chem-quick-review`): one short card per
chapter (1-12) with the must-know ideas, the formulas that are NOT on the formula
sheet, and common traps. Guides only. Safe to re-run.

Run: python3 scripts/build-chem-quick-review.py
"""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data.json'
RID = 'chem-quick-review'
D = json.loads(DATA.read_text(encoding='utf-8'))
D['guides'] = [g for g in D['guides'] if g.get('review') != RID]
D['reviews'] = [r for r in D['reviews'] if r['id'] != RID]

NOT_ON_SHEET = 'Formulas NOT on the sheet'
CARDS = {
    1: ('Measurement and matter', 'Units, significant figures and how matter is classified.', [
        ('Must know', [
            'Prefixes: k = 10³, c = 10⁻², m = 10⁻³, µ = 10⁻⁶, n = 10⁻⁹.',
            'Sig figs: × and ÷ keep the fewest sig figs; + and − keep the fewest decimal places. Exact numbers (counts, defined conversions) never limit.',
            'Accuracy = close to the true value; precision = close to each other.',
            'Element (one kind of atom) · compound (fixed ratio, bonded, e.g. NH₃) · homogeneous mixture (uniform, e.g. salt water) · heterogeneous mixture (not uniform).',
            'Physical change keeps the substance (melting, dissolving); chemical change makes a new one (burning, rusting).']),
        (NOT_ON_SHEET, [
            'd = m/V · 1 mL = 1 cm³ · 1 in = 2.54 cm',
            '% error = |measured − true| ÷ true × 100',
            '°F = 1.8(°C) + 32']),
        ('Traps', [
            'Leading zeros are never significant; trailing zeros count only with a decimal point (1500 has 2, 1500. has 4).',
            'A pure compound is not a mixture.'])]),
    2: ('Atoms, isotopes and naming', 'Counting particles, average atomic mass and names/formulas.', [
        ('Must know', [
            'ᴬX: Z = protons, A = protons + neutrons. Isotopes: same Z, different A.',
            'Ionic names: metal + nonmetal-ide; transition metals take a Roman numeral (iron(III) = Fe³⁺). Covalent: prefixes mono-, di-, tri-, tetra-, penta-, hexa-.',
            'Polyatomic ions on the sheet: acetate, ammonium, carbonate, chlorate, cyanide, hydroxide, nitrate, phosphate, sulfate. “-ite” has one fewer O than “-ate” (nitrite NO₂⁻, sulfite SO₃²⁻).',
            'Acids: -ate → -ic acid (HNO₃ nitric), -ite → -ous acid, binary → hydro-…-ic (HCl hydrochloric).']),
        (NOT_ON_SHEET, [
            'neutrons = A − Z · electrons = Z − charge (Au⁺: 79 − 1 = 78)',
            'average atomic mass = Σ (fraction × isotope mass), fractions add to 1']),
        ('Traps', [
            'A cation has fewer electrons than protons; an anion has more.',
            'Use fractions, not percents, in the average-mass sum.'])]),
    3: ('Moles, solutions and reactions', 'Moles, molarity, net ionic equations and redox.', [
        ('Must know', [
            'Empirical formula: % → grams (assume 100 g) → moles → divide by the smallest → whole numbers. Molecular formula = (MM ÷ empirical MM) × empirical.',
            'Ion concentration = salt molarity × ions per formula unit (1.0 M Na₂CO₃ → 2.0 M Na⁺).',
            'Strong electrolytes: soluble ionic compounds and strong acids (HCl, HBr, HI, HNO₃, H₂SO₄, HClO₄). Weak: weak acids/bases (HF, CH₃COOH, NH₃).',
            'Net ionic: split soluble strong electrolytes into ions, cancel spectators; keep solids, liquids, gases and weak electrolytes whole. Solubility rules are on the sheet.',
            'Oxidation numbers: element 0, O −2, H +1, sum = charge. Oxidation is loss of electrons (LEO says GER).']),
        (NOT_ON_SHEET, [
            'n = m ÷ MM · particles = n × Nₐ',
            'M = mol ÷ L · dilution: M₁V₁ = M₂V₂',
            'mass % = (mass of element in 1 mol ÷ MM) × 100']),
        ('Traps', [
            'Convert mL to L before dividing.',
            'Count atoms in the formula: MnO₂ has 2 O per formula unit.'])]),
    4: ('Reaction stoichiometry', 'Grams → moles → moles → grams, limiting reactants and titrations.', [
        ('Must know', [
            'Balance first. Path: g A → mol A → (coefficients) → mol B → g B.',
            'Limiting reactant: work out the product from each reactant; the smaller answer wins. Never compare grams.',
            'Combustion: CₓHᵧ + O₂ → CO₂ + H₂O. Balance C, then H, then O.',
            'Titration: at the equivalence point, mol H⁺ = mol OH⁻.']),
        (NOT_ON_SHEET, [
            '% yield = actual ÷ theoretical × 100',
            'Titration (1 : 1): M_acid V_acid = M_base V_base; for H₂SO₄ or Ba(OH)₂ multiply by 2',
            'excess left = starting amount − amount used by the limiting reactant']),
        ('Traps', [
            'Percent yield above 100% means the ratio is upside down.',
            'Use the mole ratio from the balanced equation, not 1 : 1 by habit.'])]),
    5: ('Gases', 'Ideal gas law, partial pressures and molecular speed.', [
        ('Must know', [
            'T must be in K. Use R = 0.0821 L·atm/(mol·K) with atm and L; R = 8.314 J/(mol·K) for energy and vᵣₘₛ.',
            'Same P, V and T → same moles, whatever the gas (Avogadro). Same T → same average KE for every gas.',
            'Lighter gas → faster and effuses faster. Real gases deviate at high P and low T.',
            'On the sheet: PV = nRT, combined gas law, d = P·MM/RT, Dalton, Graham, KE, vᵣₘₛ.']),
        (NOT_ON_SHEET, [
            'Boyle P₁V₁ = P₂V₂ · Charles V₁/T₁ = V₂/T₂ · Avogadro V₁/n₁ = V₂/n₂',
            'STP = 0 °C, 1 atm: 1 mol = 22.4 L',
            'MM = mRT ÷ PV · P_total = P₁ + P₂ + … · gas over water: P_gas = P_total − P_water']),
        ('Traps', [
            'torr ÷ 760 = atm. vᵣₘₛ needs MM in kg/mol (4.00 g/mol = 0.00400 kg/mol).',
            'Cooling a balloon shrinks it; raising pressure shrinks it.'])]),
    6: ('Atomic structure and periodic trends', 'Light, quantum numbers, configurations and trends.', [
        ('Must know', [
            'Quantum numbers: n ≥ 1; l = 0 … n − 1 (s, p, d, f = 0, 1, 2, 3); mₗ = −l … +l; mₛ = ±½.',
            'Fill order 1s 2s 2p 3s 3p 4s 3d 4p 5s 4d. Hund: fill orbitals singly first. Pauli: 2 electrons per orbital, opposite spins. Exceptions: Cr [Ar]4s¹3d⁵, Cu [Ar]4s¹3d¹⁰.',
            'Cations lose ns before (n−1)d: Fe³⁺ = [Ar]3d⁵.',
            'Radius grows down a group and shrinks left → right. Ionization energy and electronegativity do the opposite. Cations are smaller and anions larger than their atoms.',
            'IE exceptions: group 2 > 13 (Mg > Al) and group 15 > 16 (N > O). A huge IE jump means the valence shell is empty.']),
        (NOT_ON_SHEET, [
            'E = hc ÷ λ (combine E = hν with c = λν) · per mole: × Nₐ',
            'Hydrogen levels: Eₙ = −2.18 × 10⁻¹⁸ J ÷ n²',
            'orbitals in a subshell = 2l + 1 · electrons in shell n = 2n²']),
        ('Traps', [
            'λ comes out in m; 1 nm = 10⁻⁹ m.',
            'For l = 2, mₗ = −3 is impossible; l = n is impossible.'])]),
    7: ('Bonding, shape and polarity', 'Lewis structures, VSEPR, hybridization and polarity.', [
        ('Must know', [
            'Valence electrons: add one per − charge, remove one per + charge. Least electronegative atom is central (never H).',
            'VSEPR (domains = bonded atoms + lone pairs on the center): 2 linear 180° · 3 trigonal planar 120° (1 LP bent) · 4 tetrahedral 109.5° (1 LP trigonal pyramidal ~107°, 2 LP bent ~104.5°) · 5 trigonal bipyramidal 90/120° (seesaw, T-shaped, linear) · 6 octahedral 90° (square pyramidal, square planar).',
            'Hybridization: 2 domains sp, 3 sp², 4 sp³, 5 sp³d, 6 sp³d².',
            'Single = 1σ; double = 1σ + 1π; triple = 1σ + 2π. More bonds → shorter and stronger; bigger atoms → longer.',
            'Polar molecule = polar bonds that do not cancel. CO₂, BF₃, CH₄, CF₄, XeF₄ and SF₆ are nonpolar.']),
        (NOT_ON_SHEET, [
            'Formal charge = valence e⁻ − lone-pair e⁻ − ½ bonding e⁻',
            'Best structure: formal charges near 0, any negative charge on the more electronegative atom',
            'overall charge = electrons drawn − valence electrons of the neutral atoms (with a minus sign: 26 drawn vs 25 → −1)']),
        ('Traps', [
            'Lone pairs shrink angles below the ideal value.',
            'SCl₄ (seesaw) is polar; CF₄ is not.'])]),
    8: ('Intermolecular forces and phases', 'IMFs, boiling points, vapor pressure and phase diagrams.', [
        ('Must know', [
            'Weakest → strongest: London dispersion (all molecules; more electrons → stronger) < dipole–dipole < hydrogen bonding < ion–dipole.',
            'Hydrogen bond: H bonded directly to N, O or F, plus a lone pair on N, O or F. CH₃OCH₃ and H₂C=O cannot H-bond with themselves.',
            'Stronger IMFs → higher boiling point, ΔH_vap, viscosity and surface tension; lower vapor pressure. Normal boiling point: vapor pressure = 1 atm.',
            'Phase diagram: triple point (all three phases), critical point, normal mp/bp at 1 atm. Below the triple-point pressure there is no liquid. The solid–liquid line leans right (water: left).',
            'Melting/freezing, vaporization/condensation, sublimation (s → g)/deposition (g → s). Clausius–Clapeyron is on the sheet.']),
        (NOT_ON_SHEET, [
            'Heating curve plateaus: q = m·ΔH_fus or q = m·ΔH_vap (or n·ΔH in kJ/mol)',
            'Sloped parts: q = mcΔT with the c of that phase; add all the pieces']),
        ('Traps', [
            'Boiling is most of the energy when heating water to steam.',
            'Compress a gas: it condenses before it freezes if T is above the triple point.'])]),
    9: ('Thermochemistry', 'Heat, work, calorimetry, Hess’s law and enthalpy.', [
        ('Must know', [
            'q > 0: system absorbs heat (endothermic). w > 0: work done on the system. Expansion does negative work.',
            'Calorimetry: q_rxn = −(q_water + q_cal). The metal’s heat lost = the water’s and calorimeter’s heat gained.',
            'Hess’s law: reverse → flip the sign; multiply the equation → multiply ΔH.',
            'ΔH°f of an element in its standard state is 0. ΔH°rxn from ΔH°f and bond enthalpies are on the sheet.',
            'Higher specific heat → smaller ΔT for the same heat (Cu warms water more than the same mass of Au).']),
        (NOT_ON_SHEET, [
            'ΔE = q + w · w = −PΔV (L·atm × 101.3 = J)',
            'q = ΔE − w (to find heat from ΔE and w)',
            'ΔH for a sample = (mol reacted ÷ coefficient) × ΔH°rxn',
            'phase change: q = m·ΔH_fus or m·ΔH_vap · C_cal = q_cal ÷ ΔT']),
        ('Traps', [
            'J vs kJ. ΔT = final − initial.',
            'A heat capacity is never negative.'])]),
    10: ('Entropy and Gibbs free energy', 'Predicting ΔS, the second law and spontaneity.', [
        ('Must know', [
            'ΔS > 0: solid → liquid → gas, more gas moles, mixing/dissolving, heating, expanding. ΔS < 0: freezing, condensing, fewer gas moles, compressing a gas.',
            'Second law: spontaneous ⇔ ΔS_univ > 0. Third law: S = 0 for a perfect crystal at 0 K.',
            'ΔG = ΔH − TΔS signs: (−, +) always spontaneous · (+, −) never · (−, −) spontaneous at low T · (+, +) spontaneous at high T.',
            'ΔG° < 0 ⇔ K > 1. At a phase change or equilibrium, ΔG = 0. Spontaneous does not mean fast.']),
        (NOT_ON_SHEET, [
            'ΔS_univ = ΔS_sys + ΔS_surr',
            'crossover temperature T = ΔH ÷ ΔS (convert ΔH to J!)',
            'K = e^(−ΔG°/RT) · at the boiling point ΔS_vap = ΔH_vap ÷ T_b',
            'ΔG°f of an element = 0; ΔG°f(X) from ΔG°rxn: solve the products − reactants sum for X']),
        ('Traps', [
            'R = 8.314 J, so ΔG in kJ must be ×1000.',
            'T in K, not °C.'])]),
    11: ('Chemical kinetics', 'Rate laws, integrated laws, half-life, Arrhenius and mechanisms.', [
        ('Must know', [
            'Rate law: rate = k[A]ᵐ[B]ⁿ. The orders m and n come from experiment, not from coefficients, unless the step is elementary. Overall order = m + n.',
            'From initial rates (hold the other reactant fixed): rate ratio = (concentration ratio)ᵐ. Doubling [A] gives ×1 → 0th order, ×2 → 1st, ×4 → 2nd, ×8 → 3rd.',
            'Straight-line plots: 0th order [A] vs t (slope −k); 1st ln[A] vs t (slope −k); 2nd 1/[A] vs t (slope +k). A rate with no [A] (rate = 5.0 × 10⁻³ M/s) is zero order.',
            'Mechanisms: an elementary step’s rate law follows its coefficients. The slow step sets the rate law. An intermediate is made and then used; a catalyst is used and then regenerated. The steps add up to the overall reaction.',
            'A catalyst lowers Ea both ways; it does not change ΔH or K.']),
        (NOT_ON_SHEET, [
            'rate = k[A]ᵐ[B]ⁿ, e.g. rate = k[X][Y] (first order in each, second order overall)',
            'order from data: m = log(rate₂/rate₁) ÷ log([A]₂/[A]₁)',
            'k units: 0th M/s · 1st s⁻¹ · 2nd M⁻¹s⁻¹',
            'half-life: 0th t½ = [A]₀ ÷ 2k · 2nd t½ = 1 ÷ (k[A]₀) · 1st order: fraction left = (½)ⁿ after n half-lives',
            'k = A·e^(−Ea/RT) · Ea(reverse) = Ea(forward) − ΔH',
            'rate of B = rate of A × (b ÷ a) (e.g. 4 NH₃ → 6 H₂O: × 6/4)']),
        ('Traps', [
            'Do not copy the balanced equation’s coefficients into the rate law.',
            'Ea is positive and in J/mol from the Arrhenius form; divide by 1000 for kJ.'])]),
    12: ('Chemical equilibrium', 'K expressions, Q, ICE tables, Le Chatelier, Ksp and weak acids.', [
        ('Must know', [
            'K = [products]^coefficients ÷ [reactants]^coefficients. Leave out pure solids and liquids. Kc uses M; Kp uses atm.',
            'Q < K → shifts right; Q > K → shifts left; Q = K → at equilibrium.',
            'Le Chatelier: add reactant/remove product → right. Smaller volume (higher P) → side with fewer gas moles; larger volume → more gas moles. Inert gas at constant V → no shift. Heat is a product of an exothermic reaction. Only temperature changes K.',
            'ICE table: changes follow the coefficients (2 NH₃ ⇌ N₂ + 3 H₂: −2x, +x, +3x). If K is small, x ≪ C; check that x < 5% of C.',
            'Larger Ka → stronger acid. Kw = 1.0 × 10⁻¹⁴ = Ka × Kb.']),
        (NOT_ON_SHEET, [
            'reverse → 1/K · multiply the equation by n → Kⁿ · add equations → multiply the Ks',
            'Kp = Kc(RT)^Δn, Δn = gas moles of products − reactants',
            'Ksp: AB → s² · AB₂ or A₂B → 4s³ · A₂B₃ → 108s⁵; precipitate if Q > Ksp',
            'weak acid: [H₃O⁺] = x ≈ √(Ka·C) · % ionization = x ÷ C × 100',
            'pH = −log[H₃O⁺] · pH + pOH = 14']),
        ('Traps', [
            'Adding a solid changes nothing.',
            'Compare solubility using s, not Ksp, when the ion ratios differ.'])]),
}

guides = []
for ch, (title, intro, sections) in CARDS.items():
    assert f'CHEM {ch}' in D['topics']
    guides.append(dict(review=RID, section=f'CHEM {ch}', title=title, body=[intro],
                       sections=[dict(title=t, body=b) for t, b in sections]))
review = dict(id=RID, title='Before the Test · Quick Review', course='CHEM 107', guidesOnly=True, sortTopics=True,
              description='One short card per chapter: what to know, the formulas that are not on the formula sheet, '
                          'and the common traps.')
D['reviews'].insert(next(i for i, r in enumerate(D['reviews']) if r['id'] == 'chem-1-5'), review)
D['guides'].extend(guides)
DATA.write_text(json.dumps(D, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(len(guides), 'quick-review cards')
