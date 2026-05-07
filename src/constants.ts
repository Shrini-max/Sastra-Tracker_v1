import { InternalTemplate } from './types';

export const GRADE_SCALE = [
  { min: 91, g: 'S', p: 10, d: 'Outstanding', c: '#a78bfa' },
  { min: 86, g: 'A+', p: 9, d: 'Excellent', c: '#60a5fa' },
  { min: 75, g: 'A', p: 8, d: 'Very Good', c: '#34d399' },
  { min: 66, g: 'B', p: 7, d: 'Good', c: '#4ade80' },
  { min: 55, g: 'C', p: 6, d: 'Satisfactory', c: '#facc15' },
  { min: 50, g: 'D', p: 5, d: 'Pass', c: '#fb923c' },
  { min: 0, g: 'F', p: 0, d: 'Fail', c: '#f87171' },
];

export const PROGRAMMES = {
  btech: { label: 'B.Tech', totalCredits: 180, semesters: 8 },
  mtech: { label: 'Integrated M.Tech', totalCredits: 225, semesters: 10 },
};

export const DEFAULT_TEMPLATES: InternalTemplate[] = [
  {
    id: 'tmpl_theory',
    name: 'Theory (Standard)',
    isDefault: true,
    components: [
      {
        id: 'tc1',
        name: '1st Mid-Term Test',
        ciaMarks: 20,
        bestOf: null,
        entries: [{ label: 'Marks (out of 50)', max: 50 }],
      },
      {
        id: 'tc2',
        name: '2nd Mid-Term Test',
        ciaMarks: 20,
        bestOf: null,
        entries: [{ label: 'Marks (out of 50)', max: 50 }],
      },
      {
        id: 'tc3',
        name: 'Assignment / Seminar / Quiz',
        ciaMarks: 10,
        bestOf: null,
        entries: [{ label: 'Assignment (out of 10)', max: 10 }],
      },
    ],
  },
  {
    id: 'tmpl_lab',
    name: 'Lab (Standard)',
    isDefault: true,
    components: [
      {
        id: 'lc1',
        name: 'Practical Internal Mark',
        ciaMarks: 50,
        bestOf: null,
        entries: [{ label: 'Lab Internal Mark (out of 50)', max: 50 }],
      },
    ],
  },
  {
    id: 'tmpl_slst',
    name: 'Semi-Lab Semi-Theory (SLST)',
    isDefault: true,
    components: [
      {
        id: 'sc1',
        name: 'CIA - First Test',
        ciaMarks: 15,
        bestOf: null,
        entries: [{ label: 'Marks (out of 50)', max: 50 }],
      },
      {
        id: 'sc2',
        name: 'CIA - Second Test',
        ciaMarks: 15,
        bestOf: null,
        entries: [{ label: 'Marks (out of 50)', max: 50 }],
      },
      {
        id: 'sc3',
        name: 'Lab / Viva',
        ciaMarks: 20,
        bestOf: null,
        entries: [{ label: 'Lab / Viva Marks (out of 20)', max: 20 }],
      },
    ],
  },
];
