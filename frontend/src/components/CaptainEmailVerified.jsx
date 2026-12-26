import { ArrowRight, Mail, Check } from "lucide-react";
import "./CaptainEmailVerified.css";

export default function CaptainEmailVerified({ email, onContinue, signIn = false }) {
  return (
    <main className="captain-auth captain-email-verified" aria-labelledby="captain-email-verified-title">
      <div className="captain-email-verified__inner">
        <div className="captain-email-verified__content">
          <svg className="captain-email-verified__art" viewBox="0 0 248 174" aria-hidden="true">
            <rect x="10" y="89" width="228" height="68" rx="34" fill="#fff5d9" />
            <path d="M124 38c9 0 15 11 24 12l15 1c10 1 14 8 15 18l2 14c2 9 15 15 15 24s-13 15-15 24l-2 14c-1 10-5 17-15 18l-15 1c-9 1-15 12-24 12s-15-11-24-12l-15-1c-10-1-14-8-15-18l-2-14c-2-9-15-15-15-24s13-15 15-24l2-14c1-10 5-17 15-18l15-1c9-1 15-12 24-12Z" fill="#ffc000" transform="translate(9 6) scale(.93 .91)" />
            <path d="m97 111 18 18 38-40" fill="none" stroke="#fff" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="m174 35 7-21m7 29 19-19m-14 31 22-6" fill="none" stroke="#ffc000" strokeWidth="6" strokeLinecap="round"/>
          </svg>
          <h1 id="captain-email-verified-title">{signIn ? "OTP Verified" : "Email Verified"}<br/>Successfully!</h1>
          <p>{signIn ? "Your sign-in has been verified." : "Your email has been verified."}</p>
          <div className="captain-email-verified__address">
            <span className="captain-email-verified__mail"><Mail size={24} strokeWidth={1.9} aria-hidden="true" /></span>
            <span className="captain-email-verified__email">{email}</span>
            <span className="captain-email-verified__check" aria-label="Verified"><Check size={12} strokeWidth={3} aria-hidden="true" /></span>
          </div>
        </div>
        <button type="button" onClick={onContinue} className="captain-email-verified__continue">Continue <ArrowRight size={24} strokeWidth={2.4} aria-hidden="true" /></button>
      </div>
    </main>
  );
}
