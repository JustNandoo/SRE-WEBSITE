import { z } from "zod";
import { normalizeName } from "./normalize";

export const statusEnum = z.enum(["ACCEPTED", "REJECTED"]);

export const participantSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(100),
  code: z.string().trim().min(2, "NRP minimal 2 karakter").max(30).regex(/^[A-Za-z0-9_-]+$/, "NRP hanya boleh huruf, angka, - dan _").transform((s) => s.toUpperCase()),
  division: z.string().trim().max(100).optional().nullable(),
  status: statusEnum
});
export const importSchema = z.object({ rows: z.array(participantSchema).min(1).max(2000) });
export const checkSchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().max(30).optional()
});
export const toData = (p: z.infer<typeof participantSchema>) => ({
  name: p.name,
  code: p.code,
  division: p.division || null,
  status: p.status,
  nameNorm: normalizeName(p.name)
});
