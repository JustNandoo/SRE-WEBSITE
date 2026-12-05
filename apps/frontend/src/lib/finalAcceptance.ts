export interface FinalAcceptance {
  id: string;
  full_name: string;
  division: string;
  study_program: string;
  cohort: number | null;
}

export const finalDivisions = [
  "WEBDEV", "FINANCE", "TREASURE", "EDU", "PR", "CM", "GRAPHIC DESIGN",
  "HR", "CRD", "SECRETARY", "BRAND AMBASSADOR",
];
