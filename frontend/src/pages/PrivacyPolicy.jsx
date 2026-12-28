import "./CaptainAccountPages.css";
import { useNavigate } from "react-router-dom";

import {
  ShieldCheck,
  Database,
  Info,
  MapPin,
  Camera,
  Share2,
  Lock,
  UserCheck,
  Mail,
  Phone,
  ArrowLeft,
  FileText,
  Car,
  Trash2,
} from "lucide-react";

/* =========================================================
   PRIVACY POLICY
========================================================= */

function PrivacyPolicy({ onClose } = {}) {
  const navigate =
    useNavigate();

  const lastUpdated =
    "March 2026";

  /* =======================================================
     PRIVACY BLOCKS
  ======================================================= */

  const privacyBlocks = [
    {
      id: 1,

      title:
        "What We Collect",

      icon:
        Database,

      description:
        "ASAN collects only the information required to manage your Driver account, verify your identity and operate school transportation safely.",

      tags: [
        "Profile",
        "Vehicle",
        "Documents",
      ],
    },

    {
      id: 2,

      title:
        "How We Use It",

      icon:
        Info,

      description:
        "Your information is used for trip management, Driver verification, safety monitoring, notifications and platform operations.",

      tags: [
        "Trips",
        "Verification",
        "Safety",
      ],
    },

    {
      id: 3,

      title:
        "Location & Camera",

      icon:
        MapPin,

      description:
        "When you choose On duty, ASAN receives your latest location about every five minutes, including while the app is minimized when the device allows, to match nearby ride requests. Only the latest availability location is retained for matching; it is cleared when off-duty or stale. Your precise availability location is not shared publicly. Active trip tracking is separate and may continue during active duties. Camera access is used for approved trip or verification workflows.",

      tags: [
        "Live GPS",
        "Trip Tracking",
        "Verification",
      ],
    },

    {
      id: 4,

      title:
        "Data Sharing",

      icon:
        Share2,

      description:
        "Driver information is shared only with authorized users and service providers required to operate ASAN. We do not sell personal data.",

      tags: [
        "Authorized Users",
        "Service Providers",
        "No Data Sale",
      ],
    },

    {
      id: 5,

      title:
        "Security & Retention",

      icon:
        Lock,

      description:
        "ASAN uses protected accounts, controlled access and secure infrastructure. Information is retained only as long as required for operations and safety.",

      tags: [
        "Protected Access",
        "Secure Storage",
        "Retention",
      ],
    },

    {
      id: 6,

      title:
        "Your Privacy Rights",

      icon:
        UserCheck,

      description:
        "You may request access, correction or deletion of eligible personal information associated with your Driver account.",

      tags: [
        "Access",
        "Correction",
        "Deletion",
      ],
    },
  ];

  /* =======================================================
     UI
  ======================================================= */

  return (
    <div className="captain-account captain-account__page">
      <div className="captain-account__shell captain-account__privacy">

        {/* =================================================
            BACKGROUND
        ================================================= */}





        {/* =================================================
            HEADER
        ================================================= */}

        <header className="captain-account__edit-header">

          <div className="captain-account__back-row">
            <button
              type="button"
              onClick={onClose || (() => navigate(-1))}
              className="captain-account__back-button" aria-label="Go back"
            >
              <ArrowLeft
                size={18}
                className="text-black"
              />
            </button>
          </div>

          <div className="captain-account__edit-heading">
            <div className="flex items-center gap-2">
              <ShieldCheck
                size={13}
                className="text-[#655322]"
              />

              <p className="text-[11px] font-extrabold tracking-[0.11em] text-[#655322]">
                DRIVER PRIVACY
              </p>
            </div>

            <h1 className="mt-2 text-[24px] font-extrabold text-black">
              Privacy Policy
            </h1>

            <p className="mt-1.5 max-w-[320px] text-[14px] leading-[1.6] text-[#534C40]">
              A simple overview of how ASAN handles your Driver information.
            </p>
          </div>
        </header>

        {/* =================================================
            CONTENT
        ================================================= */}

        <main className="captain-account__body captain-account__privacy-body">

          {/* =================================================
              SUMMARY
          ================================================= */}

          <section className="captain-account__card p-4">

            <div className="flex items-start justify-between gap-3">

              <div className="min-w-0 flex-1">

                <p className="text-[13px] font-extrabold tracking-[0.14em] text-[#655E53]">
                  PRIVACY SUMMARY
                </p>

                <h2 className="mt-1 text-[16px] font-extrabold text-black">
                  Your data stays purpose-driven
                </h2>

                <p className="mt-1 text-[13px] leading-[1.6] text-[#534C40]">
                  ASAN uses Driver information only for transportation, verification, safety and platform operations.
                </p>
              </div>

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[#FFF0A7]">
                <ShieldCheck
                  size={18}
                  className="text-[#514A3F]"
                />
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-[#E9DFCE] pt-3">

              <span className="text-[11px] font-bold text-[#655E53]">
                LAST UPDATED
              </span>

              <span className="rounded-full bg-[#FFF0A7] px-2.5 py-1 text-[11px] font-extrabold text-[#171717]">
                {lastUpdated}
              </span>
            </div>
          </section>

          {/* =================================================
              PRIVACY BLOCKS
          ================================================= */}

          <div className="captain-account__policy-grid">

            {privacyBlocks.map(
              (
                block
              ) => {
                const Icon =
                  block.icon;

                return (
                  <section
                    key={
                      block.id
                    }
                    className="captain-account__policy-card captain-account__card"
                  >

                    <div className="flex items-start justify-between gap-2">

                      <div className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#FFF0A7]">
                        <Icon
                          size={15}
                          className="text-[#514A3F]"
                        />
                      </div>

                      <span className="text-[11px] font-extrabold text-[#655E53]">
                        0{block.id}
                      </span>
                    </div>

                    <h3 className="mt-3 text-[15px] font-extrabold leading-4 text-black">
                      {
                        block.title
                      }
                    </h3>

                    <p className="mt-1.5 text-[12px] leading-[1.55] text-[#534C40]">
                      {
                        block.description
                      }
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1">

                      {block.tags.map(
                        (
                          tag
                        ) => (
                          <span
                            key={
                              tag
                            }
                            className="rounded-full bg-[#FFFDF8] px-2 py-1 text-[10px] font-bold text-[#514A3F]"
                          >
                            {tag}
                          </span>
                        )
                      )}
                    </div>
                  </section>
                );
              }
            )}
          </div>

          {/* =================================================
              DATA REQUEST
          ================================================= */}

          <section className="captain-account__card mt-4 p-4">

            <div className="flex items-start gap-3">

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[#FFF0A7]">
                <Trash2
                  size={16}
                  className="text-[#514A3F]"
                />
              </div>

              <div className="min-w-0 flex-1">

                <p className="text-[13px] font-extrabold tracking-[0.13em] text-[#655322]">
                  ACCOUNT & DATA
                </p>

                <h3 className="mt-1 text-[15px] font-extrabold text-black">
                  Want to update or delete your data?
                </h3>

                <p className="mt-1 text-[13px] leading-[1.6] text-[#534C40]">
                  Contact ASAN support to request access, corrections or eligible data deletion.
                </p>
              </div>
            </div>
          </section>

          {/* =================================================
              SUPPORT
          ================================================= */}

          <section className="captain-account__card mt-3 p-4">

            <div className="flex items-center gap-3">

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[#F5F1EA]">
                <Mail
                  size={16}
                  className="text-[#776E64]"
                />
              </div>

              <div>

                <p className="text-[13px] font-extrabold text-black">
                  Privacy Support
                </p>

                <p className="mt-0.5 text-[11px] text-[#534C40]">
                  Reach us for privacy-related requests.
                </p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">

              <a
                href="mailto:info.asanrides@gmail.com?subject=ASAN Privacy Request"
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] bg-[#FFF0A7] text-[13px] font-extrabold text-[#171717]"
              >
                <Mail
                  size={12}
                  className="text-[#514A3F]"
                />

                EMAIL
              </a>

              <a
                href="tel:+918309649713"
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] bg-[#FFF0A7] text-[13px] font-extrabold text-[#171717]"
              >
                <Phone
                  size={12}
                  className="text-[#514A3F]"
                />

                CALL
              </a>
            </div>
          </section>

          {/* =================================================
              FOOTER
          ================================================= */}

          <div className="mt-4 flex items-start justify-center gap-1.5 px-5">

            <Lock
              size={9}
              className="mt-0.5 shrink-0 text-[#655E53]"
            />

            <p className="text-center text-[11px] leading-[1.5] text-[#655E53]">
              By using ASAN Driver, you acknowledge the privacy practices described above.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}

export default PrivacyPolicy;