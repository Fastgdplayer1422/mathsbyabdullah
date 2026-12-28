import { PracticeQuestion, PracticeTopic } from './practiceSyllabus';

export const LEVEL_QUESTION_COUNT = 5;
export const LEVEL_PASS_MARK = 4;

/**
 * Each syllabus topic ships with three core questions. These additional questions
 * pad every topic to a full five-question level so the 4-out-of-5 pass rule is fair.
 */
const EXTRA_QUESTIONS: Record<string, PracticeQuestion[]> = {
  'n1-types-sets': [
    {
      id: 'n1-q4',
      prompt: 'Which of these numbers is a cube number?',
      options: ['8', '9', '12', '16'],
      answerIndex: 0,
      explanation: 'Cube numbers come from multiplying a whole number by itself three times: 1, 8, 27, 64, 125… Since 2 × 2 × 2 = 8, the cube number here is 8. (9 and 16 are square numbers.)',
    },
    {
      id: 'n1-q5',
      prompt: 'A = {1, 2, 3, 4, 5} and B = {4, 5, 6, 7}. What is A ∩ B?',
      options: ['{1, 2, 3}', '{4, 5}', '{6, 7}', '{1, 2, 3, 4, 5, 6, 7}'],
      answerIndex: 1,
      explanation: 'A ∩ B means the intersection: elements that are in both sets. Only 4 and 5 appear in both A and B, so A ∩ B = {4, 5}.',
    },
  ],
  'n2-fractions-percentages-ratio': [
    {
      id: 'n2-q4',
      prompt: 'A jacket costs $80. In a sale its price is reduced by 15%. What is the sale price?',
      options: ['$12', '$65', '$68', '$75'],
      answerIndex: 2,
      explanation: '15% of $80 = 0.15 × 80 = $12, so the sale price is 80 − 12 = $68. Equivalently, 80 × 0.85 = $68.',
    },
    {
      id: 'n2-q5',
      prompt: 'Increase 250 by 12%.',
      options: ['262', '270', '280', '300'],
      answerIndex: 2,
      explanation: '12% of 250 = 30, so 250 + 30 = 280. Using a multiplier: 250 × 1.12 = 280.',
    },
  ],
  'n3-powers-standard-form-bounds': [
    {
      id: 'n3-q4',
      prompt: 'Work out 3.2 × 10⁴ + 4.5 × 10³. Give your answer in standard form.',
      options: ['3.65 × 10⁴', '7.7 × 10⁴', '3.65 × 10⁷', '3.65 × 10³'],
      answerIndex: 0,
      explanation: 'Write both with the same power: 3.2 × 10⁴ = 32 000 and 4.5 × 10³ = 4500. Their sum is 36 500 = 3.65 × 10⁴.',
    },
    {
      id: 'n3-q5',
      prompt: 'Simplify (2x³)².',
      options: ['2x⁶', '4x⁶', '4x⁵', '2x⁹'],
      answerIndex: 1,
      explanation: 'Square both parts of the term: 2² = 4 and (x³)² = x⁶ (multiply the indices). So (2x³)² = 4x⁶.',
    },
  ],
  'a1-expanding-factorising': [
    {
      id: 'a1-q4',
      prompt: 'Expand and simplify (2x − 1)(x + 4).',
      options: ['2x² + 7x − 4', '2x² − 7x − 4', '2x² + 9x − 4', '2x² + 7x + 4'],
      answerIndex: 0,
      explanation: 'Multiply each pair: 2x² + 8x − x − 4 = 2x² + 7x − 4.',
    },
    {
      id: 'a1-q5',
      prompt: 'Factorise x² − 16.',
      options: ['(x − 4)²', '(x − 4)(x + 4)', '(x − 8)(x + 2)', '(x + 4)²'],
      answerIndex: 1,
      explanation: 'This is a difference of two squares: x² − 16 = x² − 4² = (x − 4)(x + 4). Expanding it back gives x² − 16.',
    },
  ],
  'a2-linear-equations-inequalities': [
    {
      id: 'a2-q4',
      prompt: 'Solve x/3 + 2 = 5.',
      options: ['x = 1', 'x = 7', 'x = 9', 'x = 21'],
      answerIndex: 2,
      explanation: 'Subtract 2 from both sides: x/3 = 3. Multiply both sides by 3: x = 9.',
    },
    {
      id: 'a2-q5',
      prompt: 'Solve the inequality −2x ≥ 6.',
      options: ['x ≥ −3', 'x ≤ −3', 'x ≥ 3', 'x ≤ 3'],
      answerIndex: 1,
      explanation: 'Divide both sides by −2. Dividing by a negative number reverses the inequality sign: x ≤ −3.',
    },
  ],
  'a3-simultaneous-equations': [
    {
      id: 'a3-q4',
      prompt: 'Solve 2x + 3y = 12 and x − y = 1.',
      options: ['x = 3, y = 2', 'x = 2, y = 3', 'x = 3, y = 1', 'x = 4, y = 3'],
      answerIndex: 0,
      explanation: 'From x − y = 1, x = y + 1. Substitute: 2(y + 1) + 3y = 12, so 5y + 2 = 12 and y = 2. Then x = 2 + 1 = 3.',
    },
    {
      id: 'a3-q5',
      prompt: 'Solve 5x + 2y = 26 and 3x − 2y = 6.',
      options: ['x = 4, y = 3', 'x = 3, y = 4', 'x = 4, y = 2', 'x = 2, y = 8'],
      answerIndex: 0,
      explanation: 'The y terms are opposites, so add the equations: 8x = 32 and x = 4. Substitute into 5x + 2y = 26: 20 + 2y = 26, so y = 3.',
    },
  ],
  'a4-quadratics': [
    {
      id: 'a4-q4',
      prompt: 'Use the quadratic formula to solve x² − 4x − 1 = 0. Give the answer in surd form.',
      options: ['x = 2 ± √5', 'x = −2 ± √5', 'x = 4 ± √5', 'x = 2 ± √3'],
      answerIndex: 0,
      explanation: 'Here a = 1, b = −4 and c = −1, so x = (4 ± √(16 + 4)) / 2 = (4 ± √20) / 2 = (4 ± 2√5) / 2 = 2 ± √5.',
    },
    {
      id: 'a4-q5',
      prompt: 'How many times does the graph of y = x² − 4x + 7 cross the x-axis?',
      options: ['0', '1', '2', '3'],
      answerIndex: 0,
      explanation: 'A crossing needs a repeated root. The discriminant b² − 4ac = (−4)² − 4(1)(7) = 16 − 28 = −12 is negative, so there are no real roots and the graph never crosses the x-axis.',
    },
  ],
  'a5-sequences': [
    {
      id: 'a5-q4',
      prompt: 'Find the nth term of the sequence 20, 17, 14, 11, ...',
      options: ['23 − 3n', '3n + 17', '20 − 3n', '3n − 23'],
      answerIndex: 0,
      explanation: 'The terms go down by 3 each time, so the rule contains −3n. For n = 1, −3(1) = −3, which needs +23 to reach 20. So the nth term is 23 − 3n.',
    },
    {
      id: 'a5-q5',
      prompt: 'A sequence begins 2, 5, 10, 17, 26, ... What is the nth term?',
      options: ['n² + 1', 'n² + 2', '2n² + 1', 'n² + n'],
      answerIndex: 0,
      explanation: 'Compare with the square numbers 1, 4, 9, 16, 25: each term is 1 more than n². The nth term is n² + 1.',
    },
  ],
  'a6-functions': [
    {
      id: 'a6-q4',
      prompt: 'f(x) = 2x + 3 and g(x) = x². Find gf(2).',
      options: ['14', '25', '49', '196'],
      answerIndex: 2,
      explanation: 'Start with the inner function: f(2) = 2(2) + 3 = 7. Then g(7) = 7² = 49, so gf(2) = 49.',
    },
    {
      id: 'a6-q5',
      prompt: 'Given f(x) = x/2 + 5, find the inverse function f⁻¹(x).',
      options: ['f⁻¹(x) = 2x − 10', 'f⁻¹(x) = 2x + 5', 'f⁻¹(x) = x/2 − 5', 'f⁻¹(x) = 2(x + 5)'],
      answerIndex: 0,
      explanation: 'Let y = x/2 + 5. Swap x and y: x = y/2 + 5. Rearrange: x − 5 = y/2, so y = 2(x − 5) = 2x − 10.',
    },
  ],
  'a7-proportion': [
    {
      id: 'a7-q4',
      prompt: 'y is inversely proportional to the square of x. When x = 2, y = 12. Find y when x = 4.',
      options: ['1.5', '3', '4', '6'],
      answerIndex: 1,
      explanation: 'y = k/x², so k = y × x² = 12 × 4 = 48. When x = 4, y = 48 ÷ 16 = 3.',
    },
    {
      id: 'a7-q5',
      prompt: '6 workers build a wall in 10 days. How long would 15 workers take, all working at the same rate?',
      options: ['2.5 days', '4 days', '6 days', '25 days'],
      answerIndex: 1,
      explanation: 'Workers and time are inversely proportional: the job needs 6 × 10 = 60 worker-days. With 15 workers that takes 60 ÷ 15 = 4 days.',
    },
  ],
  'c1-coordinates-gradient': [
    {
      id: 'c1-q4',
      prompt: 'The midpoint of AB is (3, −2) and A is (7, 4). Find the coordinates of B.',
      options: ['(−1, −8)', '(−1, 0)', '(5, 1)', '(11, 10)'],
      answerIndex: 0,
      explanation: 'The midpoint is the average of the endpoints. If B = (x, y) then (7 + x)/2 = 3 gives x = −1, and (4 + y)/2 = −2 gives y = −8. So B = (−1, −8).',
    },
    {
      id: 'c1-q5',
      prompt: 'The gradient of the line joining (2, k) and (5, 10) is 2. Find k.',
      options: ['4', '6', '8', '16'],
      answerIndex: 0,
      explanation: 'Gradient = (10 − k)/(5 − 2) = 2, so 10 − k = 6 and k = 4.',
    },
  ],
  'c2-straight-line-equation': [
    {
      id: 'c2-q4',
      prompt: 'Find the y-intercept of the line 3x + 2y = 8.',
      options: ['4', '8', '3/2', '−3/2'],
      answerIndex: 0,
      explanation: 'Rearrange into y = mx + c: 2y = −3x + 8, so y = −1.5x + 4. The y-intercept c is 4.',
    },
    {
      id: 'c2-q5',
      prompt: 'Which line is parallel to y = 1/2 x − 3?',
      options: ['y = 2x + 1', 'y = −1/2 x + 5', 'y = 1/2 x + 4', 'y = −2x − 3'],
      answerIndex: 2,
      explanation: 'Parallel lines have the same gradient. The given line has gradient 1/2, and only y = 1/2 x + 4 has that gradient (its different intercept keeps it parallel, not identical).',
    },
  ],
  'g1-angles-polygons': [
    {
      id: 'g1-q4',
      prompt: 'Work out the size of each exterior angle of a regular 12-sided polygon.',
      options: ['20°', '30°', '36°', '150°'],
      answerIndex: 1,
      explanation: 'The exterior angles of any polygon add up to 360°. For a regular 12-gon each one is 360° ÷ 12 = 30°.',
    },
    {
      id: 'g1-q5',
      prompt: 'A regular polygon has each exterior angle equal to 24°. How many sides does it have?',
      options: ['12', '14', '15', '24'],
      answerIndex: 2,
      explanation: 'Number of sides = 360° ÷ exterior angle = 360° ÷ 24° = 15, so it is a regular 15-gon.',
    },
  ],
  'g2-circle-theorems': [
    {
      id: 'g2-q4',
      prompt: 'AB is a diameter of a circle and C is a point on the circumference. Angle ABC = 35°. Find angle BAC.',
      options: ['35°', '45°', '55°', '90°'],
      answerIndex: 2,
      explanation: 'The angle in a semicircle is 90°, so angle ACB = 90°. The angles in triangle ABC add to 180°, so angle BAC = 180° − 90° − 35° = 55°.',
    },
    {
      id: 'g2-q5',
      prompt: 'TA and TB are tangents from an external point T to a circle with centre O. Angle AOB = 130°. Find angle ATB.',
      options: ['40°', '50°', '65°', '130°'],
      answerIndex: 1,
      explanation: 'A tangent is perpendicular to the radius, so angles OAT and OBT are both 90°. In quadrilateral OATB: angle ATB = 360° − 90° − 90° − 130° = 50°.',
    },
  ],
  'g3-similarity-congruence': [
    {
      id: 'g3-q4',
      prompt: 'Two similar cylinders have heights 6 cm and 9 cm. What is the ratio of their volumes, in its simplest form?',
      options: ['2 : 3', '4 : 9', '8 : 27', '6 : 9'],
      answerIndex: 2,
      explanation: 'The length ratio is 6 : 9 = 2 : 3. Volume scales with the cube of the length ratio: 2³ : 3³ = 8 : 27.',
    },
    {
      id: 'g3-q5',
      prompt: 'Triangles ABC and DEF are congruent, with AB = 7 cm, BC = 9 cm and AC = 11 cm. Which side of triangle DEF corresponds to AC?',
      options: ['DE', 'EF', 'DF', 'It cannot be determined'],
      answerIndex: 2,
      explanation: 'The letters match in order: A ↔ D, B ↔ E and C ↔ F. So AC corresponds to DF (and DF = 11 cm).',
    },
  ],
  'm1-area-perimeter': [
    {
      id: 'm1-q4',
      prompt: 'A square has an area of 81 cm². What is its perimeter?',
      options: ['18 cm', '36 cm', '81 cm', '324 cm'],
      answerIndex: 1,
      explanation: 'The side length is √81 = 9 cm, so the perimeter is 4 × 9 = 36 cm.',
    },
    {
      id: 'm1-q5',
      prompt: 'Find the area of a parallelogram with base 9 cm and perpendicular height 5 cm.',
      options: ['22.5 cm²', '28 cm²', '45 cm²', '70 cm²'],
      answerIndex: 2,
      explanation: 'Area of a parallelogram = base × perpendicular height = 9 × 5 = 45 cm². (Using the slanted side instead of the perpendicular height is the common trap.)',
    },
  ],
  'm2-circles-sectors': [
    {
      id: 'm2-q4',
      prompt: 'A sector of a circle has radius 9 cm and angle 80°. Find the length of its arc in terms of π.',
      options: ['2π cm', '4π cm', '8π cm', '36π cm'],
      answerIndex: 1,
      explanation: 'Arc length = (θ/360) × 2πr = (80/360) × 2π × 9 = (2/9) × 18π = 4π cm.',
    },
    {
      id: 'm2-q5',
      prompt: 'Find the area of a semicircle of diameter 12 cm, in terms of π.',
      options: ['12π cm²', '18π cm²', '36π cm²', '72π cm²'],
      answerIndex: 1,
      explanation: 'The radius is half the diameter: 6 cm. A semicircle is half a circle: ½ × π × 6² = 18π cm².',
    },
  ],
  'm3-surface-area-volume': [
    {
      id: 'm3-q4',
      prompt: 'What is the total surface area of a cube with edge length 5 cm?',
      options: ['25 cm²', '125 cm²', '150 cm²', '300 cm²'],
      answerIndex: 2,
      explanation: 'A cube has 6 square faces, each 5 × 5 = 25 cm². Total surface area = 6 × 25 = 150 cm².',
    },
    {
      id: 'm3-q5',
      prompt: 'Find the volume of a hemisphere with radius 6 cm, in terms of π.',
      options: ['72π cm³', '144π cm³', '216π cm³', '288π cm³'],
      answerIndex: 1,
      explanation: 'Volume of a sphere = 4/3 πr³ = 4/3 π (216) = 288π cm³. A hemisphere is half of that: 144π cm³.',
    },
  ],
  't1-pythagoras': [
    {
      id: 't1-q4',
      prompt: 'A rectangular field is 24 m long and 7 m wide. How long is its diagonal?',
      options: ['17 m', '25 m', '31 m', '168 m'],
      answerIndex: 1,
      explanation: 'The diagonal is the hypotenuse of a right-angled triangle with legs 24 m and 7 m: √(24² + 7²) = √(576 + 49) = √625 = 25 m.',
    },
    {
      id: 't1-q5',
      prompt: 'A right-angled isosceles triangle has two equal sides of length 5 cm. How long is its hypotenuse, to 2 decimal places?',
      options: ['7.00 cm', '7.07 cm', '8.66 cm', '10.00 cm'],
      answerIndex: 1,
      explanation: 'The equal sides are the legs: √(5² + 5²) = √50 ≈ 7.07 cm.',
    },
  ],
  't2-trig-ratios': [
    {
      id: 't2-q4',
      prompt: 'In a right-angled triangle the side adjacent to angle A is 8 cm and the hypotenuse is 12 cm. Find angle A to 1 decimal place.',
      options: ['33.6°', '41.8°', '48.2°', '56.3°'],
      answerIndex: 2,
      explanation: 'cos A = adjacent / hypotenuse = 8/12 = 0.6667. Then A = cos⁻¹(0.6667) = 48.2° to 1 decimal place.',
    },
    {
      id: 't2-q5',
      prompt: 'A ramp rises 1.5 m over a horizontal distance of 5 m. What is the angle of the ramp to 1 decimal place?',
      options: ['16.7°', '17.5°', '72.5°', '73.3°'],
      answerIndex: 0,
      explanation: 'tan θ = opposite / adjacent = 1.5/5 = 0.3, so θ = tan⁻¹(0.3) = 16.7° to 1 decimal place.',
    },
  ],
  't3-sine-cosine-rules': [
    {
      id: 't3-q4',
      prompt: 'In triangle ABC, a = 7 cm, b = 9 cm and angle C = 120°. Find side c to 1 decimal place.',
      options: ['10.6 cm', '13.9 cm', '15.5 cm', '19.0 cm'],
      answerIndex: 1,
      explanation: 'Use the cosine rule: c² = a² + b² − 2ab cos C = 49 + 81 − 2(7)(9)(cos 120°) = 130 + 63 = 193. So c = √193 ≈ 13.9 cm.',
    },
    {
      id: 't3-q5',
      prompt: 'In triangle ABC, angle A = 42°, angle C = 65° and b = 10 cm. Find side a to 3 significant figures.',
      options: ['6.16 cm', '7.00 cm', '8.09 cm', '9.10 cm'],
      answerIndex: 1,
      explanation: 'First find angle B = 180° − 42° − 65° = 73°. Then the sine rule gives a = b sin A / sin B = 10 sin 42° / sin 73° ≈ 6.99 ≈ 7.00 cm.',
    },
  ],
  't4-bearings': [
    {
      id: 't4-q4',
      prompt: 'A map has a scale of 1 : 25 000. A path measures 8 cm on the map. What is its real length in kilometres?',
      options: ['0.2 km', '2 km', '20 km', '200 km'],
      answerIndex: 1,
      explanation: 'Real length = 8 cm × 25 000 = 200 000 cm. There are 100 000 cm in a kilometre, so 200 000 cm = 2 km.',
    },
    {
      id: 't4-q5',
      prompt: 'The bearing of a lighthouse from a ship is 310°. What is the bearing of the ship from the lighthouse?',
      options: ['050°', '130°', '180°', '310°'],
      answerIndex: 1,
      explanation: 'The reverse bearing differs by 180°. Since 310° > 180°, subtract: 310° − 180° = 130°.',
    },
  ],
  'v1-transformations': [
    {
      id: 'v1-q4',
      prompt: 'A point at (4, −1) is reflected in the y-axis. What are the coordinates of its image?',
      options: ['(−4, −1)', '(4, 1)', '(−4, 1)', '(−1, 4)'],
      answerIndex: 0,
      explanation: 'Reflecting in the y-axis changes the sign of the x-coordinate and keeps y the same: (4, −1) → (−4, −1).',
    },
    {
      id: 'v1-q5',
      prompt: 'A triangle is enlarged with scale factor 3. The area of the image is 54 cm². What was the area of the original triangle?',
      options: ['6 cm²', '18 cm²', '27 cm²', '162 cm²'],
      answerIndex: 0,
      explanation: 'Area is multiplied by the square of the scale factor: 3² = 9. So the original area is 54 ÷ 9 = 6 cm².',
    },
  ],
  'v2-vectors': [
    {
      id: 'v2-q4',
      prompt: 'Given p = 4i − j and q = i + 2j, find 3p − q.',
      options: ['11i − 5j', '13i − 5j', '13i + j', '11i + 5j'],
      answerIndex: 0,
      explanation: '3p = 12i − 3j. Subtracting q: (12i − 3j) − (i + 2j) = 11i − 5j.',
    },
    {
      id: 'v2-q5',
      prompt: 'A vector 12i + kj has magnitude 13, where k > 0. Find k.',
      options: ['1', '5', '7', '12'],
      answerIndex: 1,
      explanation: 'Magnitude: √(12² + k²) = 13, so 144 + k² = 169 and k² = 25. Since k > 0, k = 5.',
    },
  ],
  'p1-basic-probability': [
    {
      id: 'p1-q4',
      prompt: 'A fair spinner has 10 equal sectors numbered 1 to 10. What is the probability of landing on a multiple of 3?',
      options: ['1/10', '3/10', '2/5', '1/3'],
      answerIndex: 1,
      explanation: 'The multiples of 3 from 1 to 10 are 3, 6 and 9 — that is 3 favourable outcomes out of 10 equally likely ones: 3/10.',
    },
    {
      id: 'p1-q5',
      prompt: 'The probability that it rains on a given day is 0.35. What is the probability that it does not rain?',
      options: ['0.35', '0.55', '0.65', '0.75'],
      answerIndex: 2,
      explanation: 'An event and its complement add to 1, so P(no rain) = 1 − 0.35 = 0.65.',
    },
  ],
  'p2-tree-diagrams-expected-frequency': [
    {
      id: 'p2-q4',
      prompt: 'A bag contains 3 red and 5 blue counters. Two counters are taken at random without replacement. What is the probability that they are different colours?',
      options: ['15/56', '15/32', '15/28', '5/14'],
      answerIndex: 2,
      explanation: 'P(red then blue) = 3/8 × 5/7 = 15/56 and P(blue then red) = 5/8 × 3/7 = 15/56. Adding both routes: 30/56 = 15/28.',
    },
    {
      id: 'p2-q5',
      prompt: 'A biased die has probability 0.3 of showing a six. It is rolled 200 times. What is the expected number of sixes?',
      options: ['30', '50', '60', '70'],
      answerIndex: 2,
      explanation: 'Expected frequency = probability × number of trials = 0.3 × 200 = 60.',
    },
  ],
  's1-averages-spread': [
    {
      id: 's1-q4',
      prompt: 'Find the range of 14, 9, 21, 17, 11.',
      options: ['7', '10', '12', '21'],
      answerIndex: 2,
      explanation: 'Range = largest − smallest = 21 − 9 = 12.',
    },
    {
      id: 's1-q5',
      prompt: 'A frequency table shows values 0, 1 and 2 with frequencies 5, 8 and 7. What is the mode?',
      options: ['0', '1', '2', '8'],
      answerIndex: 1,
      explanation: 'The mode is the value with the highest frequency. The value 1 occurs 8 times, more than 0 (5 times) and 2 (7 times), so the mode is 1.',
    },
  ],
  's2-charts-cumulative-frequency': [
    {
      id: 's2-q4',
      prompt: 'A pie chart has a sector of angle 144°. What fraction of the data does this sector represent?',
      options: ['1/3', '2/5', '1/2', '144/100'],
      answerIndex: 1,
      explanation: 'A full turn is 360°, so the fraction is 144/360 = 2/5 (40% of the data).',
    },
    {
      id: 's2-q5',
      prompt: 'A cumulative frequency curve represents 60 students. At what cumulative frequency do you read the median?',
      options: ['15', '20', '30', '60'],
      answerIndex: 2,
      explanation: 'The median is the middle value: half of 60 students is 30. Read across from a cumulative frequency of 30 to the curve.',
    },
  ],
  's3-scatter-data': [
    {
      id: 's3-q4',
      prompt: 'A scatter diagram shows points scattered with no clear pattern. What type of correlation is this?',
      options: ['Positive', 'Negative', 'Zero', 'Perfect positive'],
      answerIndex: 2,
      explanation: 'When there is no trend between the two variables, the scatter diagram shows zero correlation.',
    },
    {
      id: 's3-q5',
      prompt: 'Which of these is categorical (qualitative) data?',
      options: ['Eye colour', 'Height in cm', 'Number of siblings', 'Time to run 100 m'],
      answerIndex: 0,
      explanation: 'Categorical data describes qualities or categories rather than being measured or counted numerically. Eye colour is a category; the other three are numerical measurements or counts.',
    },
  ],
};

export function getLevelQuestions(topic: PracticeTopic): PracticeQuestion[] {
  const extra = EXTRA_QUESTIONS[topic.id] ?? [];
  return [...topic.questions, ...extra].slice(0, LEVEL_QUESTION_COUNT);
}

export function passMarkFor(totalQuestions: number): number {
  return totalQuestions >= LEVEL_QUESTION_COUNT
    ? LEVEL_PASS_MARK
    : Math.ceil(totalQuestions * 0.8);
}

export function starsForScore(correct: number, total: number): number {
  if (total <= 0) return 0;
  if (correct === total) return 3;
  if (correct / total >= 0.8) return 2;
  if (correct / total >= 0.6) return 1;
  return 0;
}
