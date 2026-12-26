import {
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  CheckCircle2,
  Home,
  Clock3,
  ShieldCheck,
  Users,
} from "lucide-react";
import "./CaptainRidePages.css";

import confetti from "canvas-confetti";

import {
  useEffect,
  useState,
} from "react";

/* =========================================================
   TRIP SUCCESS
========================================================= */

function TripSuccess() {
  const navigate =
    useNavigate();

  const location =
    useLocation();

  const trip =
    location.state;

  const [
    secondsLeft,
    setSecondsLeft,
  ] = useState(5);

  /* =======================================================
     CONFETTI + AUTO REDIRECT
  ======================================================= */

  useEffect(() => {
    if (!trip) {
      return;
    }

    confetti({
      particleCount:
        90,

      spread:
        75,

      origin: {
        y: 0.62,
      },
    });

    const redirectTimer =
      setTimeout(
        () => {
          navigate(
            "/dashboard"
          );
        },
        5000
      );

    const interval =
      setInterval(
        () => {
          setSecondsLeft(
            (
              previous
            ) =>
              previous > 1
                ? previous - 1
                : 1
          );
        },
        1000
      );

    return () => {
      clearTimeout(
        redirectTimer
      );

      clearInterval(
        interval
      );
    };
  }, [
    trip,
    navigate,
  ]);

  /* =======================================================
     FALLBACK
  ======================================================= */

  if (!trip) {
    return (
      <div className="captain-ride-page captain-ride-page--center">

        <div className="w-full max-w-[420px] rounded-[22px] border border-[#E9DFCE] bg-[#FFFDFA] p-6 text-center captain-ride-page__card">

          <ShieldCheck
            size={24}
            className="mx-auto text-[#514A3F]"
          />

          <h2 className="mt-3 captain-ride-text--large font-extrabold text-black">
            Trip data unavailable
          </h2>

          <p className="mt-1 captain-ride-text--small leading-[1.6] text-[#534C40]">
            We couldn't find the completed trip information.
          </p>

          <button
            type="button"
            onClick={() =>
              navigate(
                "/dashboard"
              )
            }
            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-[14px] bg-[#FFD400] captain-ride-text--small font-extrabold text-black"
          >
            <Home
              size={14}
            />

            BACK TO HOME
          </button>
        </div>
      </div>
    );
  }

  /* =======================================================
     UI
  ======================================================= */

  return (
    <div className="captain-ride-page">

      <div className="captain-ride-page__shell captain-ride-page__shell--center">

        {/* =================================================
            BACKGROUND
        ================================================= */}



        {/* =================================================
            SUCCESS CARD
        ================================================= */}

        <div className="relative z-10 w-full">

          <section className="rounded-[26px] border border-[#E9DFCE] bg-[#FFFDFA] px-5 py-6 text-center captain-ride-page__card">

            {/* =================================================
                STATUS LABEL
            ================================================= */}

            <div className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-[#EDF6EB] px-3 py-1.5">

              <ShieldCheck
                size={12}
                className="text-[#4E854A]"
              />

              <span className="captain-ride-text--small font-extrabold tracking-[0.12em] text-[#4E854A]">
                TRIP COMPLETED
              </span>
            </div>

            {/* =================================================
                ICON
            ================================================= */}

            <div className="mx-auto mt-5 flex h-[82px] w-[82px] items-center justify-center rounded-[24px] bg-[#FFF0BD] captain-ride-page__icon">

              <CheckCircle2
                size={42}
                strokeWidth={2.2}
                className="text-[#514A3F]"
              />
            </div>

            {/* =================================================
                TITLE
            ================================================= */}

            <h1 className="mt-5 captain-ride-text--heading font-extrabold leading-tight text-black">
              Duty completed successfully
            </h1>

            <p className="mx-auto mt-2 max-w-[290px] captain-ride-text--body leading-[1.7] text-[#534C40]">
              The trip has been completed and all assigned passengers have safely reached their destination.
            </p>

            {/* =================================================
                TRIP SUMMARY
            ================================================= */}

            <div className="mt-5 grid grid-cols-2 gap-2.5">

              <div className="rounded-[15px] bg-[#F4F0E8] px-3 py-3 text-left">

                <div className="flex items-center gap-2">

                  <Users
                    size={13}
                    className="text-[#514A3F]"
                  />

                  <span className="captain-ride-text--small font-extrabold text-[#5B5248]">
                    PASSENGERS
                  </span>
                </div>

                <p className="mt-2 captain-ride-text--large font-extrabold text-black">
                  {trip?.studentsCount ??
                    trip?.studentCount ??
                    trip?.students?.length ??
                    "-"}
                </p>

                <p className="mt-0.5 captain-ride-text--xs text-[#5B5248]">
                  Completed safely
                </p>
              </div>

              <div className="rounded-[15px] bg-[#F4F0E8] px-3 py-3 text-left">

                <div className="flex items-center gap-2">

                  <Clock3
                    size={13}
                    className="text-[#514A3F]"
                  />

                  <span className="captain-ride-text--small font-extrabold text-[#5B5248]">
                    STATUS
                  </span>
                </div>

                <p className="mt-2 captain-ride-text--label font-extrabold text-black">
                  Completed
                </p>

                <p className="mt-0.5 captain-ride-text--xs text-[#5B5248]">
                  Trip closed
                </p>
              </div>
            </div>

            {/* =================================================
                AUTO REDIRECT
            ================================================= */}

            <div className="mt-5 rounded-[14px] border border-[#E9DFCE] bg-[#FFFDF8] px-3 py-3">

              <p className="captain-ride-text--small font-semibold text-[#534C40]">
                Returning to Dashboard in
              </p>

              <p className="mt-1 captain-ride-text--section font-extrabold text-[#171717]">
                {secondsLeft}s
              </p>
            </div>

            {/* =================================================
                ACTIONS
            ================================================= */}

            <div className="mt-5 space-y-2.5">

              <button
                type="button"
                onClick={() =>
                  navigate(
                    "/dashboard"
                  )
                }
                className="flex h-12 w-full items-center justify-center gap-2 rounded-[15px] bg-[#FFD400] captain-ride-text--small font-extrabold text-black"
              >
                <Home
                  size={15}
                />

                BACK TO HOME
              </button>

              <button
                type="button"
                onClick={() =>
                  navigate(
                    "/trips"
                  )
                }
                className="flex h-11 w-full items-center justify-center gap-2 rounded-[14px] border border-[#E9DFCE] bg-[#FFFDFA] captain-ride-text--small font-extrabold text-[#534C40]"
              >
                <Clock3
                  size={14}
                />

                VIEW TRIP HISTORY
              </button>
            </div>
          </section>

          {/* =================================================
              FOOTER MESSAGE
          ================================================= */}

          <div className="mt-4 flex items-center justify-center gap-1.5">

            <ShieldCheck
              size={10}
              className="text-[#716A60]"
            />

            <p className="captain-ride-text--small text-[#716A60]">
              Trip completion has been recorded successfully.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TripSuccess;