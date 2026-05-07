import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { GRADE_SCALE } from '../constants';
import { Course, Semester } from '../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const getGradeFromMarks = (m: number) => 
  GRADE_SCALE.find(x => m >= x.min) || GRADE_SCALE[GRADE_SCALE.length - 1];

export const getGradeFromPoints = (p: number) => 
  GRADE_SCALE.find(x => x.p === p) || GRADE_SCALE[GRADE_SCALE.length - 1];

export const getGpaColor = (v: number) => 
  v >= 8.5 ? '#a78bfa' : v >= 7.5 ? '#60a5fa' : v >= 6.5 ? '#34d399' : v >= 6 ? '#facc15' : v >= 5 ? '#fb923c' : '#f87171';

export const calculateSGPA = (courses: Course[]) => {
  const totalCredits = courses.reduce((acc, c) => acc + c.credits, 0);
  return totalCredits > 0 ? courses.reduce((acc, c) => acc + c.credits * c.pt, 0) / totalCredits : 0;
};

export const calculateCGPA = (semesters: Semester[]) => {
  const totalCredits = semesters.reduce((acc, s) => acc + s.tc, 0);
  return totalCredits > 0 ? semesters.reduce((acc, s) => acc + s.sgpa * s.tc, 0) / totalCredits : 0;
};

export function classifyGPA(cgpa: number, hasArrears: boolean) {
  if (cgpa >= 7.5 && !hasArrears) return { label: 'First Class with Distinction', class: 'bg-amber-500/10 text-amber-500 border-amber-500/20' };
  if (cgpa >= 6) return { label: 'First Class', class: 'bg-blue-500/10 text-blue-500 border-blue-500/20' };
  if (cgpa >= 5) return { label: 'Second Class', class: 'bg-purple-500/10 text-purple-500 border-purple-500/20' };
  return { label: 'Pass', class: 'bg-slate-500/10 text-slate-400 border-slate-500/20' };
}

export const uid = () => Math.random().toString(36).substring(2, 9);
