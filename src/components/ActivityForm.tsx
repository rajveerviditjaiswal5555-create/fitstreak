import { useEffect, useRef, useState, type FormEvent } from "react";
import { Activity, CalendarDays, Check, ChevronDown, Clock3, Sparkles, X } from "lucide-react";
import { todayKey } from "../lib/dates";
import { validateActivityDraft, type ValidationErrors } from "../lib/fitness";
import { ACTIVITY_TYPES, type Activity as ActivityRecord, type ActivityDraft, type ActivityType } from "../types";

interface ActivityFormProps {
  initial?: ActivityRecord;
  onSave: (draft: ActivityDraft) => void;
  onClose: () => void;
}

const ENERGY_LABELS = ["Low", "Steady", "Okay", "Energized", "Amazing"];

export default function ActivityForm({ initial, onSave, onClose }: ActivityFormProps) {
  const [date, setDate] = useState(initial?.date ?? todayKey());
  const [activity, setActivity] = useState<ActivityType>(initial?.activity ?? "Walking");
  const [minutes, setMinutes] = useState(initial ? String(initial.minutes) : "");
  const [energy, setEnergy] = useState(initial?.energy ?? 4);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLock.current) return;
    const draft = { date, activity, minutes: Number(minutes), energy };
    const validation = validateActivityDraft(draft);
    setErrors(validation);
    if (Object.keys(validation).length) return;

    submitLock.current = true;
    setSubmitting(true);
    onSave(draft);
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="activity-modal" role="dialog" aria-modal="true" aria-labelledby="activity-modal-title">
        <div className="modal-heading">
          <div>
            <div className="eyebrow"><Sparkles size={13} /> YOUR MOVEMENT COUNTS</div>
            <h2 id="activity-modal-title">{initial ? "Edit activity" : "Log an activity"}</h2>
            <p>A little movement goes a long way. Nice work showing up.</p>
          </div>
          <button className="icon-button modal-close" onClick={onClose} aria-label="Close activity form" type="button"><X size={19} /></button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <label className="field">
              <span className="field-label">Date</span>
              <span className="input-with-icon">
                <CalendarDays size={17} />
                <input type="date" required value={date} max={todayKey()} onChange={(event) => setDate(event.target.value)} aria-invalid={Boolean(errors.date)} aria-describedby={errors.date ? "activity-date-error" : undefined} />
              </span>
              {errors.date && <span className="field-error" id="activity-date-error">{errors.date}</span>}
            </label>

            <label className="field">
              <span className="field-label">Activity</span>
              <span className="select-wrap">
                <Activity size={17} />
                <select required value={activity} onChange={(event) => setActivity(event.target.value as ActivityType)} aria-invalid={Boolean(errors.activity)} aria-describedby={errors.activity ? "activity-type-error" : undefined}>
                  {ACTIVITY_TYPES.map((type) => <option key={type}>{type}</option>)}
                </select>
                <ChevronDown size={16} className="select-chevron" />
              </span>
              {errors.activity && <span className="field-error" id="activity-type-error">{errors.activity}</span>}
            </label>
          </div>

          <label className="field">
            <span className="field-label">Active minutes</span>
            <span className="input-with-icon">
              <Clock3 size={17} />
              <input type="number" inputMode="numeric" required min="1" max="1440" step="1" placeholder="e.g. 30" value={minutes} onChange={(event) => setMinutes(event.target.value)} aria-invalid={Boolean(errors.minutes)} aria-describedby={errors.minutes ? "activity-minutes-error" : undefined} />
              <span className="input-suffix">min</span>
            </span>
            {errors.minutes && <span className="field-error" id="activity-minutes-error">{errors.minutes}</span>}
          </label>

          <fieldset className="field energy-field">
            <legend className="field-label">How did you feel after?</legend>
            <div className="energy-options" role="radiogroup" aria-label="Energy after activity" aria-describedby={errors.energy ? "activity-energy-error" : undefined}>
              {ENERGY_LABELS.map((label, index) => {
                const value = index + 1;
                return (
                  <button
                    key={label}
                    className={`energy-option ${energy === value ? "selected" : ""}`}
                    type="button"
                    role="radio"
                    aria-checked={energy === value}
                    onClick={() => setEnergy(value)}
                  >
                    <span className="energy-number">{value}</span>
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
            {errors.energy && <span className="field-error" id="activity-energy-error">{errors.energy}</span>}
          </fieldset>

          <div className="form-footer">
            <span className="form-privacy"><Check size={14} /> Just for you. Saved on this device.</span>
            <div className="form-actions">
              <button className="button button-quiet" type="button" onClick={onClose}>Cancel</button>
              <button className="button button-primary" type="submit" disabled={submitting}>
                {submitting ? "Saving…" : initial ? "Save changes" : "Save activity"}
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
