import { supabase } from "@/lib/supabase/client";

export const conferenceCategories = ["International", "Domestic"] as const;
export const presentationTypes = ["Keynote", "Invited", "Oral", "Poster"] as const;
export type ConferenceCategory = (typeof conferenceCategories)[number];
export type PresentationType = (typeof presentationTypes)[number];

export type ConferenceEntry = {
  id: string;
  category: ConferenceCategory;
  presentation_type: PresentationType;
  entry_text: string;
  display_order: number;
};

export type SupabaseConference = ConferenceEntry & {
  is_visible: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type ConferenceForm = {
  category: ConferenceCategory;
  presentationType: PresentationType;
  entryText: string;
  displayOrder: string;
  isVisible: boolean;
};

export const emptyConferenceForm: ConferenceForm = {
  category: "International",
  presentationType: "Oral",
  entryText: "",
  displayOrder: "0",
  isVisible: true,
};

export const conferenceSelect =
  "id, category, presentation_type, entry_text, display_order, is_visible, created_by, created_at, updated_at";

export function toConferenceForm(entry: SupabaseConference): ConferenceForm {
  return {
    category: entry.category,
    presentationType: entry.presentation_type,
    entryText: entry.entry_text,
    displayOrder: String(entry.display_order),
    isVisible: entry.is_visible,
  };
}

export function getConferencePayload(form: ConferenceForm) {
  return {
    category: form.category,
    presentation_type: form.presentationType,
    entry_text: form.entryText.replace(/\s+/g, " ").trim(),
    display_order: form.displayOrder.trim() ? Number(form.displayOrder) : 0,
    is_visible: form.isVisible,
  };
}

export function validateConferenceForm(form: ConferenceForm) {
  const payload = getConferencePayload(form);
  if (!conferenceCategories.includes(payload.category)) {
    return "Choose International or Domestic.";
  }
  if (!presentationTypes.includes(payload.presentation_type)) {
    return "Choose Keynote, Invited, Oral, or Poster.";
  }
  if (!payload.entry_text) {
    return "Conference information is required.";
  }
  if (/^\[(Keynote|Invited|Oral|Poster)\]/i.test(payload.entry_text)) {
    return "Choose the presentation type above and omit the bracketed label from the conference information.";
  }
  if (
    !Number.isInteger(payload.display_order) ||
    payload.display_order < -2147483648 ||
    payload.display_order > 2147483647
  ) {
    return "Display order must be a whole number between -2147483648 and 2147483647.";
  }
  return "";
}

export function conferenceErrorMessage(error: unknown) {
  if (error && typeof error === "object") {
    if ("code" in error && (error.code === "PGRST205" || error.code === "42P01")) {
      return "Conference storage is not set up yet. Run supabase/conferences.sql in the Supabase SQL Editor, then refresh.";
    }
    if ("message" in error && typeof error.message === "string") {
      return error.message;
    }
  }
  return "Conference records could not be loaded or saved. Please try again.";
}

export async function fetchConferences() {
  const { data, error } = await supabase
    .from("conferences")
    .select(conferenceSelect)
    .order("display_order", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: true });
  if (error) throw error;
  return (data ?? []) as SupabaseConference[];
}

export async function fetchVisibleConferences() {
  const { data, error } = await supabase
    .from("conferences")
    .select("id, category, presentation_type, entry_text, display_order")
    .eq("is_visible", true)
    .order("display_order", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: true });
  if (error) throw error;
  return (data ?? []) as ConferenceEntry[];
}
