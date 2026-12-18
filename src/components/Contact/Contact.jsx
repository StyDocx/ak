import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowRight, CheckCircle2, Copy, Mail } from 'lucide-react';
import { siteContent } from '../../config/siteContent';
import './Contact.css';

const easeLuxury = [0.22, 1, 0.36, 1];

const initialForm = {
  fullName: '',
  email: '',
  phone: '',
  company: '',
  interest: siteContent.contact.interestOptions[0],
  message: '',
};

function validate(values) {
  const errs = {};
  if (!values.fullName.trim() || values.fullName.trim().length < 2) {
    errs.fullName = 'Please enter your full name.';
  }
  if (!values.email.trim()) {
    errs.email = 'Please enter your email address.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())) {
    errs.email = 'Please enter a valid email address.';
  }
  const digits = values.phone.replace(/\D/g, '');
  if (!values.phone.trim()) {
    errs.phone = 'Please enter your phone number.';
  } else if (digits.length < 7 || digits.length > 15) {
    errs.phone = 'Please enter a valid phone number.';
  }
  if (!values.company.trim()) {
    errs.company = 'Please enter your company or business name.';
  }
  if (!values.message.trim() || values.message.trim().length < 15) {
    errs.message = 'Please share a brief note (at least 15 characters).';
  }
  return errs;
}

export default function Contact({ selectedInterest }) {
  const { contact, brand } = siteContent;
  const [formData, setFormData] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: 'idle', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (selectedInterest && contact.interestOptions.includes(selectedInterest)) {
      setFormData((prev) => ({ ...prev, interest: selectedInterest }));
    }
  }, [selectedInterest, contact.interestOptions]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (status.type !== 'idle') {
      setStatus({ type: 'idle', message: '' });
      setCopied(false);
    }
  };

  const formatEnquiry = () =>
    [
      `Enquiry for ${brand.name}`,
      `Name: ${formData.fullName.trim()}`,
      `Email: ${formData.email.trim()}`,
      `Phone: ${formData.phone.trim()}`,
      `Company: ${formData.company.trim()}`,
      `Interest: ${formData.interest}`,
      `Message: ${formData.message.trim()}`,
    ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatEnquiry());
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errs = validate(formData);
    setErrors(errs);

    if (Object.keys(errs).length > 0) {
      setStatus({
        type: 'error',
        message: 'Please review the highlighted fields below.',
      });
      return;
    }

    if (!contact.endpoint) {
      setStatus({
        type: 'unconfigured',
        message:
          'Your enquiry has been validated, however automated delivery is not yet connected. Your message was not transmitted — copy your formatted enquiry below.',
      });
      return;
    }

    setSubmitting(true);
    setStatus({ type: 'idle', message: '' });

    try {
      const res = await fetch(contact.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(formData),
      });
      if (!res.ok) throw new Error(`Submission failed (${res.status}).`);
      setStatus({
        type: 'success',
        message: 'Your enquiry has been received. Our team will respond personally.',
      });
      setFormData({
        ...initialForm,
        interest: selectedInterest || initialForm.interest,
      });
    } catch (err) {
      setStatus({
        type: 'error',
        message: err?.message || 'Unable to deliver your enquiry at this moment. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="contact-spread" aria-labelledby="contact-heading">
      <div className="wrap contact-spread__grid">
        {/* Left Editorial Column */}
        <motion.div
          className="contact-spread__lead"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9, ease: easeLuxury }}
        >
          <span className="eyebrow">{contact.eyebrow}</span>

          <h2 id="contact-heading" className="contact-spread__heading display-title">
            {contact.headlinePrefix}
            <span className="gold-italic">{contact.headlineAccent}</span>
          </h2>

          <p className="contact-spread__desc">{contact.description}</p>

          <div className="contact-spread__meta">
            {contact.email && (
              <div className="contact-spread__meta-row">
                <span className="contact-spread__meta-label">Email</span>
                <a href={`mailto:${contact.email}`} className="contact-spread__meta-val">
                  {contact.email}
                </a>
              </div>
            )}

            {contact.phone && (
              <div className="contact-spread__meta-row">
                <span className="contact-spread__meta-label">Telephone</span>
                <a
                  href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                  className="contact-spread__meta-val"
                >
                  {contact.phone}
                </a>
              </div>
            )}

            <div className="contact-spread__meta-row">
              <span className="contact-spread__meta-label">Presence</span>
              <span className="contact-spread__meta-val">{contact.location}</span>
            </div>
          </div>

          {contact.socials.length > 0 && (
            <div className="contact-spread__socials">
              {contact.socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-spread__social"
                >
                  {s.label}
                </a>
              ))}
            </div>
          )}

          <p className="contact-spread__philosophy">{brand.philosophy}</p>
        </motion.div>

        {/* Right Unboxed Architectural Underline Form */}
        <motion.form
          className="contact-spread__form"
          onSubmit={handleSubmit}
          noValidate
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9, delay: 0.1, ease: easeLuxury }}
        >
          <div className="contact-spread__row">
            <div className="line-field">
              <label htmlFor="c-fullName" className="line-field__label">
                Full Name
              </label>
              <input
                id="c-fullName"
                name="fullName"
                type="text"
                autoComplete="name"
                value={formData.fullName}
                onChange={handleChange}
                placeholder="Your full name"
                className={`line-field__input ${errors.fullName ? 'line-field__input--err' : ''}`}
                aria-invalid={Boolean(errors.fullName)}
              />
              {errors.fullName && (
                <span className="line-field__error" role="alert">
                  {errors.fullName}
                </span>
              )}
            </div>

            <div className="line-field">
              <label htmlFor="c-email" className="line-field__label">
                Email Address
              </label>
              <input
                id="c-email"
                name="email"
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="name@company.com"
                className={`line-field__input ${errors.email ? 'line-field__input--err' : ''}`}
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && (
                <span className="line-field__error" role="alert">
                  {errors.email}
                </span>
              )}
            </div>
          </div>

          <div className="contact-spread__row">
            <div className="line-field">
              <label htmlFor="c-phone" className="line-field__label">
                Phone Number
              </label>
              <input
                id="c-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+91 00000 00000"
                className={`line-field__input ${errors.phone ? 'line-field__input--err' : ''}`}
                aria-invalid={Boolean(errors.phone)}
              />
              {errors.phone && (
                <span className="line-field__error" role="alert">
                  {errors.phone}
                </span>
              )}
            </div>

            <div className="line-field">
              <label htmlFor="c-company" className="line-field__label">
                Company / Business
              </label>
              <input
                id="c-company"
                name="company"
                type="text"
                autoComplete="organization"
                value={formData.company}
                onChange={handleChange}
                placeholder="Your enterprise"
                className={`line-field__input ${errors.company ? 'line-field__input--err' : ''}`}
                aria-invalid={Boolean(errors.company)}
              />
              {errors.company && (
                <span className="line-field__error" role="alert">
                  {errors.company}
                </span>
              )}
            </div>
          </div>

          <div className="line-field">
            <label htmlFor="c-interest" className="line-field__label">
              Area of Interest
            </label>
            <select
              id="c-interest"
              name="interest"
              value={formData.interest}
              onChange={handleChange}
              className="line-field__input line-field__select"
            >
              {contact.interestOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="line-field">
            <label htmlFor="c-message" className="line-field__label">
              Your Vision &amp; Enquiry
            </label>
            <textarea
              id="c-message"
              name="message"
              rows="4"
              value={formData.message}
              onChange={handleChange}
              placeholder="Tell us about your business goals, expansion stage, or programme interest..."
              className={`line-field__input line-field__textarea ${
                errors.message ? 'line-field__input--err' : ''
              }`}
              aria-invalid={Boolean(errors.message)}
            />
            {errors.message && (
              <span className="line-field__error" role="alert">
                {errors.message}
              </span>
            )}
          </div>

          {status.type !== 'idle' && (
            <div className="contact-spread__notice" role="status" aria-live="polite">
              <div className="contact-spread__notice-row">
                {status.type === 'success' ? (
                  <CheckCircle2 size={17} strokeWidth={1.4} />
                ) : (
                  <AlertCircle size={17} strokeWidth={1.4} />
                )}
                <p>{status.message}</p>
              </div>

              {status.type === 'unconfigured' && (
                <div className="contact-spread__notice-actions">
                  <button type="button" className="contact-spread__copy" onClick={handleCopy}>
                    <Copy size={13} strokeWidth={1.5} />
                    <span>{copied ? 'Enquiry Copied' : 'Copy Formatted Enquiry'}</span>
                  </button>
                  {contact.email && (
                    <a
                      href={`mailto:${contact.email}?subject=${encodeURIComponent(
                        `Enquiry: ${formData.interest}`
                      )}&body=${encodeURIComponent(formatEnquiry())}`}
                      className="contact-spread__copy"
                    >
                      <Mail size={13} strokeWidth={1.5} />
                      <span>Open Email Client</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="contact-spread__submit-row">
            <button type="submit" className="action-solid" disabled={submitting}>
              <span>{submitting ? 'Sending Enquiry...' : 'Send Enquiry'}</span>
              <ArrowRight size={14} strokeWidth={1.4} className="arrow-icon" />
            </button>
          </div>
        </motion.form>
      </div>
    </section>
  );
}
