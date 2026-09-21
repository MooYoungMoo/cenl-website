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
  conference_date: string;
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
  conferenceDate: string;
  displayOrder: string;
  isVisible: boolean;
};

export const emptyConferenceForm: ConferenceForm = {
  category: "International",
  presentationType: "Oral",
  entryText: "",
  conferenceDate: "",
  displayOrder: "0",
  isVisible: true,
};

export const conferenceSelect =
  "id, category, presentation_type, entry_text, conference_date, display_order, is_visible, created_by, created_at, updated_at";

export function toConferenceForm(entry: SupabaseConference): ConferenceForm {
  return {
    category: entry.category,
    presentationType: entry.presentation_type,
    entryText: entry.entry_text,
    conferenceDate: entry.conference_date,
    displayOrder: String(entry.display_order),
    isVisible: entry.is_visible,
  };
}

export function getConferencePayload(form: ConferenceForm) {
  return {
    category: form.category,
    presentation_type: form.presentationType,
    entry_text: form.entryText.replace(/\s+/g, " ").trim(),
    conference_date: form.conferenceDate.trim(),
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
  if (!payload.conference_date) {
    return "Conference Date is required.";
  }
  const date = new Date(payload.conference_date + "T00:00:00Z");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(payload.conference_date) ||
    payload.conference_date.startsWith("0000-") ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== payload.conference_date
  ) {
    return "Conference Date must be a valid date.";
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
    .order("conference_date", { ascending: false })
    .order("display_order", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw error;
  return (data ?? []) as SupabaseConference[];
}

export async function fetchVisibleConferences() {
  const { data, error } = await supabase
    .from("conferences")
    .select("id, category, presentation_type, entry_text, conference_date, display_order")
    .eq("is_visible", true)
    .order("conference_date", { ascending: false })
    .order("display_order", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw error;
  return (data ?? []) as ConferenceEntry[];
}
