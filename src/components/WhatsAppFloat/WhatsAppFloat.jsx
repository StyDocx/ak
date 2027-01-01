import React from 'react';
import { MessageCircle } from 'lucide-react';
import { siteContent } from '../../config/siteContent';
import './WhatsAppFloat.css';

export default function WhatsAppFloat() {
  const url = `${siteContent.brand.whatsappUrl}?text=${encodeURIComponent(
    'Hello AK — The Gamechanger team, I would like to connect regarding business coaching / booking a call.'
  )}`;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="wa-float"
      aria-label="Chat on WhatsApp"
    >
      <span className="wa-float__icon" aria-hidden="true">
        <MessageCircle size={20} strokeWidth={2.2} />
      </span>
      <span className="wa-float__label">WhatsApp</span>
    </a>
  );
}
