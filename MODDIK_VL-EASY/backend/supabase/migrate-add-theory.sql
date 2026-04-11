-- Migration: Add theory column to course_modules and module_count to courses
-- Run this in Supabase SQL Editor before running the seed script

-- Add theory JSONB column to course_modules (stores theory blocks array)
ALTER TABLE course_modules ADD COLUMN IF NOT EXISTS theory JSONB DEFAULT '[]';

-- Add module_count to courses (used by frontend learn page)
ALTER TABLE courses ADD COLUMN IF NOT EXISTS module_count INT DEFAULT 0;
