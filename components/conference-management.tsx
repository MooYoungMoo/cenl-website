"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Plus, Search } from "lucide-react";
import {
  conferenceCategories,
  conferenceErrorMessage,
  emptyConferenceForm,
  fetchConferences,
  getConferencePayload,
  presentationTypes,
  toConferenceForm,
  validateConferenceForm,
  type ConferenceCategory,
  type ConferenceForm,
  type PresentationType,
  type SupabaseConference,
} from "@/lib/conferences";
import { supabase } from "@/lib/supabase/client";

const inputClass =
  "w-full rounded-md border border-line bg-white px-3 py-2 text-sm outline-none transition focus:border-brand";
const buttonClass =
  "rounded-md border border-brand/30 bg-brand-soft px-3 py-2 text-sm font-semibold text-brand transition hover:bg-white disabled:opacity-60";

export function ConferenceManagement({ currentUserId }: { currentUserId: string }) {
  const [entries, setEntries] = useState<SupabaseConference[]>([]);
  const [form, setForm] = useState<ConferenceForm>(emptyConferenceForm);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const loadEntries = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      setEntries(await fetchConferences());
    } catch (error) {
      setErrorMessage(conferenceErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadEntries();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadEntries]);

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();
    return entries.filter((entry) =>
      (categoryFilter === "all" || entry.category === categoryFilter) &&
      `${entry.entry_text} ${entry.presentation_type}`.toLowerCase().includes(query),
    );
  }, [entries, search, categoryFilter]);

  const closeForm = () => {
    setShowAddForm(false);
    setEditingId(null);
    setForm(emptyConferenceForm);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || loading) return;
    setSuccessMessage("");
    const validation = validateConferenceForm(form);
    setErrorMessage(validation);
    if (validation) return;

    setSaving(true);
    try {
      const payload = getConferencePayload(form);
      const query = editingId
        ? supabase.from("conferences").update(payload).eq("id", editingId)
        : supabase.from("conferences").insert({ ...payload, created_by: currentUserId });
      // Returning one row also detects expired permissions / a deleted record.
      const { data, error } = await query.select("id").single();
      if (error) throw error;
      if (!data) throw new Error("The conference was not saved. Refresh and try again.");
      setSuccessMessage(editingId ? "Conference updated." : "Conference added.");
      closeForm();
      await loadEntries();
    } catch (error) {
      setErrorMessage(conferenceErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (entry: SupabaseConference) => {
    if (saving || loading) return;
    if (!window.confirm(`Are you sure you want to delete "${entry.entry_text}"? This conference record will be removed from the website.`)) return;
    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const { data, error } = await supabase.from("conferences")
        .delete().eq("id", entry.id).select("id").single();
      if (error) throw error;
      if (!data) throw new Error("The conference was not deleted. Refresh and try again.");
      if (editingId === entry.id) closeForm();
      setSuccessMessage("Conference deleted.");
      await loadEntries();
    } catch (error) {
      setErrorMessage(conferenceErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (entry: SupabaseConference) => {
    if (saving || loading) return;
    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const { data, error } = await supabase.from("conferences")
        .update({ is_visible: !entry.is_visible }).eq("id", entry.id).select("id").single();
      if (error) throw error;
      if (!data) throw new Error("Visibility was not changed. Refresh and try again.");
      if (editingId === entry.id) {
        setForm((current) => ({ ...current, isVisible: !entry.is_visible }));
      }
      setSuccessMessage("Conference visibility updated.");
      await loadEntries();
    } catch (error) {
      setErrorMessage(conferenceErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const renderForm = () => (
    <form onSubmit={handleSave} aria-label={editingId ? "Edit conference" : "Add conference"}>
      <fieldset disabled={saving || loading} className="grid gap-3 rounded-md border border-line bg-white/55 p-4 md:grid-cols-2">
        <label className="grid gap-1 text-sm font-medium text-muted">
          <span>Conference category</span>
          <select className={inputClass} value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value as ConferenceCategory }))}>
            {conferenceCategories.map((category) => <option key={category}>{category}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium text-muted">
          <span>Presentation type</span>
          <select className={inputClass} value={form.presentationType} onChange={(event) => setForm((current) => ({ ...current, presentationType: event.target.value as PresentationType }))}>
            {presentationTypes.map((type) => <option key={type}>{type}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium text-muted md:col-span-2">
          <span>Conference information</span>
          <textarea required rows={3} className={inputClass} value={form.entryText} onChange={(event) => setForm((current) => ({ ...current, entryText: event.target.value }))} placeholder="Conference name, city, country, dates." />
          <span className="text-xs font-normal leading-5">
            Enter the conference name, location, and dates. Omit the presentation label and attendee names. Line breaks will be saved as spaces.
          </span>
        </label>
        <label className="grid gap-1 text-sm font-medium text-muted">
          <span>Conference Date</span>
          <input
            type="date"
            required
            min="0001-01-01"
            max="9999-12-31"
            className={inputClass}
            value={form.conferenceDate}
            onChange={(event) => setForm((current) => ({ ...current, conferenceDate: event.target.value }))}
          />
          <span className="text-xs font-normal">First day of the conference; used for newest-first sorting.</span>
        </label>
        <label className="grid gap-1 text-sm font-medium text-muted">
          <span>Display order</span>
          <input type="number" step="1" min="-2147483648" max="2147483647" className={inputClass} value={form.displayOrder} onChange={(event) => setForm((current) => ({ ...current, displayOrder: event.target.value }))} />
          <span className="text-xs font-normal">For conferences on the same date, lower numbers appear first.</span>
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-muted">
          <input type="checkbox" className="h-4 w-4 rounded border-line" checked={form.isVisible} onChange={(event) => setForm((current) => ({ ...current, isVisible: event.target.checked }))} />
          Visible
        </label>
        {form.entryText.trim() ? (
          <div className="min-w-0 md:col-span-2">
            <p className="text-xs font-medium text-muted">Public entry preview</p>
            <p className="mt-1 break-words text-sm leading-7">
              <span className="font-medium text-brand">[{form.presentationType}]</span>{" "}
              {getConferencePayload(form).entry_text}
            </p>
          </div>
        ) : null}
        <div className="flex justify-end gap-2 md:col-span-2">
          <button type="button" onClick={closeForm} className="px-3 py-2 text-sm font-semibold text-muted">Cancel</button>
          <button type="submit" className={buttonClass}>
            {saving ? "Saving..." : editingId ? "Save Conference" : "Add Conference"}
          </button>
        </div>
      </fieldset>
    </form>
  );

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand">Publications</p>
          <h2 className="mt-4 text-3xl font-semibold">Conference management</h2>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-muted">
            Manage international and domestic conference entries for the public Conference page.
          </p>
        </div>
        <button type="button" disabled={saving || loading} className={`inline-flex items-center gap-2 ${buttonClass}`} onClick={() => {
          setEditingId(null);
          setForm(emptyConferenceForm);
          setShowAddForm(true);
          setSuccessMessage("");
          setErrorMessage("");
        }}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Add Conference
        </button>
      </div>
      {successMessage ? <p role="status" className="mt-6 rounded-md bg-brand-soft px-4 py-3 text-sm font-medium text-brand">{successMessage}</p> : null}
      {errorMessage ? <p role="alert" className="mt-6 rounded-md bg-accent-soft px-4 py-3 text-sm font-medium text-accent">{errorMessage}</p> : null}
      <div className="mt-8 grid gap-6">
        {showAddForm ? (
          <section className="portal-card rounded-lg border border-line p-5 shadow-panel">
            <h3 className="mb-4 text-lg font-semibold">Add conference</h3>
            {renderForm()}
          </section>
        ) : null}
        <section aria-label="Conference records" className="portal-card rounded-lg border border-line p-5 shadow-panel">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <label className="relative block">
              <span className="sr-only">Search conferences</span>
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} className={`${inputClass} pl-9`} placeholder="Search conference information or type" />
            </label>
            <select aria-label="Filter conference category" className={inputClass} value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
              <option value="all">All categories</option>
              {conferenceCategories.map((category) => <option key={category}>{category}</option>)}
            </select>
          </div>
          <div className="mt-4 flex items-center justify-between gap-3 text-xs text-muted">
            <span>{loading ? "Loading conferences..." : `${filteredEntries.length} conference records`}</span>
            <button type="button" disabled={saving || loading} onClick={() => void loadEntries()} className="font-semibold text-brand transition hover:text-foreground disabled:opacity-60">Refresh</button>
          </div>
          {!loading && !errorMessage && filteredEntries.length === 0 ? <p className="mt-5 rounded-md border border-dashed border-line p-5 text-sm text-muted">No conferences match the current filters.</p> : null}
          {filteredEntries.length > 0 ? (
            <div className="mt-5 divide-y divide-line rounded-md border border-line bg-white/60">
              {filteredEntries.map((entry) => (
                <div key={entry.id} className="p-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 basis-64">
                      <p className="break-words text-sm leading-7"><span className="font-medium text-brand">[{entry.presentation_type}]</span>{" "}{entry.entry_text}</p>
                      <p className="mt-1 text-xs text-muted">{entry.category} / Conference Date: {entry.conference_date} / Display order: {entry.display_order}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" disabled={saving || loading} onClick={() => void handleToggleVisibility(entry)} className="rounded-md border border-line px-2.5 py-1.5 text-xs font-semibold text-muted transition hover:bg-brand-soft disabled:opacity-60">{entry.is_visible ? "Visible" : "Hidden"}</button>
                      <button type="button" disabled={saving || loading} onClick={() => {
                        setShowAddForm(false);
                        setEditingId(entry.id);
                        setForm(toConferenceForm(entry));
                        setErrorMessage("");
                        setSuccessMessage("");
                      }} className="rounded-md border border-brand/30 bg-brand-soft px-2.5 py-1.5 text-xs font-semibold text-brand transition hover:bg-white disabled:opacity-60">Edit</button>
                      <button type="button" disabled={saving || loading} onClick={() => void handleDelete(entry)} className="rounded-md border border-line px-2.5 py-1.5 text-xs font-semibold text-muted transition hover:border-accent/40 hover:bg-accent-soft hover:text-accent disabled:opacity-60">Delete</button>
                    </div>
                  </div>
                  {editingId === entry.id ? <div className="mt-4">{renderForm()}</div> : null}
                </div>
              ))}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
