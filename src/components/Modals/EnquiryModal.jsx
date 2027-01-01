import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Copy, MessageCircle, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { siteContent } from '../../config/siteContent';
import { submitPublicBooking } from '../../admin/api';
import './Modals.css';

const initialValues = {
  fullName: '',
  mobile: '',
  email: '',
  businessName: '',
  businessType: '',
  businessArea: '',
  monthlyTurnover: '',
};

function validateForm(values) {
  const errs = {};
  if (!values.fullName.trim() || values.fullName.trim().length < 2) {
    errs.fullName = 'Please enter your full name.';
  }
  const digits = values.mobile.replace(/\D/g, '');
  if (!values.mobile.trim() || digits.length < 8 || digits.length > 15) {
    errs.mobile = 'Please enter a valid mobile number.';
  }
  if (!values.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())) {
    errs.email = 'Please enter a valid email address.';
  }
  if (!values.businessName.trim()) {
    errs.businessName = 'Please enter your business name.';
  }
  if (!values.businessType) {
    errs.businessType = 'Please select type of business.';
  }
  if (!values.businessArea.trim()) {
    errs.businessArea = 'Please enter your business area.';
  }
  if (!values.monthlyTurnover) {
    errs.monthlyTurnover = 'Please select monthly turnover.';
  }
  return errs;
}

export default function EnquiryModal({ open, context, onClose }) {
  const queryClient = useQueryClient();
  const { enquiryForm, brand } = siteContent;
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookingId, setBookingId] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      setSubmitted(false);
      setSubmitError('');
      setErrors({});
      setCopied(false);
    }
  }, [open, context]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const formatLeadSummary = () =>
    [
      `Lead for ${brand.name}`,
      `Enquiry Source: ${context || 'Book a Call'}`,
      `Full Name: ${values.fullName.trim()}`,
      `Mobile Number: ${values.mobile.trim()}`,
      `Email: ${values.email.trim()}`,
      `Business Name: ${values.businessName.trim()}`,
      `Type of Business: ${values.businessType}`,
      `Business Area: ${values.businessArea.trim()}`,
      `Monthly Turnover: ${values.monthlyTurnover}`,
    ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatLeadSummary());
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validateForm(values);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      const saved = await submitPublicBooking({
        ...values,
        serviceBooked: context || 'Book a Call',
        source: context || 'Book a Call',
      });
      setBookingId(saved.refCode || saved.bookingId);
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });

      if (enquiryForm.endpoint) {
        fetch(enquiryForm.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            ...values,
            bookingId: saved.refCode || saved.bookingId,
            enquiryContext: context || 'Book a Call',
            submittedAt: new Date().toISOString(),
          }),
        }).catch(() => {});
      }
      setSubmitted(true);
    } catch (err) {
      setSubmitError(
        err?.message || 'Unable to submit your enquiry right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setValues(initialValues);
    setSubmitted(false);
    setErrors({});
    onClose?.();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="enquiry-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleResetAndClose();
          }}
        >
          <motion.div
            className="modal-card modal-card--enquiry"
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Gold Header Bar matching Wireframe Spec */}
            <div className="modal-card__gold-bar">
              <h2 id="enquiry-modal-title" className="modal-card__gold-title">
                {enquiryForm.title}
              </h2>
              <button
                type="button"
                className="modal-card__close"
                onClick={handleResetAndClose}
                aria-label="Close enquiry form"
              >
                <X size={20} strokeWidth={2.2} />
              </button>
            </div>

            <div className="modal-card__body">
              {context && (
                <div className="enquiry-context-bar">
                  <span className="enquiry-context-bar__label">Enquiry For:</span>
                  <span className="enquiry-context-bar__value">{context}</span>
                </div>
              )}

              {submitted ? (
                <div className="enquiry-success">
                  <span className="enquiry-success__icon" aria-hidden="true">
                    <CheckCircle2 size={42} strokeWidth={1.8} />
                  </span>
                  <h3 className="enquiry-success__title">Enquiry Submitted Successfully</h3>
                  <p className="enquiry-success__text">
                    Thank you, <strong>{values.fullName}</strong>. Your enquiry for{' '}
                    <strong>{context || 'Book a Call'}</strong> has been recorded
                    {bookingId ? (
                      <>
                        {' '}
                        (Ref: <strong>{bookingId}</strong>)
                      </>
                    ) : null}
                    . Our team will reach out to you shortly.
                  </p>

                  <div className="enquiry-success__actions">
                    <a
                      href={`${brand.whatsappUrl}?text=${encodeURIComponent(
                        `${formatLeadSummary()}${bookingId ? `\nBooking Ref: ${bookingId}` : ''}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="modal-gold-btn"
                    >
                      <MessageCircle size={15} strokeWidth={2.2} />
                      <span>Continue on WhatsApp</span>
                    </a>
                    <button type="button" className="modal-copy-btn" onClick={handleCopy}>
                      <Copy size={14} strokeWidth={2} />
                      <span>{copied ? 'Details Copied' : 'Copy Enquiry Summary'}</span>
                    </button>
                    <button type="button" className="modal-copy-btn" onClick={handleResetAndClose}>
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <form className="enquiry-form" onSubmit={handleSubmit} noValidate>
                  <div className="enquiry-field">
                    <input
                      type="text"
                      name="fullName"
                      value={values.fullName}
                      onChange={handleChange}
                      placeholder="Full Name"
                      autoComplete="name"
                      className={`enquiry-input ${errors.fullName ? 'enquiry-input--err' : ''}`}
                      aria-label="Full Name"
                    />
                    {errors.fullName && <span className="enquiry-err">{errors.fullName}</span>}
                  </div>

                  <div className="enquiry-field">
                    <input
                      type="tel"
                      name="mobile"
                      value={values.mobile}
                      onChange={handleChange}
                      placeholder="Mobile Number"
                      autoComplete="tel"
                      className={`enquiry-input ${errors.mobile ? 'enquiry-input--err' : ''}`}
                      aria-label="Mobile Number"
                    />
                    {errors.mobile && <span className="enquiry-err">{errors.mobile}</span>}
                  </div>

                  <div className="enquiry-field">
                    <input
                      type="email"
                      name="email"
                      value={values.email}
                      onChange={handleChange}
                      placeholder="Email"
                      autoComplete="email"
                      className={`enquiry-input ${errors.email ? 'enquiry-input--err' : ''}`}
                      aria-label="Email"
                    />
                    {errors.email && <span className="enquiry-err">{errors.email}</span>}
                  </div>

                  <div className="enquiry-field">
                    <input
                      type="text"
                      name="businessName"
                      value={values.businessName}
                      onChange={handleChange}
                      placeholder="Business Name"
                      autoComplete="organization"
                      className={`enquiry-input ${errors.businessName ? 'enquiry-input--err' : ''}`}
                      aria-label="Business Name"
                    />
                    {errors.businessName && (
                      <span className="enquiry-err">{errors.businessName}</span>
                    )}
                  </div>

                  <div className="enquiry-field">
                    <select
                      name="businessType"
                      value={values.businessType}
                      onChange={handleChange}
                      className={`enquiry-input enquiry-select ${
                        !values.businessType ? 'enquiry-select--placeholder' : ''
                      } ${errors.businessType ? 'enquiry-input--err' : ''}`}
                      aria-label="Type of Business"
                    >
                      <option value="">Type of Business</option>
                      {enquiryForm.businessTypes.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    {errors.businessType && (
                      <span className="enquiry-err">{errors.businessType}</span>
                    )}
                  </div>

                  <div className="enquiry-field">
                    <input
                      type="text"
                      name="businessArea"
                      value={values.businessArea}
                      onChange={handleChange}
                      placeholder="Business Area (City / Location)"
                      autoComplete="address-level2"
                      className={`enquiry-input ${errors.businessArea ? 'enquiry-input--err' : ''}`}
                      aria-label="Business Area"
                    />
                    {errors.businessArea && (
                      <span className="enquiry-err">{errors.businessArea}</span>
                    )}
                  </div>

                  <div className="enquiry-field">
                    <select
                      name="monthlyTurnover"
                      value={values.monthlyTurnover}
                      onChange={handleChange}
                      className={`enquiry-input enquiry-select ${
                        !values.monthlyTurnover ? 'enquiry-select--placeholder' : ''
                      } ${errors.monthlyTurnover ? 'enquiry-input--err' : ''}`}
                      aria-label="Monthly Turnover"
                    >
                      <option value="">Monthly Turnover</option>
                      {enquiryForm.monthlyTurnovers.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    {errors.monthlyTurnover && (
                      <span className="enquiry-err">{errors.monthlyTurnover}</span>
                    )}
                  </div>

                  {submitError && <span className="enquiry-err">{submitError}</span>}

                  <button type="submit" className="modal-gold-btn" disabled={submitting}>
                    {submitting ? 'Submitting...' : enquiryForm.submitLabel}
                  </button>

                  <div className="enquiry-crm-note">
                    <CheckCircle2 size={15} strokeWidth={2.2} />
                    <span>{enquiryForm.crmBadge}</span>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

