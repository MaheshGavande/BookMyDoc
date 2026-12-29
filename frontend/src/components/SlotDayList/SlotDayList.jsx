import { useState } from "react";
import { btn, card, ghost } from "../ui";

const dayFormat = new Intl.DateTimeFormat("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});
const timeFormat = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});
export const indiaDateKey = (date) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
};

export default function SlotDayList({ slots, onSelect, disabled = false, emptyMessage = "No upcoming days available." }) {
  const [expandedDate, setExpandedDate] = useState(null);
  const slotsByDate = new Map();
  slots.forEach((slot) => {
    const date = indiaDateKey(new Date(slot.startsAt));
    if (!slotsByDate.has(date)) slotsByDate.set(date, []);
    slotsByDate.get(date).push(slot);
  });
  const days = [...slotsByDate.entries()];

  if (days.length === 0) return <p className="text-sm text-slate-500">{emptyMessage}</p>;

  return (
    <div className="grid items-start gap-3 sm:grid-cols-2">
      {days.map(([date, daySlots]) => {
        const availableSlots = daySlots.filter((slot) => !slot.isBooked && !slot.isUnavailable);
        const expanded = expandedDate === date;
        return (
          <article key={date} className={`${card} space-y-3`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-bold">{dayFormat.format(new Date(`${date}T00:00:00+05:30`))}</h3>
                <p className="text-sm text-slate-600">{availableSlots.length} available time(s)</p>
              </div>
              <button type="button" className={btn} onClick={() => setExpandedDate(expanded ? null : date)}>
                {expanded ? "Hide slots" : "See available slots"}
              </button>
            </div>
            {expanded && (
              <div className="flex flex-wrap gap-2 border-t border-[#D6E4F0] pt-3">
                {availableSlots.length === 0
                  ? <p className="text-sm text-slate-500">No free times on this date.</p>
                  : availableSlots.map((slot) => (
                    <button
                      key={slot._id}
                      type="button"
                      className={ghost}
                      disabled={disabled}
                      onClick={() => onSelect(slot._id)}
                    >
                      {timeFormat.format(new Date(slot.startsAt))}
                    </button>
                  ))}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
