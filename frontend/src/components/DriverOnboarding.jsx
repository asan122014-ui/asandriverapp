import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight, CalendarDays, CheckCircle2, Clock3, Coins, FileCheck2,
  IndianRupee, MapPin, Navigation, ShieldCheck, UserRound, UsersRound,
} from "lucide-react";
import routeMap from "../assets/driver-onboarding/route-map.png";
import liveJourneyMap from "../assets/driver-onboarding/live-journey-map.png";
import "./DriverOnboarding.css";

const slides = [
  { id: "verified", title: "Start with a profile families can trust.", description: "Add your driver, vehicle and document details for verification." },
  { id: "duty", title: "Know your route before the first stop.", description: "Check your duty, route and student list before starting." },
  { id: "trip", title: "Follow the journey, one stop at a time.", description: "Navigate your route and update every pickup and drop-off." },
  { id: "requests", title: "Review a request before you decide.", description: "Check the route, schedule and driver amount before accepting." },
  { id: "partner", title: "Partner with ASAN RIDES", description: "Get monthly bookings and regular customers for your vehicle." },
];

function Illustration({ id }) {
  if (id === "duty" || id === "trip") {
    return (
      <div className="captain-intro__map-art">
        <img src={id === "duty" ? routeMap : liveJourneyMap}
          alt={id === "duty" ? "Illustrated school and home route" : "Illustrated live route"} draggable={false} />
        {id === "trip" && <span className="captain-intro__navigation-pin"><Navigation size={26} fill="currentColor" /></span>}
      </div>
    );
  }
  if (id === "partner") {
    return (
      <img className="captain-intro__partner-hero" src="/onboarding/ASAN_Driver_Auto_Van.png"
        alt="A yellow auto rickshaw and white passenger van" width={1536} height={1024} draggable={false} />
    );
  }
  return (
    <div className={`captain-intro__vehicle-art captain-intro__vehicle-art--${id}`} aria-hidden="true">
      <img src="/onboarding/rickshaw.png" alt="" draggable={false} />
      {id === "verified" ? (
        <div className="captain-intro__profile-art">
          <div className="captain-intro__art-avatar"><UserRound size={27} /></div>
          <div className="captain-intro__art-lines"><i /><i /><i /></div>
          <span className="captain-intro__art-document"><FileCheck2 size={22} /></span>
          <span className="captain-intro__art-check"><ShieldCheck size={30} /></span>
        </div>
      ) : (
        <div className="captain-intro__request-art">
          <div className="captain-intro__request-icons">
            <span><MapPin size={22} /></span><i /><span><Clock3 size={22} /></span>
            <span><IndianRupee size={22} /></span>
          </div>
          <span className="captain-intro__art-check"><CheckCircle2 size={30} /></span>
        </div>
      )}
    </div>
  );
}

function Benefits() {
  return (
    <div className="captain-intro__benefits" aria-label="Partner benefits">
      {[ [CalendarDays, "Monthly Bookings"], [UsersRound, "Regular Customers"], [Coins, "Better Earnings"] ].map(([Icon, label]) => (
        <div className="captain-intro__benefit" key={label}>
          <Icon aria-hidden="true" size={29} strokeWidth={2.5} />
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}

export default function DriverOnboarding({ onComplete, requestingPermissions = false }) {
  const railRef = useRef(null);
  const dotsRef = useRef(null);
  const [current, setCurrent] = useState(0);
  const last = slides.length - 1;
  const clamp = (index) => Math.max(0, Math.min(index, last));

  function goTo(index) {
    const rail = railRef.current;
    if (!rail) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollTo({ left: clamp(index) * rail.clientWidth, behavior: reduceMotion ? "auto" : "smooth" });
  }

  function syncSlide({ currentTarget: rail }) {
    if (!rail.clientWidth) return;
    const progress = clamp(rail.scrollLeft / rail.clientWidth);
    const fraction = progress - Math.floor(progress);
    dotsRef.current?.style.setProperty("--intro-dot-progress", progress.toFixed(5));
    dotsRef.current?.style.setProperty("--intro-dot-stretch", (1 + Math.sin(Math.PI * fraction) * 0.35).toFixed(4));
    setCurrent(Math.round(progress));
  }

  function handleKeys(event) {
    const actions = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: last };
    if (!Object.hasOwn(actions, event.key)) return;
    event.preventDefault();
    goTo(actions[event.key]);
  }

  return createPortal(
    <main className="captain-intro" data-final={current === last} aria-label="ASAN Captain introduction">
      <div className="captain-intro__rail" ref={railRef} onScroll={syncSlide} onKeyDown={handleKeys}
        tabIndex={0} aria-label="Onboarding slides. Swipe or use the left and right arrow keys.">
        {slides.map((slide, index) => (
          <section key={slide.id} className={`captain-intro__slide ${slide.id === "partner" ? "captain-intro__slide--partner" : ""}`}
            aria-label={`Slide ${index + 1} of ${slides.length}`} aria-hidden={current !== index}>
            <img className="captain-intro__logo" src="/onboarding/ASAN_Captain_Logo_Final.png"
              alt="ASAN Rides Captain" width={2169} height={725} draggable={false} />
            <div className="captain-intro__art">
              <Illustration id={slide.id} />
            </div>
            <div className="captain-intro__copy">
              <h1>{slide.id === "partner" ? <>Partner with<br />ASAN RIDES</> : slide.title}</h1>
              <p className="captain-intro__description">{slide.description}</p>
            </div>
            {slide.id === "partner" && <Benefits />}
          </section>
        ))}
      </div>
      <nav ref={dotsRef} className="captain-intro__dots" aria-label="Introduction slide selection">
        <span className="captain-intro__dot-thumb" aria-hidden="true" />
        {slides.map((slide, index) => (
          <button key={slide.id} className="captain-intro__dot" type="button"
            aria-label={`Slide ${index + 1}: ${slide.title}`}
            aria-current={current === index ? "step" : undefined}
            onClick={() => goTo(index)}><span /></button>
        ))}
      </nav>
      <footer className="captain-intro__action">
        {current === last && (
          <button type="button" className="captain-intro__start" onClick={onComplete} disabled={requestingPermissions}>
            <span>{requestingPermissions ? "Setting up permissions..." : "Get Started"}</span><ArrowRight size={23} aria-hidden="true" />
          </button>
        )}
      </footer>
      {requestingPermissions && (
        <div role="status" className="captain-intro__permission-status">
          <strong>Allow app permissions</strong>
          <p>Precise location for active ride tracking, camera for ride verification, and notifications for important ride and safety updates. Internet access is required for duty. You can decline and manage permissions in Settings; complete setup before starting a new duty.</p>
        </div>
      )}
    </main>,
    document.getElementById("root")
  );
}
