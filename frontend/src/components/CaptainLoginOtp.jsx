import { ArrowLeft, ArrowRight, Mail, RefreshCw, ShieldCheck } from "lucide-react";
import { validOtp } from "../utils/driverRegistrationValidation";
import "./CaptainLoginOtp.css";

export default function CaptainLoginOtp({ email, otp, onOtpChange, onVerify, onResend, onChangeEmail, onCreateAccount, loading, resendTimer, reviewAccess, error }) {
  const canVerify = !loading && validOtp(otp);
  return <main className="captain-auth captain-auth--signin captain-login-otp" aria-labelledby="captain-login-otp-title">
    <div className="captain-auth__inner">
      <header className="captain-auth__header">
        <button type="button" className="captain-auth__back" aria-label="Go back to email" disabled={loading} onClick={onChangeEmail}><ArrowLeft size={26} strokeWidth={2} /></button>
        <img className="captain-auth__signin-logo" src="/onboarding/ASAN_Captain_Logo_Final.png" alt="ASAN Rides Captain" width={2169} height={725} />
      </header>
      <form noValidate className="captain-auth__form" onSubmit={e => { e.preventDefault(); if(canVerify) onVerify(); }}>
        <section className="captain-auth__content">
          <svg className="captain-login-otp__art" viewBox="0 0 240 148" fill="none" aria-hidden="true">
            <circle cx="120" cy="71" r="62" fill="#FFF3C7"/>
            <circle cx="120" cy="71" r="71" stroke="#F3D67B" strokeWidth="1.5" strokeDasharray="3 7"/>
            <rect x="47" y="39" width="146" height="88" rx="17" fill="#FFDE64" stroke="#E5AD00" strokeWidth="3"/>
            <path d="M48 47 109 87a20 20 0 0 0 22 0l61-40" stroke="#D9A301" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
            <rect x="80" y="23" width="80" height="52" rx="10" fill="white" stroke="#E5AD00" strokeWidth="2.5"/>
            <circle cx="100" cy="49" r="4" fill="#CB9900"/><circle cx="120" cy="49" r="4" fill="#CB9900"/><circle cx="140" cy="49" r="4" fill="#CB9900"/>
            <circle cx="185" cy="115" r="24" fill="#FFC400" stroke="#FFF" strokeWidth="4"/>
            <path d="M185 101l12 5v9c0 7-5 12-12 15-7-3-12-8-12-15v-9l12-5Z" stroke="#302500" strokeWidth="2.2"/>
            <path d="m180 115 4 4 7-8" stroke="#302500" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M30 55v12m-6-6h12M208 21v14m-7-7h14" stroke="#FFC400" strokeWidth="3" strokeLinecap="round"/>
          </svg>
          <div className="captain-auth__copy">
            <h1 id="captain-login-otp-title">{reviewAccess ? "Enter Your Review Code" : "Verify Your Email"}</h1>
            <p>{reviewAccess ? "Use the reusable 6-digit code provided in Play Console for this account." : "Enter the 6-digit OTP sent to your registered email."}</p>
          </div>
          <div className="captain-login-otp__address">
            <Mail size={21} strokeWidth={1.8} aria-hidden="true"/>
            <span>{email}</span>
            <button type="button" disabled={loading} onClick={onChangeEmail}>Change</button>
          </div>
          <div className="captain-login-otp__field">
            <label htmlFor="captain-signin-otp">6-digit OTP</label>
            <input id="captain-signin-otp" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" value={otp} onChange={e=>onOtpChange(e.target.value.replace(/\D/g,"").slice(0,6))} disabled={loading} aria-invalid={Boolean(error)} aria-describedby={error ? "captain-login-otp-error" : undefined} className="captain-auth__otp-input" />
            {error && <p id="captain-login-otp-error" role="alert" className="captain-auth__error">{error}</p>}
          </div>
          <p className="captain-login-otp__secure"><ShieldCheck size={15} aria-hidden="true"/> Your sign-in is protected with secure verification.</p>
          <button type="button" disabled={loading || resendTimer > 0} onClick={onResend} className="captain-auth__resend"><RefreshCw size={15} aria-hidden="true"/>{resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend OTP"}</button>
        </section>
        <footer className="captain-auth__footer">
          <button type="submit" disabled={!canVerify} className="captain-auth__submit">{loading ? "Verifying..." : "Verify & Sign In"}<ArrowRight size={23} strokeWidth={2.25} aria-hidden="true"/></button>
          <p className="captain-auth__switch">New to ASAN Rides? <button type="button" disabled={loading} onClick={onCreateAccount}>Create account</button></p>
        </footer>
      </form>
    </div>
  </main>;
}
