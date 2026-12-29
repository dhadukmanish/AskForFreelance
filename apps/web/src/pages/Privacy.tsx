/** Public privacy policy (linked from the Microsoft Store listing). Plain English, no login needed. */
export default function Privacy() {
  const H = ({ children }: { children: string }) => <h2 className="mt-6 text-lg font-bold text-slate-900">{children}</h2>;
  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10">
      <div className="mx-auto max-w-3xl rounded-2xl bg-white p-6 shadow-fluent sm:p-10">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-xl font-bold text-white">₹</span>
          <div>
            <h1 className="text-2xl font-bold">AskForFreelance — Privacy Policy</h1>
            <p className="text-sm text-slate-500">By KRIVIAI · Last updated: 29 December 2026</p>
          </div>
        </div>
        <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-slate-700">
          <p>AskForFreelance is a booking, calendar, quotation and payment tracking app for freelancers and small studios (photographers, videographers, decorators, rentals and similar businesses). This policy explains what information the app keeps and how it is used.</p>
          <H>Information we keep</H>
          <p>Account details of the business using the app: business name, owner name, phone, email, address, logo, bank and UPI details that the business chooses to enter. Login details of the business's users (name, username and an encrypted password). Records the business enters: parties (customers) with their name, mobile and city, bookings, event dates and venues, quotations, payments, notes and photos attached to bookings.</p>
          <H>How it is used</H>
          <p>Only to run the app for that business: showing calendars and free dates, making booking confirmations, quotations and ledgers, and preparing WhatsApp messages and PDFs that the business chooses to send. We do not sell data, do not show ads and do not use the data for any other purpose.</p>
          <H>Sharing</H>
          <p>Data is shared only when the business itself sends it, for example a WhatsApp message or PDF to its own customer. When a business connects its own WhatsApp API provider, messages are passed to that provider to be delivered. We do not give data to anyone else unless required by law.</p>
          <H>Storage and security</H>
          <p>Data is stored on secured servers in India over an encrypted (HTTPS) connection, with daily backups. Each business can see only its own data. Passwords are stored encrypted.</p>
          <H>Your choices</H>
          <p>A business can edit or delete its parties, bookings, quotations and photos at any time. To close an account and delete all of its data, contact us at the address below.</p>
          <H>Children</H>
          <p>The app is meant for businesses and is not directed at children under 18.</p>
          <H>Contact</H>
          <p>KRIVIAI · Website: <a className="text-brand-700 underline" href="https://booking.kriviai.in">booking.kriviai.in</a></p>
        </div>
      </div>
    </div>
  );
}
