export interface Course {
  id: string;
  name: string;
  credits: number;
  pt: number; // grade points (0-10)
  marks: number | null;
  grade: string;
}

export interface Semester {
  id: string;
  name: string;
  courses: Course[];
  sgpa: number;
  tc: number; // total credits
}

export interface InternalEntry {
  label: string;
  max: number;
}

export interface InternalComponent {
  id: string;
  name: string;
  ciaMarks: number;
  bestOf: number | null;
  entries: InternalEntry[];
}

export interface InternalTemplate {
  id: string;
  name: string;
  isDefault: boolean;
  components: InternalComponent[];
}

export interface UserProfile {
  name: string;
  branch: string;
  batch: string;
  programme: 'btech' | 'mtech';
  currentSem?: number;
}

export interface AppData {
  version: number;
  updatedAt: string | null;
  profile: UserProfile;
  semesters: Semester[];
  templates: InternalTemplate[];
  plannedCourses: Course[];
  arrearOverrides: Record<string, number>;
  arrearCIA: Record<string, number>;
}
