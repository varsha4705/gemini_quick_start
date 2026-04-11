"use client";

import { motion } from "framer-motion";
import { GraduationCap, Briefcase } from "lucide-react";

interface EducationEntry {
  institution: string;
  degree: string;
  specialization?: string;
  year?: string;
}

interface ExperienceEntry {
  company: string;
  role: string;
  duration?: string;
  description?: string;
}

interface ProfileEducationProps {
  education: EducationEntry[];
  experience: ExperienceEntry[];
}

export default function ProfileEducation({ education, experience }: ProfileEducationProps) {
  const hasData = education.length > 0 || experience.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6"
    >
      {!hasData ? (
        <div className="text-center py-6 text-sm text-gray-400">
          <GraduationCap className="w-8 h-8 mx-auto mb-2 text-gray-300" />
          No education or experience added yet
        </div>
      ) : (
        <div className="space-y-6">
          {/* Education */}
          {education.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-4">
                <GraduationCap className="w-4 h-4 text-indigo-500" />
                Education
              </h3>
              <div className="space-y-3">
                {education.map((edu, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * i }}
                    className="relative pl-6 border-l-2 border-indigo-100"
                  >
                    {/* Timeline dot */}
                    <div className="absolute left-[-5px] top-1 w-2 h-2 rounded-full bg-indigo-400" />
                    <h4 className="text-sm font-semibold text-gray-800">{edu.institution}</h4>
                    <p className="text-xs text-gray-600">
                      {edu.degree}
                      {edu.specialization && ` · ${edu.specialization}`}
                    </p>
                    {edu.year && (
                      <p className="text-[10px] text-gray-400 mt-0.5">{edu.year}</p>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* Experience */}
          {experience.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-4">
                <Briefcase className="w-4 h-4 text-violet-500" />
                Experience
              </h3>
              <div className="space-y-3">
                {experience.map((exp, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * i }}
                    className="relative pl-6 border-l-2 border-violet-100"
                  >
                    {/* Timeline dot */}
                    <div className="absolute left-[-5px] top-1 w-2 h-2 rounded-full bg-violet-400" />
                    <h4 className="text-sm font-semibold text-gray-800">{exp.role}</h4>
                    <p className="text-xs text-gray-600">{exp.company}</p>
                    {exp.duration && (
                      <p className="text-[10px] text-gray-400 mt-0.5">{exp.duration}</p>
                    )}
                    {exp.description && (
                      <p className="text-xs text-gray-500 mt-1">{exp.description}</p>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
