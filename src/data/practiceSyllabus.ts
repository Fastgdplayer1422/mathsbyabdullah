export type StrandId =
  | 'number'
  | 'algebra'
  | 'coordinate'
  | 'geometry'
  | 'mensuration'
  | 'trigonometry'
  | 'transformations'
  | 'probability'
  | 'statistics';

export interface SyllabusStrand {
  id: StrandId;
  code: string;
  name: string;
  blurb: string;
}

export interface PracticeQuestion {
  id: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface PracticeTopic {
  id: string;
  code: string;
  strandId: StrandId;
  title: string;
  summary: string;
  questions: PracticeQuestion[];
}

export const STRANDS: SyllabusStrand[] = [
  { id: 'number', code: 'N', name: 'Number', blurb: 'Number facts, sets, percentages, indices and bounds.' },
  { id: 'algebra', code: 'A', name: 'Algebra & graphs', blurb: 'Expressions, equations, sequences, functions and proportion.' },
  { id: 'coordinate', code: 'C', name: 'Coordinate geometry', blurb: 'Coordinates, gradients and straight-line equations.' },
  { id: 'geometry', code: 'G', name: 'Geometry', blurb: 'Angle properties, circle theorems, similarity and congruence.' },
  { id: 'mensuration', code: 'M', name: 'Mensuration', blurb: 'Area, perimeter, surface area, arc length and volume.' },
  { id: 'trigonometry', code: 'T', name: 'Trigonometry', blurb: 'Pythagoras, trig ratios, sine and cosine rules, bearings.' },
  { id: 'transformations', code: 'V', name: 'Transformations & vectors', blurb: 'Translations, reflections, rotations, enlargements and vectors.' },
  { id: 'probability', code: 'P', name: 'Probability', blurb: 'Single events, combined events, tree diagrams and expectation.' },
  { id: 'statistics', code: 'S', name: 'Statistics', blurb: 'Averages, spread, charts, cumulative frequency, scatter diagrams.' },
];

export const PRACTICE_TOPICS: PracticeTopic[] = [
  {
    id: 'n1-types-sets',
    code: 'N1',
    strandId: 'number',
    title: 'Types of numbers & sets',
    summary: 'Prime, square and cube numbers, rational vs irrational, and Venn diagrams for sets.',
    questions: [
      {
        id: 'n1-q1',
        prompt: 'Which of these numbers is irrational?',
        options: ['√16', '0.75', 'π', '22/7'],
        answerIndex: 2,
        explanation: 'π has a decimal that never ends and never repeats. √16 = 4, and 0.75 and 22/7 can both be written as fractions, so they are rational.',
      },
      {
        id: 'n1-q2',
        prompt: 'How many prime numbers are there between 20 and 30?',
        options: ['1', '2', '3', '4'],
        answerIndex: 1,
        explanation: 'The primes between 20 and 30 are 23 and 29 — two in total. 21, 25 and 27 are composite, and 22, 24, 26 and 28 are even.',
      },
      {
        id: 'n1-q3',
        prompt: 'In a class of 30 students, 18 play football, 15 play basketball and 6 play both. How many play neither?',
        options: ['2', '3', '5', '6'],
        answerIndex: 1,
        explanation: 'Students playing at least one sport: 18 + 15 − 6 = 27. So the number who play neither is 30 − 27 = 3.',
      },
    ],
  },
  {
    id: 'n2-fractions-percentages-ratio',
    code: 'N2',
    strandId: 'number',
    title: 'Fractions, percentages & ratio',
    summary: 'Fractions of amounts, compound interest and simplifying ratios.',
    questions: [
      {
        id: 'n2-q1',
        prompt: 'Work out 3/5 of 240.',
        options: ['120', '144', '160', '96'],
        answerIndex: 1,
        explanation: 'Divide by 5 first: 240 ÷ 5 = 48. Then multiply by 3: 48 × 3 = 144.',
      },
      {
        id: 'n2-q2',
        prompt: '$2000 is invested at 5% per year compound interest. How much interest is earned after 2 years?',
        options: ['$200', '$205', '$210', '$2205'],
        answerIndex: 1,
        explanation: 'Amount = 2000 × 1.05² = 2205, so the interest is 2205 − 2000 = $205. (Simple interest would give only $200.)',
      },
      {
        id: 'n2-q3',
        prompt: 'Write the ratio 45 minutes : 2 hours in its simplest form.',
        options: ['45 : 2', '3 : 8', '9 : 24', '1 : 3'],
        answerIndex: 1,
        explanation: 'Convert to the same unit first: 2 hours = 120 minutes. The ratio 45 : 120 simplifies by dividing both parts by 15 to give 3 : 8.',
      },
    ],
  },
  {
    id: 'n3-powers-standard-form-bounds',
    code: 'N3',
    strandId: 'number',
    title: 'Powers, standard form & bounds',
    summary: 'Index laws, standard form, and upper and lower bounds.',
    questions: [
      {
        id: 'n3-q1',
        prompt: 'Write 0.00046 in standard form.',
        options: ['4.6 × 10⁻⁴', '46 × 10⁻⁵', '4.6 × 10⁻⁵', '0.46 × 10⁻³'],
        answerIndex: 0,
        explanation: 'Move the decimal point 4 places to the right to get 4.6, so the power of ten is −4: 4.6 × 10⁻⁴.',
      },
      {
        id: 'n3-q2',
        prompt: 'Evaluate 2⁻³ × 2⁵.',
        options: ['1/4', '4', '8', '16'],
        answerIndex: 1,
        explanation: 'Add the indices: −3 + 5 = 2, so 2⁻³ × 2⁵ = 2² = 4.',
      },
      {
        id: 'n3-q3',
        prompt: 'A length is 12 cm correct to the nearest centimetre. What is the upper bound?',
        options: ['12.4 cm', '12.5 cm', '12.99 cm', '13 cm'],
        answerIndex: 1,
        explanation: 'Rounding to the nearest centimetre allows a maximum error of half a centimetre, so the upper bound is 12 + 0.5 = 12.5 cm.',
      },
    ],
  },
  {
    id: 'a1-expanding-factorising',
    code: 'A1',
    strandId: 'algebra',
    title: 'Expanding & factorising',
    summary: 'Expand double brackets and factorise expressions fully.',
    questions: [
      {
        id: 'a1-q1',
        prompt: 'Expand and simplify (x + 3)(x − 5).',
        options: ['x² − 2x − 15', 'x² + 2x − 15', 'x² − 8x − 15', 'x² − 15'],
        answerIndex: 0,
        explanation: 'Multiply each term: x² − 5x + 3x − 15 = x² − 2x − 15.',
      },
      {
        id: 'a1-q2',
        prompt: 'Factorise fully 6x² + 9x.',
        options: ['3x(2x + 3)', '3(2x² + 3x)', 'x(6x + 9)', '3x(2x + 9)'],
        answerIndex: 0,
        explanation: 'The highest common factor of 6x² and 9x is 3x, so 6x² + 9x = 3x(2x + 3).',
      },
      {
        id: 'a1-q3',
        prompt: 'Factorise x² − 7x + 12.',
        options: ['(x − 3)(x − 4)', '(x + 3)(x + 4)', '(x − 2)(x − 6)', '(x − 1)(x − 12)'],
        answerIndex: 0,
        explanation: 'Look for two numbers that multiply to +12 and add to −7: −3 and −4. So x² − 7x + 12 = (x − 3)(x − 4).',
      },
    ],
  },
  {
    id: 'a2-linear-equations-inequalities',
    code: 'A2',
    strandId: 'algebra',
    title: 'Linear equations & inequalities',
    summary: 'Rearrange and solve equations and inequalities in one variable.',
    questions: [
      {
        id: 'a2-q1',
        prompt: 'Solve 5x − 3 = 2x + 12.',
        options: ['x = 3', 'x = 5', 'x = 9', 'x = 15'],
        answerIndex: 1,
        explanation: 'Subtract 2x from both sides: 3x − 3 = 12. Add 3: 3x = 15, so x = 5.',
      },
      {
        id: 'a2-q2',
        prompt: 'Solve the inequality 4x + 1 > 2x − 7.',
        options: ['x > −4', 'x < −4', 'x > 4', 'x > −3'],
        answerIndex: 0,
        explanation: 'Subtract 2x: 2x + 1 > −7. Subtract 1: 2x > −8. Divide by 2 (positive, so the inequality sign stays): x > −4.',
      },
      {
        id: 'a2-q3',
        prompt: 'Solve 3(x − 2) = 4 − 2(x + 1).',
        options: ['x = 0.8', 'x = 1.6', 'x = 2', 'x = 8'],
        answerIndex: 1,
        explanation: 'Expand both sides: 3x − 6 = 4 − 2x − 2, so 3x − 6 = 2 − 2x. Then 5x = 8 and x = 1.6.',
      },
    ],
  },
  {
    id: 'a3-simultaneous-equations',
    code: 'A3',
    strandId: 'algebra',
    title: 'Simultaneous equations',
    summary: 'Solve pairs of linear equations by elimination or substitution.',
    questions: [
      {
        id: 'a3-q1',
        prompt: 'Solve 2x + y = 11 and x − y = 1.',
        options: ['x = 3, y = 4', 'x = 4, y = 3', 'x = 5, y = 1', 'x = 2, y = 7'],
        answerIndex: 1,
        explanation: 'Add the two equations to eliminate y: 3x = 12, so x = 4. Substitute into x − y = 1: 4 − y = 1, so y = 3.',
      },
      {
        id: 'a3-q2',
        prompt: 'Solve 3x + 2y = 12 and x + y = 5.',
        options: ['x = 1, y = 4', 'x = 2, y = 3', 'x = 3, y = 2', 'x = 0, y = 6'],
        answerIndex: 1,
        explanation: 'From x + y = 5, y = 5 − x. Substitute: 3x + 2(5 − x) = 12, so x + 10 = 12 and x = 2. Then y = 3.',
      },
      {
        id: 'a3-q3',
        prompt: '4 adult tickets and 3 child tickets cost $69. 2 adult tickets and 3 child tickets cost $51. Find the cost of one adult ticket.',
        options: ['$8', '$9', '$11', '$12'],
        answerIndex: 1,
        explanation: 'Subtract the second purchase from the first: 2 adult tickets cost 69 − 51 = $18, so one adult ticket is $9. (Then 2(9) + 3c = 51 gives a child ticket of $11.)',
      },
    ],
  },
  {
    id: 'a4-quadratics',
    code: 'A4',
    strandId: 'algebra',
    title: 'Quadratic equations & graphs',
    summary: 'Factorising, the quadratic formula and the shape of quadratic graphs.',
    questions: [
      {
        id: 'a4-q1',
        prompt: 'Solve x² = 5x.',
        options: ['x = 5 only', 'x = 0 or x = 5', 'x = 0 or x = −5', 'x = ±5'],
        answerIndex: 1,
        explanation: 'Rearrange: x² − 5x = 0, then factorise: x(x − 5) = 0, so x = 0 or x = 5. Never divide both sides by x — you would lose the solution x = 0.',
      },
      {
        id: 'a4-q2',
        prompt: 'Solve 2x² − 5x − 3 = 0.',
        options: ['x = −0.5 or x = 3', 'x = 0.5 or x = −3', 'x = −1 or x = 3', 'x = 0.5 or x = 3'],
        answerIndex: 0,
        explanation: 'Factorise: (2x + 1)(x − 3) = 0. So 2x + 1 = 0 gives x = −0.5, or x − 3 = 0 gives x = 3.',
      },
      {
        id: 'a4-q3',
        prompt: 'The curve y = x² − 6x + 5 has a minimum point. What are its coordinates?',
        options: ['(3, −4)', '(−3, −4)', '(3, 4)', '(0, 5)'],
        answerIndex: 0,
        explanation: 'Complete the square: x² − 6x + 5 = (x − 3)² − 4. The minimum point is therefore at (3, −4).',
      },
    ],
  },
  {
    id: 'a5-sequences',
    code: 'A5',
    strandId: 'algebra',
    title: 'Sequences',
    summary: 'Find the nth term and continue linear and geometric sequences.',
    questions: [
      {
        id: 'a5-q1',
        prompt: 'Find the nth term of the sequence 5, 9, 13, 17, ...',
        options: ['n + 4', '4n + 1', '4n + 5', '5n + 4'],
        answerIndex: 1,
        explanation: 'The common difference is 4, so the nth term starts with 4n. Since 4(1) = 4 and the first term is 5, add 1: 4n + 1.',
      },
      {
        id: 'a5-q2',
        prompt: 'The nth term of a sequence is 3n − 2. What is the 10th term?',
        options: ['27', '28', '30', '32'],
        answerIndex: 1,
        explanation: 'Substitute n = 10: 3(10) − 2 = 28.',
      },
      {
        id: 'a5-q3',
        prompt: 'A sequence begins 2, 6, 18, 54, ... What is the next term?',
        options: ['108', '144', '162', '216'],
        answerIndex: 2,
        explanation: 'Each term is 3 times the previous term (this is a geometric sequence), so the next term is 54 × 3 = 162.',
      },
    ],
  },
  {
    id: 'a6-functions',
    code: 'A6',
    strandId: 'algebra',
    title: 'Functions',
    summary: 'Substitute into functions, compose them and find inverse functions.',
    questions: [
      {
        id: 'a6-q1',
        prompt: 'Given f(x) = 3x − 5, find f(−2).',
        options: ['−11', '−1', '1', '11'],
        answerIndex: 0,
        explanation: 'Substitute x = −2: f(−2) = 3(−2) − 5 = −6 − 5 = −11.',
      },
      {
        id: 'a6-q2',
        prompt: 'f(x) = x² + 1 and g(x) = 2x. Find fg(3), the composition f(g(3)).',
        options: ['13', '19', '37', '49'],
        answerIndex: 2,
        explanation: 'Work from the inside out: g(3) = 2 × 3 = 6, then f(6) = 6² + 1 = 37.',
      },
      {
        id: 'a6-q3',
        prompt: 'Find the inverse function of f(x) = 4x − 8.',
        options: ['f⁻¹(x) = (x + 8)/4', 'f⁻¹(x) = (x − 8)/4', 'f⁻¹(x) = 4x + 8', 'f⁻¹(x) = x/4 + 8'],
        answerIndex: 0,
        explanation: 'Let y = 4x − 8. Swap x and y: x = 4y − 8. Rearrange for y: y = (x + 8)/4.',
      },
    ],
  },
  {
    id: 'a7-proportion',
    code: 'A7',
    strandId: 'algebra',
    title: 'Direct & inverse proportion',
    summary: 'Set up and use y = kx, y = k/x and y = kx² relationships.',
    questions: [
      {
        id: 'a7-q1',
        prompt: 'y is directly proportional to x. When x = 4, y = 20. Find y when x = 7.',
        options: ['28', '35', '32', '40'],
        answerIndex: 1,
        explanation: 'y = kx, so k = 20 ÷ 4 = 5. When x = 7, y = 5 × 7 = 35.',
      },
      {
        id: 'a7-q2',
        prompt: 'y is inversely proportional to x. When x = 2, y = 18. Find y when x = 6.',
        options: ['4', '6', '9', '54'],
        answerIndex: 1,
        explanation: 'y = k/x, so k = 2 × 18 = 36. When x = 6, y = 36 ÷ 6 = 6.',
      },
      {
        id: 'a7-q3',
        prompt: 'w is directly proportional to the square of r. When r = 3, w = 36. Find w when r = 5.',
        options: ['60', '75', '100', '120'],
        answerIndex: 2,
        explanation: 'w = kr², so k = 36 ÷ 9 = 4. When r = 5, w = 4 × 25 = 100.',
      },
    ],
  },
  {
    id: 'c1-coordinates-gradient',
    code: 'C1',
    strandId: 'coordinate',
    title: 'Midpoints, length & gradient',
    summary: 'Midpoints, distances and gradients between two points.',
    questions: [
      {
        id: 'c1-q1',
        prompt: 'Find the midpoint of the line segment joining A(−2, 3) and B(6, −5).',
        options: ['(2, −1)', '(4, −1)', '(2, 1)', '(−4, 4)'],
        answerIndex: 0,
        explanation: 'Average the coordinates: ((−2 + 6)/2, (3 + −5)/2) = (2, −1).',
      },
      {
        id: 'c1-q2',
        prompt: 'Find the length of the line segment joining (1, 2) and (4, 6).',
        options: ['5', '7', '√7', '25'],
        answerIndex: 0,
        explanation: 'Use Pythagoras: √((4 − 1)² + (6 − 2)²) = √(9 + 16) = √25 = 5.',
      },
      {
        id: 'c1-q3',
        prompt: 'Find the gradient of the line joining (−1, 4) and (3, −4).',
        options: ['−2', '2', '−1/2', '1/2'],
        answerIndex: 0,
        explanation: 'Gradient = (y₂ − y₁)/(x₂ − x₁) = (−4 − 4)/(3 − (−1)) = −8/4 = −2.',
      },
    ],
  },
  {
    id: 'c2-straight-line-equation',
    code: 'C2',
    strandId: 'coordinate',
    title: 'Equation of a straight line',
    summary: 'Use y = mx + c and identify parallel and perpendicular lines.',
    questions: [
      {
        id: 'c2-q1',
        prompt: 'What is the gradient of the line y = 3 − 2x?',
        options: ['3', '−2', '2', '−3'],
        answerIndex: 1,
        explanation: 'In y = mx + c, the gradient m is the coefficient of x. Here the line is y = −2x + 3, so the gradient is −2.',
      },
      {
        id: 'c2-q2',
        prompt: 'Find the equation of the line with gradient 4 that passes through (2, 3).',
        options: ['y = 4x − 5', 'y = 4x + 3', 'y = 4x − 2', 'y = 4x + 5'],
        answerIndex: 0,
        explanation: 'Use y − y₁ = m(x − x₁): y − 3 = 4(x − 2) → y = 4x − 8 + 3 = 4x − 5.',
      },
      {
        id: 'c2-q3',
        prompt: 'Which line is perpendicular to y = 2x + 1 and passes through (4, 1)?',
        options: ['y = −1/2 x + 3', 'y = −1/2 x + 1', 'y = 2x − 7', 'y = 1/2 x − 1'],
        answerIndex: 0,
        explanation: 'Perpendicular gradients multiply to −1, so the gradient is −1/2. Then y − 1 = −1/2(x − 4) → y = −1/2 x + 3.',
      },
    ],
  },
  {
    id: 'g1-angles-polygons',
    code: 'G1',
    strandId: 'geometry',
    title: 'Angles & polygons',
    summary: 'Angle facts, interior angles of polygons and regular polygons.',
    questions: [
      {
        id: 'g1-q1',
        prompt: 'The angles of a triangle are in the ratio 2 : 3 : 4. Find the largest angle.',
        options: ['60°', '80°', '90°', '100°'],
        answerIndex: 1,
        explanation: 'The angles share 2 + 3 + 4 = 9 parts, and 180° ÷ 9 = 20° per part. The largest angle is 4 × 20° = 80°.',
      },
      {
        id: 'g1-q2',
        prompt: 'Work out the sum of the interior angles of a 10-sided polygon.',
        options: ['1260°', '1440°', '1620°', '1800°'],
        answerIndex: 1,
        explanation: 'For an n-sided polygon the interior angle sum is (n − 2) × 180° = (10 − 2) × 180° = 1440°.',
      },
      {
        id: 'g1-q3',
        prompt: 'In a regular pentagon, what is the size of each interior angle?',
        options: ['72°', '100°', '108°', '120°'],
        answerIndex: 2,
        explanation: 'Interior angle sum = (5 − 2) × 180° = 540°. For a regular pentagon, each angle is 540° ÷ 5 = 108°.',
      },
    ],
  },
  {
    id: 'g2-circle-theorems',
    code: 'G2',
    strandId: 'geometry',
    title: 'Circle theorems',
    summary: 'Angle at the centre, cyclic quadrilaterals and the alternate segment theorem.',
    questions: [
      {
        id: 'g2-q1',
        prompt: 'An arc subtends an angle of 110° at the centre of a circle. What angle does it subtend at the circumference on the major arc?',
        options: ['55°', '70°', '110°', '220°'],
        answerIndex: 0,
        explanation: 'The angle at the centre is twice the angle at the circumference standing on the same arc, so 110° ÷ 2 = 55°.',
      },
      {
        id: 'g2-q2',
        prompt: 'A, B, C and D lie on a circle in that order. Angle ABC = 72°. Find angle ADC.',
        options: ['72°', '90°', '108°', '144°'],
        answerIndex: 2,
        explanation: 'ABCD is a cyclic quadrilateral, so opposite angles add to 180°: 180° − 72° = 108°.',
      },
      {
        id: 'g2-q3',
        prompt: 'The angle between a tangent and a chord at the point of contact is 64°. What is the angle in the alternate segment?',
        options: ['26°', '32°', '64°', '116°'],
        answerIndex: 2,
        explanation: 'By the alternate segment theorem, the angle in the alternate segment equals the angle between the tangent and the chord: 64°.',
      },
    ],
  },
  {
    id: 'g3-similarity-congruence',
    code: 'G3',
    strandId: 'geometry',
    title: 'Similarity & congruence',
    summary: 'Use scale factors for similar shapes and identify congruent triangles.',
    questions: [
      {
        id: 'g3-q1',
        prompt: 'Triangle ABC is similar to triangle PQR. AB = 6 cm, PQ = 9 cm and BC = 8 cm. Find QR.',
        options: ['10 cm', '12 cm', '13.5 cm', '16 cm'],
        answerIndex: 1,
        explanation: 'The length scale factor is 9 ÷ 6 = 1.5, so QR = 8 × 1.5 = 12 cm.',
      },
      {
        id: 'g3-q2',
        prompt: 'Two similar rectangles have lengths 4 cm and 10 cm. What is the ratio of their areas?',
        options: ['2 : 5', '4 : 25', '16 : 25', '4 : 5'],
        answerIndex: 1,
        explanation: 'The area ratio is the square of the length ratio: (4/10)² = 16/100 = 4 : 25.',
      },
      {
        id: 'g3-q3',
        prompt: 'In triangle ABC, DE is parallel to BC with D on AB and E on AC. AD = 3 cm, DB = 6 cm and DE = 4 cm. Find BC.',
        options: ['6 cm', '8 cm', '9 cm', '12 cm'],
        answerIndex: 3,
        explanation: 'Triangles ADE and ABC are similar. AD/AB = 3/9 = 1/3, so BC is 3 times DE: BC = 12 cm.',
      },
    ],
  },
  {
    id: 'm1-area-perimeter',
    code: 'M1',
    strandId: 'mensuration',
    title: 'Area & perimeter of 2D shapes',
    summary: 'Perimeter and area of rectangles, triangles, trapeziums and compound shapes.',
    questions: [
      {
        id: 'm1-q1',
        prompt: 'The perimeter of a rectangle is 36 cm and its length is 12 cm. What is its area?',
        options: ['48 cm²', '60 cm²', '72 cm²', '144 cm²'],
        answerIndex: 2,
        explanation: 'Perimeter = 2(length + width) = 36, so length + width = 18 and width = 6 cm. Area = 12 × 6 = 72 cm².',
      },
      {
        id: 'm1-q2',
        prompt: 'A trapezium has parallel sides 8 cm and 12 cm and a perpendicular height of 5 cm. Find its area.',
        options: ['40 cm²', '50 cm²', '60 cm²', '100 cm²'],
        answerIndex: 1,
        explanation: 'Area = 1/2 × (a + b) × h = 1/2 × (8 + 12) × 5 = 50 cm².',
      },
      {
        id: 'm1-q3',
        prompt: 'A triangle has base 12 cm and perpendicular height 7 cm. Find its area.',
        options: ['42 cm²', '84 cm²', '19 cm²', '38 cm²'],
        answerIndex: 0,
        explanation: 'Area = 1/2 × base × height = 1/2 × 12 × 7 = 42 cm².',
      },
    ],
  },
  {
    id: 'm2-circles-sectors',
    code: 'M2',
    strandId: 'mensuration',
    title: 'Circles, arcs & sectors',
    summary: 'Circumference, area, arc length and sector area in terms of π.',
    questions: [
      {
        id: 'm2-q1',
        prompt: 'Find the circumference of a circle with radius 7 cm, in terms of π.',
        options: ['7π cm', '14π cm', '28π cm', '49π cm'],
        answerIndex: 1,
        explanation: 'Circumference = 2πr = 2 × π × 7 = 14π cm.',
      },
      {
        id: 'm2-q2',
        prompt: 'A sector has radius 6 cm and angle 120°. Find its area in terms of π.',
        options: ['6π cm²', '12π cm²', '24π cm²', '36π cm²'],
        answerIndex: 1,
        explanation: 'Sector area = (θ/360) × πr² = (120/360) × π × 36 = 12π cm².',
      },
      {
        id: 'm2-q3',
        prompt: 'A circle has diameter 20 cm. Find its area in terms of π.',
        options: ['20π cm²', '40π cm²', '100π cm²', '400π cm²'],
        answerIndex: 2,
        explanation: 'The radius is half the diameter: 10 cm. Area = πr² = π × 100 = 100π cm².',
      },
    ],
  },
  {
    id: 'm3-surface-area-volume',
    code: 'M3',
    strandId: 'mensuration',
    title: 'Surface area & volume of 3D shapes',
    summary: 'Volume and surface area of cylinders, cones, spheres and prisms.',
    questions: [
      {
        id: 'm3-q1',
        prompt: 'Find the volume of a cylinder with radius 3 cm and height 10 cm, in terms of π.',
        options: ['30π cm³', '60π cm³', '90π cm³', '120π cm³'],
        answerIndex: 2,
        explanation: 'Volume = πr²h = π × 3² × 10 = 90π cm³.',
      },
      {
        id: 'm3-q2',
        prompt: 'A sphere has radius 6 cm. Find its volume in terms of π.',
        options: ['72π cm³', '144π cm³', '216π cm³', '288π cm³'],
        answerIndex: 3,
        explanation: 'Volume = 4/3 πr³ = 4/3 × π × 6³ = 4/3 × 216π = 288π cm³.',
      },
      {
        id: 'm3-q3',
        prompt: 'A cone has base radius 5 cm and height 12 cm. Find its curved surface area in terms of π.',
        options: ['30π cm²', '60π cm²', '65π cm²', '90π cm²'],
        answerIndex: 2,
        explanation: 'Slant height l = √(5² + 12²) = 13 cm. Curved surface area = πrl = π × 5 × 13 = 65π cm².',
      },
    ],
  },
  {
    id: 't1-pythagoras',
    code: 'T1',
    strandId: 'trigonometry',
    title: "Pythagoras' theorem",
    summary: 'Find missing sides in right-angled triangles with a² + b² = c².',
    questions: [
      {
        id: 't1-q1',
        prompt: 'A right-angled triangle has legs 6 cm and 8 cm. Find the hypotenuse.',
        options: ['10 cm', '12 cm', '14 cm', '√48 cm'],
        answerIndex: 0,
        explanation: 'Hypotenuse² = 6² + 8² = 36 + 64 = 100, so the hypotenuse is √100 = 10 cm.',
      },
      {
        id: 't1-q2',
        prompt: 'A ladder 13 m long leans against a vertical wall with its foot 5 m from the wall. How high up the wall does it reach?',
        options: ['8 m', '10 m', '12 m', '14 m'],
        answerIndex: 2,
        explanation: 'The ladder is the hypotenuse: height² = 13² − 5² = 169 − 25 = 144, so the height is 12 m.',
      },
      {
        id: 't1-q3',
        prompt: 'A right-angled triangle has hypotenuse 17 cm and one leg 8 cm. Find the other leg.',
        options: ['9 cm', '12 cm', '15 cm', '16 cm'],
        answerIndex: 2,
        explanation: 'Other leg² = 17² − 8² = 289 − 64 = 225, so the leg is √225 = 15 cm.',
      },
    ],
  },
  {
    id: 't2-trig-ratios',
    code: 'T2',
    strandId: 'trigonometry',
    title: 'Trigonometric ratios',
    summary: 'Use sin, cos and tan to find sides and angles, including angles of elevation.',
    questions: [
      {
        id: 't2-q1',
        prompt: 'In a right-angled triangle, angle A = 35° and the hypotenuse is 10 cm. Find the side opposite angle A, to 3 significant figures.',
        options: ['5.70 cm', '5.74 cm', '7.00 cm', '8.19 cm'],
        answerIndex: 1,
        explanation: 'sin 35° = opposite / 10, so opposite = 10 × sin 35° = 5.74 cm (3 s.f.).',
      },
      {
        id: 't2-q2',
        prompt: 'Find the acute angle θ where tan θ = 1.5, to 1 decimal place.',
        options: ['33.7°', '45.0°', '56.3°', '63.4°'],
        answerIndex: 2,
        explanation: 'θ = tan⁻¹(1.5) = 56.3° (1 d.p.).',
      },
      {
        id: 't2-q3',
        prompt: 'From a point 20 m from the foot of a vertical tower, the angle of elevation of the top is 42°. Find the height of the tower to 1 decimal place.',
        options: ['14.9 m', '17.9 m', '18.0 m', '22.2 m'],
        answerIndex: 2,
        explanation: 'tan 42° = height / 20, so height = 20 × tan 42° = 18.0 m (1 d.p.).',
      },
    ],
  },
  {
    id: 't3-sine-cosine-rules',
    code: 'T3',
    strandId: 'trigonometry',
    title: 'Sine rule, cosine rule & area',
    summary: 'Solve non-right-angled triangles with the sine rule, cosine rule and 1/2 ab sin C.',
    questions: [
      {
        id: 't3-q1',
        prompt: 'In triangle ABC, angle A = 30°, angle B = 70° and a = 8 cm. Find b to 3 significant figures.',
        options: ['2.92 cm', '7.52 cm', '15.0 cm', '16.0 cm'],
        answerIndex: 2,
        explanation: 'Using the sine rule: b / sin B = a / sin A, so b = 8 × sin 70° / sin 30° = 15.0 cm (3 s.f.).',
      },
      {
        id: 't3-q2',
        prompt: 'In triangle ABC, AB = 7 cm, AC = 10 cm and angle A = 60°. Find BC to 3 significant figures.',
        options: ['8.19 cm', '8.89 cm', '12.25 cm', '13.0 cm'],
        answerIndex: 1,
        explanation: 'By the cosine rule: BC² = 7² + 10² − 2(7)(10)cos 60° = 49 + 100 − 70 = 79, so BC = √79 = 8.89 cm.',
      },
      {
        id: 't3-q3',
        prompt: 'Find the area of a triangle with sides 9 cm and 12 cm enclosing an angle of 30°.',
        options: ['13.5 cm²', '27 cm²', '46.8 cm²', '54 cm²'],
        answerIndex: 1,
        explanation: 'Area = 1/2 ab sin C = 1/2 × 9 × 12 × sin 30° = 54 × 0.5 = 27 cm².',
      },
    ],
  },
  {
    id: 't4-bearings',
    code: 'T4',
    strandId: 'trigonometry',
    title: 'Bearings & scale',
    summary: 'Three-figure bearings, reverse bearings and distance problems.',
    questions: [
      {
        id: 't4-q1',
        prompt: 'A boat sails 6 km due north, then 8 km due east. What is its bearing from the starting point, to the nearest degree?',
        options: ['037°', '053°', '127°', '143°'],
        answerIndex: 1,
        explanation: 'The angle east of north is tan⁻¹(8/6) = 53.1°. Bearings are measured clockwise from north, so the bearing is 053°.',
      },
      {
        id: 't4-q2',
        prompt: 'The bearing of B from A is 060°. What is the bearing of A from B?',
        options: ['120°', '240°', '300°', '060°'],
        answerIndex: 1,
        explanation: 'The reverse bearing is 60° + 180° = 240° (subtract 180° instead if the bearing is over 180°).',
      },
      {
        id: 't4-q3',
        prompt: 'Q is 10 km from P on a bearing of 135°. How far east of P is Q?',
        options: ['5.00 km', '7.07 km', '8.66 km', '10.0 km'],
        answerIndex: 1,
        explanation: 'A bearing of 135° points south-east. The eastward component is 10 × sin 135° = 10 × 0.7071 = 7.07 km.',
      },
    ],
  },
  {
    id: 'v1-transformations',
    code: 'V1',
    strandId: 'transformations',
    title: 'Transformations',
    summary: 'Translate, reflect, rotate and enlarge shapes — including negative scale factors.',
    questions: [
      {
        id: 'v1-q1',
        prompt: 'A point at (3, −2) is translated 4 units right and 5 units down. What are the coordinates of its image?',
        options: ['(−1, 3)', '(7, 3)', '(7, −7)', '(−1, −7)'],
        answerIndex: 2,
        explanation: 'Add 4 to the x-coordinate and subtract 5 from the y-coordinate: (3 + 4, −2 − 5) = (7, −7).',
      },
      {
        id: 'v1-q2',
        prompt: 'A shape is enlarged by scale factor −2 about the origin. The point (1, 3) maps to which point?',
        options: ['(−2, −6)', '(2, −6)', '(−2, 6)', '(2, 6)'],
        answerIndex: 0,
        explanation: 'Multiply each coordinate by the scale factor −2: (1 × −2, 3 × −2) = (−2, −6).',
      },
      {
        id: 'v1-q3',
        prompt: 'Which single transformation maps the point (x, y) to (−y, x)?',
        options: [
          'Rotation 90° anticlockwise about the origin',
          'Rotation 90° clockwise about the origin',
          'Reflection in the line y = x',
          'Reflection in the line y = −x',
        ],
        answerIndex: 0,
        explanation: 'A 90° anticlockwise turn about the origin sends (x, y) → (−y, x). Check with (1, 0), which maps to (0, 1).',
      },
    ],
  },
  {
    id: 'v2-vectors',
    code: 'V2',
    strandId: 'transformations',
    title: 'Vectors',
    summary: 'Vector arithmetic, magnitude and simple vector geometry.',
    questions: [
      {
        id: 'v2-q1',
        prompt: 'Given a = 3i − 2j and b = −i + 5j, find a + 2b.',
        options: ['i + 8j', '5i + 8j', 'i + 3j', '5i + 12j'],
        answerIndex: 0,
        explanation: '2b = −2i + 10j. Adding: (3 − 2)i + (−2 + 10)j = i + 8j.',
      },
      {
        id: 'v2-q2',
        prompt: 'Find the magnitude of the vector 6i − 8j.',
        options: ['2', '10', '14', '28'],
        answerIndex: 1,
        explanation: '|6i − 8j| = √(6² + (−8)²) = √(36 + 64) = √100 = 10.',
      },
      {
        id: 'v2-q3',
        prompt: 'O, A and B are points with OA = a and OB = b. M is the midpoint of AB. Find OM.',
        options: ['1/2 (a + b)', 'a + b', '1/2 (a − b)', '2(a + b)'],
        answerIndex: 0,
        explanation: 'AB = b − a, so AM = 1/2 (b − a). Then OM = OA + AM = a + 1/2 (b − a) = 1/2 (a + b).',
      },
    ],
  },
  {
    id: 'p1-basic-probability',
    code: 'P1',
    strandId: 'probability',
    title: 'Basic probability',
    summary: 'Single events, equally likely outcomes and combined events.',
    questions: [
      {
        id: 'p1-q1',
        prompt: 'A fair six-sided die is rolled once. What is the probability of getting a prime number?',
        options: ['1/6', '1/3', '1/2', '2/3'],
        answerIndex: 2,
        explanation: 'The prime outcomes on a die are 2, 3 and 5 — 3 outcomes out of 6. So the probability is 3/6 = 1/2.',
      },
      {
        id: 'p1-q2',
        prompt: 'A bag contains 5 red and 3 blue counters. One counter is picked at random. What is the probability that it is blue?',
        options: ['3/5', '3/8', '5/8', '1/3'],
        answerIndex: 1,
        explanation: 'There are 5 + 3 = 8 counters in total and 3 of them are blue, so the probability is 3/8.',
      },
      {
        id: 'p1-q3',
        prompt: 'Two fair coins are tossed. What is the probability of getting at least one head?',
        options: ['1/4', '1/3', '1/2', '3/4'],
        answerIndex: 3,
        explanation: 'The equally likely outcomes are HH, HT, TH and TT. Three contain at least one head, so the probability is 3/4 (or 1 − P(TT) = 1 − 1/4).',
      },
    ],
  },
  {
    id: 'p2-tree-diagrams-expected-frequency',
    code: 'P2',
    strandId: 'probability',
    title: 'Tree diagrams & expected frequency',
    summary: 'Tree diagrams, sampling without replacement and expected frequency.',
    questions: [
      {
        id: 'p2-q1',
        prompt: 'The probability that a biased coin lands on heads is 0.6. The coin is flipped twice. What is the probability of getting two tails?',
        options: ['0.16', '0.24', '0.36', '0.4'],
        answerIndex: 0,
        explanation: 'P(tail) = 1 − 0.6 = 0.4. Multiply along the branch: P(TT) = 0.4 × 0.4 = 0.16.',
      },
      {
        id: 'p2-q2',
        prompt: 'A bag contains 4 green and 6 yellow beads. Two beads are taken at random without replacement. What is the probability that both are green?',
        options: ['1/5', '2/15', '4/25', '2/9'],
        answerIndex: 1,
        explanation: 'P(first green) = 4/10. After removing one green, 3 of the 9 remaining beads are green: 4/10 × 3/9 = 12/90 = 2/15.',
      },
      {
        id: 'p2-q3',
        prompt: 'A spinner lands on red with probability 0.25. It is spun 80 times. What is the expected number of times it lands on red?',
        options: ['16', '20', '25', '32'],
        answerIndex: 1,
        explanation: 'Expected frequency = probability × number of trials = 0.25 × 80 = 20.',
      },
    ],
  },
  {
    id: 's1-averages-spread',
    code: 'S1',
    strandId: 'statistics',
    title: 'Averages & spread',
    summary: 'Mean, median, mode and range, including from frequency tables.',
    questions: [
      {
        id: 's1-q1',
        prompt: 'Find the median of 7, 3, 9, 4, 8, 3, 6.',
        options: ['4', '5', '6', '7'],
        answerIndex: 2,
        explanation: 'Write the values in order: 3, 3, 4, 6, 7, 8, 9. The middle (4th) value is 6.',
      },
      {
        id: 's1-q2',
        prompt: 'Find the mean of 12, 15, 9, 14, 10.',
        options: ['11', '12', '12.5', '13'],
        answerIndex: 1,
        explanation: 'Add the values: 12 + 15 + 9 + 14 + 10 = 60. There are 5 values, so the mean is 60 ÷ 5 = 12.',
      },
      {
        id: 's1-q3',
        prompt: 'The mean of five numbers is 8. Four of them are 6, 9, 7 and 10. Find the fifth number.',
        options: ['5', '8', '9', '10'],
        answerIndex: 1,
        explanation: 'The five numbers must total 5 × 8 = 40. The four known values total 32, so the fifth number is 40 − 32 = 8.',
      },
    ],
  },
  {
    id: 's2-charts-cumulative-frequency',
    code: 'S2',
    strandId: 'statistics',
    title: 'Charts & cumulative frequency',
    summary: 'Pie charts, frequency tables, cumulative frequency and histograms.',
    questions: [
      {
        id: 's2-q1',
        prompt: 'A pie chart represents 40 students. 10 of them chose football. What is the angle of the sector for football?',
        options: ['45°', '72°', '90°', '100°'],
        answerIndex: 2,
        explanation: '10/40 = 1/4 of the students, and 1/4 of a full turn is 1/4 × 360° = 90°.',
      },
      {
        id: 's2-q2',
        prompt: 'A frequency table has values 1, 2 and 3 with frequencies 4, 6 and 10. Find the mean.',
        options: ['2.0', '2.3', '2.5', '3.0'],
        answerIndex: 1,
        explanation: 'Mean = (1×4 + 2×6 + 3×10) / (4 + 6 + 10) = (4 + 12 + 30) / 20 = 46/20 = 2.3.',
      },
      {
        id: 's2-q3',
        prompt: 'On a cumulative frequency curve, 30 of 50 students scored 60 or less. What percentage scored more than 60?',
        options: ['20%', '30%', '40%', '60%'],
        answerIndex: 2,
        explanation: '50 − 30 = 20 students scored more than 60. As a percentage, 20/50 = 40%.',
      },
    ],
  },
  {
    id: 's3-scatter-data',
    code: 'S3',
    strandId: 'statistics',
    title: 'Scatter diagrams & data',
    summary: 'Correlation, lines of best fit and types of data.',
    questions: [
      {
        id: 's3-q1',
        prompt: 'A scatter diagram shows points lying close to a straight line that slopes downwards from left to right. What type of correlation is this?',
        options: ['Strong positive', 'Strong negative', 'No correlation', 'Weak positive'],
        answerIndex: 1,
        explanation: 'As one variable increases the other decreases, and the points lie close to a line, so this is strong negative correlation.',
      },
      {
        id: 's3-q2',
        prompt: 'A line of best fit passes through (10, 40) and (30, 70). Use it to estimate y when x = 20.',
        options: ['45', '50', '55', '60'],
        answerIndex: 2,
        explanation: 'Gradient = (70 − 40)/(30 − 10) = 1.5. Starting from (10, 40), when x = 20 the value is y = 40 + 1.5 × 10 = 55.',
      },
      {
        id: 's3-q3',
        prompt: "What type of data is 'the number of shoes owned by each student in a class'?",
        options: ['Qualitative', 'Quantitative continuous', 'Quantitative discrete', 'Categorical'],
        answerIndex: 2,
        explanation: 'It is a count, so it is numerical (quantitative) and can only take whole-number values — discrete data.',
      },
    ],
  },
];

export const TOPIC_LOOKUP: Record<string, PracticeTopic> = Object.fromEntries(
  PRACTICE_TOPICS.map((topic) => [topic.id, topic]),
);

export const STRAND_LOOKUP: Record<string, SyllabusStrand> = Object.fromEntries(
  STRANDS.map((strand) => [strand.id, strand]),
);

export const TOTAL_QUESTIONS = PRACTICE_TOPICS.reduce((sum, topic) => sum + topic.questions.length, 0);
