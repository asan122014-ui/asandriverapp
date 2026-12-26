import { useState } from "react";
import { ArrowLeft, ArrowRight, IdCard, Mail, Phone, ShieldCheck, UserRound } from "lucide-react";
import "./CaptainAuthFirstStep.css";
import CaptainLegalConsent from "./CaptainLegalConsent";

function AuthIllustration({ signup }) {
  return (
    <div aria-hidden="true" className="captain-auth__illustration">
      <div className="captain-auth__halo" />
      {signup ? <IdCard className="captain-auth__hero-icon" strokeWidth={1.7} /> :
        <Mail className="captain-auth__hero-icon" strokeWidth={1.75} />}
      <span className="captain-auth__rays"><i /><i /><i /></span>
    </div>
  );
}

function AuthField({ icon: Icon, label, prefix, error, showError, ...inputProps }) {
  const [touched, setTouched] = useState(false);
  const visibleError = Boolean(error && (touched || showError));
  const id = inputProps.id;
  return <div className="captain-auth__field-wrap">
    <label className={"captain-auth__field" + (visibleError ? " captain-auth__field--invalid" : "")} htmlFor={id}>
      <Icon size={22} strokeWidth={1.7} aria-hidden="true" />
      {prefix && <span className="captain-auth__prefix" aria-hidden="true">{prefix}</span>}
      <input {...inputProps} aria-label={label} aria-invalid={visibleError} aria-describedby={visibleError ? id + "-error" : undefined} onBlur={() => setTouched(true)} />
    </label>
    {visibleError && <p className="captain-auth__error" id={id + "-error"} role="alert">{error}</p>}
  </div>;
}

export default function CaptainAuthFirstStep({
  signup, loading, loginEmail, setLoginEmail, canSendOtp, onSendOtp, name, setName,
  phone, setPhone, email, setEmail, errors, attempted, serverError, onContinue, onSwitch, onBack, accepted, onAcceptAgreement, agreementError
}) {
  return <main className={"captain-auth " + (signup ? "captain-auth--signup" : "captain-auth--signin")}>
    <div className="captain-auth__inner">
      <header className="captain-auth__header">
        {signup ? <button type="button" className="captain-auth__back" aria-label="Go back" disabled={loading} onClick={onBack}><ArrowLeft size={26} strokeWidth={2} /></button> : <span aria-hidden="true" />}
        <img className="captain-auth__signin-logo" src="/onboarding/ASAN_Captain_Logo_Final.png" alt="ASAN Rides Captain" width={2169} height={725} />
        {signup && <div className="captain-auth__progress">
          <p>Step 1 of 7</p>
          <div aria-label="Registration step 1 of 7" className="captain-auth__segments">{Array.from({length:7},(_,i)=><span key={i} className={i===0?"is-current":""}/>)}</div>
        </div>}
      </header>
      <form className="captain-auth__form" noValidate onSubmit={(event) => { event.preventDefault(); if(!loading && accepted) signup ? onContinue() : canSendOtp && onSendOtp(); }}>
        <section className="captain-auth__content">
          {!signup && <div className="captain-auth__email-art" aria-hidden="true">
          <svg viewBox="0 0 254 160" fill="none">
            <defs>
              <linearGradient id="captainEnvelope" x1="56" y1="62" x2="193" y2="137" gradientUnits="userSpaceOnUse"><stop stopColor="#FFF4BF"/><stop offset="1" stopColor="#FFD400"/></linearGradient>
              <linearGradient id="captainPaper" x1="100" y1="15" x2="160" y2="110" gradientUnits="userSpaceOnUse"><stop stopColor="#FFFFFF"/><stop offset="1" stopColor="#FFF9E6"/></linearGradient>
            </defs>
            <ellipse cx="127" cy="136" rx="97" ry="14" fill="#F7E9BC" opacity=".46"/>
            <circle cx="127" cy="79" r="67" fill="#FFF4CD"/>
            <circle cx="127" cy="79" r="79" stroke="#F5DA81" strokeWidth="1.4" strokeDasharray="3 7"/>
            <rect x="87" y="23" width="79" height="96" rx="10" fill="url(#captainPaper)" stroke="#F0BD23" strokeWidth="2.4" transform="rotate(-8 126 71)"/>
            <path d="M106 46h36M106 57h26" stroke="#D7B44D" strokeWidth="3.2" strokeLinecap="round" transform="rotate(-8 126 71)"/>
            <path d="M64 73 126 35l64 38v53a10 10 0 0 1-10 10H74a10 10 0 0 1-10-10V73Z" fill="url(#captainEnvelope)" stroke="#D9A900" strokeWidth="2.7" strokeLinejoin="round"/>
            <rect x="92" y="17" width="74" height="90" rx="10" fill="url(#captainPaper)" stroke="#E3B31B" strokeWidth="2.5" transform="rotate(7 129 62)"/>
            <path d="M112 36h35M112 46h25" stroke="#D7B44D" strokeWidth="3" strokeLinecap="round" transform="rotate(7 129 62)"/>
            <circle cx="111" cy="64" r="3.6" fill="#E6AF00"/><circle cx="123" cy="65" r="3.6" fill="#E6AF00"/><circle cx="135" cy="66" r="3.6" fill="#E6AF00"/>
            <path d="M65 74 121 112a10 10 0 0 0 12 0l56-38v52a10 10 0 0 1-10 10H75a10 10 0 0 1-10-10V74Z" fill="url(#captainEnvelope)" stroke="#D9A900" strokeWidth="2.7" strokeLinejoin="round"/>
            <path d="m68 129 43-36m75 36-43-36" stroke="#F5BD0B" strokeWidth="2" strokeLinecap="round"/>
            <circle cx="184" cy="116" r="24" fill="#FFCA08" stroke="white" strokeWidth="4"/>
            <path d="m174 116 7 7 13-14" stroke="#302500" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M36 51v14m-7-7h14M211 28v14m-7-7h14" stroke="#F8CA31" strokeWidth="2.8" strokeLinecap="round"/>
            <circle cx="42" cy="102" r="4" fill="#F8D76A"/><circle cx="216" cy="74" r="3.5" fill="#F8D76A"/>
          </svg>
        </div>}
          <div className="captain-auth__copy">
            <h1>{signup ? "Enter Your Details" : "Enter Your Email"}</h1>
            <p>{signup ? "Provide your basic details to get started with ASAN RIDES." : "We'll send a verification code to your email."}</p>
          </div>
          {signup && <div className="captain-auth__details-art" aria-hidden="true">
            <svg viewBox="0 0 254 144" fill="none">
              <defs><linearGradient id="captainBadge" x1="65" y1="40" x2="191" y2="122" gradientUnits="userSpaceOnUse"><stop stopColor="#FFFFFF"/><stop offset="1" stopColor="#FFF5D1"/></linearGradient></defs>
              <ellipse cx="127" cy="126" rx="94" ry="11" fill="#F7E9BC" opacity=".46"/>
              <circle cx="126" cy="69" r="58" fill="#FFF4CD"/>
              <circle cx="126" cy="69" r="67" stroke="#F5DA81" strokeWidth="1.5" strokeDasharray="3 7"/>
              <path d="M105 42V31a22 22 0 0 1 44 0v11" stroke="#E0AF00" strokeWidth="6" strokeLinecap="round"/>
              <rect x="63" y="36" width="128" height="86" rx="14" fill="url(#captainBadge)" stroke="#E0AF00" strokeWidth="3.3"/>
              <rect x="75" y="49" width="45" height="59" rx="9" fill="#FFE690"/>
              <circle cx="97.5" cy="69" r="10.5" fill="#F5BD00"/>
              <path d="M79 96a18.5 17 0 0 1 37 0v6H79v-6Z" fill="#F5BD00"/>
              <path d="M134 61h41M134 73h33M134 86h38M134 98h22" stroke="#D7AD33" strokeWidth="4" strokeLinecap="round"/>
              <circle cx="188" cy="109" r="23" fill="#FFCA08" stroke="white" strokeWidth="4"/>
              <path d="m178 109 7 7 13-14" stroke="#302500" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M35 42v14m-7-7h14M214 21v14m-7-7h14" stroke="#F8CA31" strokeWidth="2.8" strokeLinecap="round"/>
              <circle cx="42" cy="96" r="4" fill="#F8D76A"/><circle cx="222" cy="68" r="3.5" fill="#F8D76A"/>
            </svg>
          </div>}
          <div className="captain-auth__fields">
            {!signup && <label className="captain-auth__email-label" htmlFor="captain-signin-email">Registered email</label>}
            {signup ? <>
              <AuthField key="name" id="captain-signup-name" icon={UserRound} label="Full name" placeholder="Full Name" autoComplete="name" value={name} onChange={e=>setName(e.target.value)} error={errors.name} showError={attempted} maxLength={100} />
              <AuthField key="phone" id="captain-signup-phone" icon={Phone} label="Contact number" prefix="+91" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="Enter contact number" value={phone} onChange={e=>setPhone(e.target.value.replace(/\D/g,"").slice(0,10))} error={errors.phone} showError={attempted} />
              <AuthField key="email" id="captain-signup-email" icon={Mail} label="Email address" type="email" autoComplete="email" placeholder="Enter email address" value={email} onChange={e=>setEmail(e.target.value)} error={errors.email} showError={attempted} maxLength={254} />
            </> : <AuthField key="signin-email" id="captain-signin-email" icon={Mail} label="Registered email address" type="email" autoComplete="email" placeholder="Enter email address" value={loginEmail} onChange={e=>setLoginEmail(e.target.value)} maxLength={254} />}
            {!signup && <p className="captain-auth__secure"><ShieldCheck size={15} aria-hidden="true" />Secure sign-in with a one-time code.</p>} 
            {!signup && <CaptainLegalConsent accepted={accepted} onAccept={onAcceptAgreement} error={agreementError} loading={loading}/>}
            {signup && serverError && <p className="captain-auth__error" role="alert">{serverError}</p>}
          </div>
        </section>
        <footer className="captain-auth__footer">
          <p className="captain-auth__switch">{signup ? "Already have an account?" : "New to ASAN Captain?"} <button type="button" disabled={loading} onClick={onSwitch}>{signup ? "Sign in" : "Sign up"}</button></p>
          <button className="captain-auth__submit" type="submit" disabled={loading || !accepted || (!signup && !canSendOtp)}>{loading ? "Please wait…" : signup ? "Continue" : "Send OTP"}{signup && !loading && <ArrowRight size={23} strokeWidth={2.5} />}</button>
          {signup && <CaptainLegalConsent accepted={accepted} onAccept={onAcceptAgreement} error={agreementError} loading={loading}/>}
        </footer>
      </form>
    </div>
  </main>;
}
