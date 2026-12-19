import { useState } from 'react';
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Send,
  CheckCircle2,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHero from '@/components/common/PageHero';
import { useTemple } from '@/context/TempleContext';
import { submitContactMessage } from '@/services/templeService';
import { normalizeIndianPhone } from '@/utils/formatters';

export default function ContactPage() {
  const { settings, timings } = useTemple();

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const socialLinks = [
    { label: 'Facebook', url: settings?.social_links?.facebook },
    { label: 'Instagram', url: settings?.social_links?.instagram },
    { label: 'YouTube', url: settings?.social_links?.youtube },
    { label: 'WhatsApp', url: settings?.social_links?.whatsapp },
  ].filter((s) => Boolean(s.url));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Please enter your name.');
      return;
    }
    const normalizedPhone = normalizeIndianPhone(mobile);
    if (!normalizedPhone) {
      toast.error('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (message.trim().length < 5) {
      toast.error('Please write a brief message.');
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage({
        name,
        mobile_number: normalizedPhone,
        email,
        subject: subject.trim() || 'General Temple Inquiry',
        message,
      });
      setSubmitted(true);
      setName('');
      setMobile('');
      setEmail('');
      setSubject('');
      setMessage('');
      toast.success('Your message has been sent to the temple office.');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHero
        eyebrow="Reach Out"
        title="Contact Brundavana Vasudevalayam"
        description="Connect with the temple office for Seva inquiries, festival schedules, group visits, or devotee assistance."
        backgroundImage="/images/about-temple.jpg"
      />

      <section className="py-16 bg-[#FFF9ED]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Left Info Column */}
            <div className="lg:col-span-5 space-y-6">
              <div className="temple-card rounded-2xl p-7 space-y-5">
                <h2 className="font-serif text-2xl font-bold text-[#2D1B10]">
                  Temple Office Details
                </h2>

                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/40 text-[#49301D]">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#B88945]">
                      Address
                    </div>
                    <p className="mt-0.5 text-sm text-[#2D1B10]">
                      {settings?.address}
                      {settings?.city_state ? `, ${settings.city_state}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/40 text-[#49301D]">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#B88945]">
                      Phone
                    </div>
                    <p className="mt-0.5 text-sm text-[#2D1B10]">{settings?.phone}</p>
                    {settings?.secondary_phone && (
                      <p className="text-sm text-[#49301D]/80">{settings.secondary_phone}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/40 text-[#49301D]">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#B88945]">
                      Email
                    </div>
                    <p className="mt-0.5 text-sm text-[#2D1B10] break-all">{settings?.email}</p>
                  </div>
                </div>

                {socialLinks.length > 0 && (
                  <div className="pt-4 border-t border-[#D5A34B]/20">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#B88945] mb-2.5">
                      Official Channels
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {socialLinks.map((s) => (
                        <a
                          key={s.label}
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-outline-gold rounded-lg px-3 py-1.5 text-xs inline-flex items-center gap-1"
                        >
                          {s.label}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Timings Card */}
              <div className="rounded-2xl bg-[#2D1B10] text-[#FFF9ED] p-7 border border-[#D5A34B]/35">
                <h3 className="font-serif text-xl font-bold text-[#D5A34B] flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  <span>Daily Temple Timings</span>
                </h3>
                <div className="mt-4 space-y-3 text-sm">
                  {timings.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex justify-between gap-4 pb-2.5 border-b border-[#D5A34B]/15 last:border-0 last:pb-0"
                    >
                      <span className="text-[#FFF9ED]/85">{slot.title}</span>
                      <span className="text-[#D5A34B] font-medium shrink-0">
                        {slot.start_time}
                        {slot.end_time ? ` – ${slot.end_time}` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Contact Form */}
            <div className="lg:col-span-7 space-y-8">
              <div className="temple-card rounded-2xl p-7 sm:p-9">
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#2D1B10]">
                  Send a Message to the Temple Office
                </h2>
                <p className="mt-1.5 text-sm text-[#49301D]/75">
                  All inquiries are securely saved in our temple database for staff follow-up.
                </p>

                {submitted ? (
                  <div className="mt-6 rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center">
                    <CheckCircle2 className="h-10 w-10 text-emerald-700 mx-auto" />
                    <h3 className="mt-3 font-serif text-xl font-bold text-emerald-950">
                      Inquiry Received
                    </h3>
                    <p className="mt-1 text-sm text-emerald-800">
                      Thank you for writing to Brundavana Vasudevalayam. The temple office will
                      respond using your mobile number or email.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="mt-4 btn-outline-gold rounded-xl px-5 py-2 text-xs cursor-pointer"
                    >
                      Send Another Inquiry
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="c-name"
                          className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                        >
                          Your Name *
                        </label>
                        <input
                          id="c-name"
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Full name"
                          className="temple-input"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="c-mobile"
                          className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                        >
                          Mobile Number (+91) *
                        </label>
                        <input
                          id="c-mobile"
                          type="tel"
                          required
                          value={mobile}
                          onChange={(e) => setMobile(e.target.value)}
                          placeholder="10-digit mobile number"
                          className="temple-input"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="c-email"
                          className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                        >
                          Email (Optional)
                        </label>
                        <input
                          id="c-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="your@email.com"
                          className="temple-input"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="c-subject"
                          className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                        >
                          Subject *
                        </label>
                        <input
                          id="c-subject"
                          type="text"
                          required
                          value={subject}
                          onChange={(e) => setSubject(e.target.value)}
                          placeholder="e.g., Seva Inquiry / Group Visit"
                          className="temple-input"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="c-msg"
                        className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                      >
                        Message *
                      </label>
                      <textarea
                        id="c-msg"
                        rows={4}
                        required
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Write your question or request..."
                        className="temple-input"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn-primary-gold rounded-xl px-7 py-3 text-sm inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Sending...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          <span>Send Inquiry</span>
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>

              {/* Google Maps Embed */}
              <div className="rounded-2xl overflow-hidden border border-[#D5A34B]/30 bg-white shadow-sm min-h-[300px] flex items-center justify-center">
                {settings?.google_maps_embed_url ? (
                  <iframe
                    title="Temple Map"
                    src={settings.google_maps_embed_url}
                    className="w-full h-[320px] border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                ) : (
                  <div className="p-8 text-center max-w-md">
                    <MapPin className="h-9 w-9 text-[#B88945] mx-auto" />
                    <h3 className="mt-3 font-serif text-lg font-bold text-[#2D1B10]">
                      Google Maps Location Placeholder
                    </h3>
                    <p className="mt-1.5 text-xs sm:text-sm text-[#49301D]/75">
                      Add the verified temple Google Maps embed link in Admin Portal → Website
                      Content to activate the interactive map.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
