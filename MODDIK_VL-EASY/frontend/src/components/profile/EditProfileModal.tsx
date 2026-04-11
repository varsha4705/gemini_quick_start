"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Plus, Trash2, Save, Loader2 } from "lucide-react";

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: ProfileFormData) => Promise<void>;
  initialData: ProfileFormData;
}

export interface ProfileFormData {
  headline: string;
  bio: string;
  links: { github?: string; linkedin?: string; website?: string };
  interests: string[];
  education: { institution: string; degree: string; specialization?: string; year?: string }[];
  experience: { company: string; role: string; duration?: string; description?: string }[];
}

const SUGGESTED_INTERESTS = [
  "FPGA", "ASIC", "RTL Design", "Verification", "DFT", "Physical Design",
  "SoC", "Embedded Systems", "Verilog", "VHDL", "SystemVerilog", "UVM",
  "Synthesis", "Timing Analysis", "Low Power Design", "ARM", "RISC-V",
];

export default function EditProfileModal({ isOpen, onClose, onSave, initialData }: EditProfileModalProps) {
  const [form, setForm] = useState<ProfileFormData>(initialData);
  const [saving, setSaving] = useState(false);
  const [newInterest, setNewInterest] = useState("");

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      console.error("Failed to save profile", err);
    } finally {
      setSaving(false);
    }
  };

  const addInterest = (interest: string) => {
    if (interest && !form.interests.includes(interest)) {
      setForm(prev => ({ ...prev, interests: [...prev.interests, interest] }));
    }
    setNewInterest("");
  };

  const removeInterest = (interest: string) => {
    setForm(prev => ({ ...prev, interests: prev.interests.filter(i => i !== interest) }));
  };

  const addEducation = () => {
    setForm(prev => ({
      ...prev,
      education: [...prev.education, { institution: "", degree: "", specialization: "", year: "" }],
    }));
  };

  const updateEducation = (index: number, field: string, value: string) => {
    const updated = [...form.education];
    (updated[index] as any)[field] = value;
    setForm(prev => ({ ...prev, education: updated }));
  };

  const removeEducation = (index: number) => {
    setForm(prev => ({ ...prev, education: prev.education.filter((_, i) => i !== index) }));
  };

  const addExperience = () => {
    setForm(prev => ({
      ...prev,
      experience: [...prev.experience, { company: "", role: "", duration: "", description: "" }],
    }));
  };

  const updateExperience = (index: number, field: string, value: string) => {
    const updated = [...form.experience];
    (updated[index] as any)[field] = value;
    setForm(prev => ({ ...prev, experience: updated }));
  };

  const removeExperience = (index: number) => {
    setForm(prev => ({ ...prev, experience: prev.experience.filter((_, i) => i !== index) }));
  };

  const inputClass = "w-full text-sm text-gray-800 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 transition-all placeholder:text-gray-400";

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", bounce: 0.15 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-900">Edit Profile</h2>
              <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* Headline */}
              <div>
                <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5 block">Headline</label>
                <input
                  type="text"
                  value={form.headline}
                  onChange={e => setForm(prev => ({ ...prev, headline: e.target.value }))}
                  placeholder="e.g. Aspiring FPGA Engineer | RTL Design Enthusiast"
                  className={inputClass}
                  maxLength={120}
                />
              </div>

              {/* Bio */}
              <div>
                <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5 block">Bio</label>
                <textarea
                  value={form.bio}
                  onChange={e => setForm(prev => ({ ...prev, bio: e.target.value }))}
                  placeholder="Tell the world about your VLSI journey..."
                  className={`${inputClass} resize-none h-24`}
                  maxLength={500}
                />
                <span className="text-[10px] text-gray-400 mt-1 block text-right">{form.bio.length}/500</span>
              </div>

              {/* Links */}
              <div>
                <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5 block">Links</label>
                <div className="space-y-2">
                  {(["github", "linkedin", "website"] as const).map(key => (
                    <input
                      key={key}
                      type="url"
                      value={form.links[key] || ""}
                      onChange={e => setForm(prev => ({ ...prev, links: { ...prev.links, [key]: e.target.value } }))}
                      placeholder={key === "github" ? "https://github.com/username" : key === "linkedin" ? "https://linkedin.com/in/username" : "https://yourwebsite.com"}
                      className={inputClass}
                    />
                  ))}
                </div>
              </div>

              {/* Interests */}
              <div>
                <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5 block">Interests</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {form.interests.map(interest => (
                    <span
                      key={interest}
                      className="text-xs font-medium px-3 py-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full flex items-center gap-1"
                    >
                      {interest}
                      <button onClick={() => removeInterest(interest)} className="hover:text-red-600 cursor-pointer">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={newInterest}
                    onChange={e => setNewInterest(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addInterest(newInterest))}
                    placeholder="Add custom interest..."
                    className={`${inputClass} flex-1`}
                  />
                  <button
                    onClick={() => addInterest(newInterest)}
                    className="px-3 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-sm font-medium hover:bg-indigo-100 transition-colors cursor-pointer"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_INTERESTS.filter(s => !form.interests.includes(s)).slice(0, 10).map(s => (
                    <button
                      key={s}
                      onClick={() => addInterest(s)}
                      className="text-[10px] px-2 py-1 rounded-full border border-gray-200 text-gray-500 hover:border-indigo-300 hover:text-indigo-600 hover:bg-indigo-50 transition-all cursor-pointer"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Education */}
              <div>
                <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5 block">Education</label>
                <div className="space-y-3">
                  {form.education.map((edu, i) => (
                    <div key={i} className="p-4 bg-gray-50 rounded-xl border border-gray-100 space-y-2 relative">
                      <button
                        onClick={() => removeEducation(i)}
                        className="absolute top-3 right-3 text-gray-400 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="text"
                        value={edu.institution}
                        onChange={e => updateEducation(i, "institution", e.target.value)}
                        placeholder="University / College"
                        className={inputClass}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={edu.degree}
                          onChange={e => updateEducation(i, "degree", e.target.value)}
                          placeholder="Degree (e.g. B.Tech)"
                          className={inputClass}
                        />
                        <input
                          type="text"
                          value={edu.specialization || ""}
                          onChange={e => updateEducation(i, "specialization", e.target.value)}
                          placeholder="Specialization (e.g. ECE)"
                          className={inputClass}
                        />
                      </div>
                      <input
                        type="text"
                        value={edu.year || ""}
                        onChange={e => updateEducation(i, "year", e.target.value)}
                        placeholder="Year (e.g. 2022 - 2026)"
                        className={inputClass}
                      />
                    </div>
                  ))}
                </div>
                <button
                  onClick={addEducation}
                  className="mt-2 flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Education
                </button>
              </div>

              {/* Experience */}
              <div>
                <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5 block">Experience</label>
                <div className="space-y-3">
                  {form.experience.map((exp, i) => (
                    <div key={i} className="p-4 bg-gray-50 rounded-xl border border-gray-100 space-y-2 relative">
                      <button
                        onClick={() => removeExperience(i)}
                        className="absolute top-3 right-3 text-gray-400 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={exp.company}
                          onChange={e => updateExperience(i, "company", e.target.value)}
                          placeholder="Company"
                          className={inputClass}
                        />
                        <input
                          type="text"
                          value={exp.role}
                          onChange={e => updateExperience(i, "role", e.target.value)}
                          placeholder="Role"
                          className={inputClass}
                        />
                      </div>
                      <input
                        type="text"
                        value={exp.duration || ""}
                        onChange={e => updateExperience(i, "duration", e.target.value)}
                        placeholder="Duration (e.g. Jun 2025 - Aug 2025)"
                        className={inputClass}
                      />
                      <textarea
                        value={exp.description || ""}
                        onChange={e => updateExperience(i, "description", e.target.value)}
                        placeholder="Brief description..."
                        className={`${inputClass} resize-none h-16`}
                      />
                    </div>
                  ))}
                </div>
                <button
                  onClick={addExperience}
                  className="mt-2 flex items-center gap-1 text-xs font-medium text-violet-600 hover:text-violet-700 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Experience
                </button>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50/50">
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-indigo-500 to-violet-500 text-white text-sm font-semibold rounded-xl shadow-md hover:shadow-lg transition-all disabled:opacity-50 cursor-pointer"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {saving ? "Saving..." : "Save Changes"}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
