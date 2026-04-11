-- ============================================================
-- Seed Course 1: Digital Logic Fundamentals
-- Run against your Supabase project via SQL Editor
-- ============================================================

-- Insert Course 1
INSERT INTO courses (id, title, description, "order", category, level, duration, what_you_learn, prerequisites, is_free)
VALUES (
  'c1-digital-fundamentals',
  'Digital Logic Fundamentals',
  'The entry point for all learners. Master binary, logic gates, Boolean algebra, number representations, and your first Verilog HDL modules.',
  1,
  'FPGA Design',
  'Beginner',
  '~6 hours',
  '["Analog vs Digital signals", "Binary, hex, octal number systems", "All 7 logic gates with truth tables", "Boolean algebra & K-map simplification", "Two''s complement arithmetic", "Verilog HDL basics: modules, wire, reg, always blocks"]'::jsonb,
  '[]'::jsonb,
  true
)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  "order" = EXCLUDED."order",
  level = EXCLUDED.level,
  duration = EXCLUDED.duration;

-- Insert 5 modules for Course 1
INSERT INTO course_modules (id, course_id, title, description, "order", xp, duration, category) VALUES
  ('m1-1-intro-digital',   'c1-digital-fundamentals', 'Introduction to Digital Systems',    'Analog vs digital, binary, hex/octal, Verilog literals, FPGAs, design flow', 1, 75,  '60 min',  'Fundamentals'),
  ('m1-2-logic-gates',     'c1-digital-fundamentals', 'Logic Gates & Truth Tables',         'AND, OR, NOT, NAND, NOR, XOR, XNOR gates with Verilog implementations',     2, 100, '70 min',  'Fundamentals'),
  ('m1-3-boolean-algebra',  'c1-digital-fundamentals', 'Boolean Algebra & Simplification',  'Boolean laws, DeMorgan, K-maps (2/3/4 variable), assign statements',         3, 100, '75 min',  'Fundamentals'),
  ('m1-4-number-repr',     'c1-digital-fundamentals', 'Number Representations',             'Unsigned, two''s complement, overflow, BCD, Gray code, arithmetic width',    4, 100, '70 min',  'Fundamentals'),
  ('m1-5-intro-verilog',   'c1-digital-fundamentals', 'Introduction to Verilog HDL',        'HDL vs programming, modules, wire/reg, always blocks, case, testbenches',    5, 125, '85 min',  'Fundamentals')
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  "order" = EXCLUDED."order",
  xp = EXCLUDED.xp,
  duration = EXCLUDED.duration;
