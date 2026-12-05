export interface FinalAnnouncementSettings {
  id: number;
  released: boolean;
  whatsapp_url: string | null;
  updated_at: string;
}

export type AnnouncementReleaseState = "released" | "closed" | "unavailable";
export const isWhatsAppInvite = (value: string) =>
  /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]{10,128}\/?(?:\?[A-Za-z0-9_=&%.-]+)?$/.test(value.trim());
