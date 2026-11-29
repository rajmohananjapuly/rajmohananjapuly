export const metadata = { title: "Safety & community rules" };

const rules = [
  ["🤍", "Platonic only", "Book My Friend is for friendship, listening, mentoring and company. Romantic, sexual or escort services are strictly prohibited and lead to a permanent ban and a report to the authorities where required."],
  ["🪪", "Everyone is verified", "Both customers and companions verify a government ID and a selfie before their first booking. Companions with the shield badge have also passed a background check."],
  ["📍", "Public places for in-person", "In-person bookings happen in cafés, parks, malls, events and other public venues. Private residences and hotel rooms are not allowed."],
  ["📱", "Keep it in the app", "Chats and calls stay inside Book My Friend until a booking is confirmed. This protects both sides and lets our safety team help if something goes wrong."],
  ["🆘", "SOS and live location", "During an in-person booking, either side can share live location with a trusted contact and trigger SOS, which alerts our 24×7 team and local emergency services."],
  ["🚫", "Decline anything uncomfortable", "Companions can decline or end a booking for any reason. Customers get a full refund if a companion cancels; companions get paid for the time spent if a customer breaks the rules."],
  ["💬", "Not a replacement for therapy", "Our listeners are caring humans, not licensed professionals. If you're in crisis, please call a helpline. In India: Tele-MANAS 14416 or iCall 9152987821."],
];

export default function SafetyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <span className="chip chip-active">Trust &amp; safety</span>
      <h1 className="mt-3 text-3xl font-bold">Rules that keep everyone safe</h1>
      <p className="mt-2 text-muted">Human connection only works with trust. These rules apply to every customer and every companion, every time.</p>
      <ul className="mt-8 space-y-4">
        {rules.map(([icon, title, body]) => (
          <li key={title} className="card flex gap-4 p-5">
            <span className="text-2xl">{icon}</span>
            <div>
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-muted">{body}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
        In an emergency, always call <strong>112</strong> first.
      </p>
    </div>
  );
}
