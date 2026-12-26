import {
  useEffect,
  useState,
} from "react";

import {
  ArrowLeft,
  Sun,
  Cloud,
  Users,
  Calendar,
  BadgeCheck,
  CircleX,
  ShieldCheck,
  Clock3,
  MapPin,
} from "lucide-react";
import "./CaptainRidePages.css";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";

import axios from "../utils/axiosInstance";

/* =========================================================
   API
========================================================= */

const API =
  "https://asan-driverapp.onrender.com";

/* =========================================================
   TRIP DETAILS
========================================================= */

function TripDetails() {
  const {
    state,
  } =
    useLocation();

  const navigate =
    useNavigate();

  /* =======================================================
     STATE
  ======================================================= */

  const [
    students,
    setStudents,
  ] = useState([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState("");

  /* =======================================================
     FETCH TRIP DETAILS
  ======================================================= */

  useEffect(() => {
    const fetchTripDetails =
      async () => {
        try {
          setLoading(true);
          setError("");

          if (
            !state?.tripDate ||
            !state?.driverId ||
            !state?.tripType
          ) {
            setError(
              "Trip information is incomplete."
            );

            return;
          }

          const tripDate =
            new Date(
              state.tripDate
            )
              .toISOString()
              .split("T")[0];

          const response =
            await axios.get(
              `${API}/api/trip/details/${state.driverId}/${state.tripType.toLowerCase()}/${tripDate}`
            );

          console.log(
            "📡 Trip Details:",
            response.data
          );

          const trips =
            Array.isArray(
              response.data?.data
                ?.trips
            )
              ? response.data.data
                  .trips
              : [];

          setStudents(
            trips
          );
        } catch (error) {
          console.error(
            "Trip Details Error:",
            error
          );

          setStudents(
            []
          );

          setError(
            error?.response?.data
              ?.message ||
              "Unable to load trip details."
          );
        } finally {
          setLoading(
            false
          );
        }
      };

    fetchTripDetails();
  }, [
    state,
  ]);

  /* =======================================================
     SAFETY ARRAY
  ======================================================= */

  const safeStudents =
    Array.isArray(
      students
    )
      ? students
      : [];

  const totalStudents =
    safeStudents.length;

  /* =======================================================
     PICKUP STATUS
  ======================================================= */

  const isPickedUp =
    (
      student
    ) => {
      if (
        student?.pickupTime
      ) {
        return true;
      }

      if (
        student?.status ===
        "picked_up"
      ) {
        return true;
      }

      if (
        student?.status ===
        "dropped"
      ) {
        return true;
      }

      return false;
    };

  /* =======================================================
     DROP STATUS
  ======================================================= */

  const isDropped =
    (
      student
    ) => {
      if (
        student?.dropTime
      ) {
        return true;
      }

      if (
        student?.status ===
        "dropped"
      ) {
        return true;
      }

      return false;
    };

  /* =======================================================
     PASSENGER NAME
  ======================================================= */

  const getStudentName =
    (
      student
    ) => {
      return (
        student?.child
          ?.name ||
        student?.childName ||
        student?.name ||
        "Passenger"
      );
    };

  /* =======================================================
     SCHOOL NAME
  ======================================================= */

  const getSchoolName =
    (
      student
    ) => {
      return (
        student?.child
          ?.schoolName ||
        student?.school ||
        "School not available"
      );
    };

  /* =======================================================
     DATE
  ======================================================= */

  const formattedDate =
    state?.tripDate
      ? new Date(
          state.tripDate
        ).toLocaleDateString(
          "en-IN",
          {
            day:
              "numeric",

            month:
              "long",

            year:
              "numeric",
          }
        )
      : "-";

  /* =======================================================
     TRIP TYPE
  ======================================================= */

  const tripType =
    state?.tripType ||
    "Trip";

  const isMorning =
    tripType
      .toLowerCase() ===
    "morning";

  /* =======================================================
     NO TRIP DATA
  ======================================================= */

  if (!state) {
    return (
      <div className="captain-ride-page captain-ride-page--center">

        <div className="w-full max-w-[420px] rounded-[22px] border border-[#E9DFCE] bg-[#FFFDFA] p-6 text-center captain-ride-page__card">

          <ShieldCheck
            size={25}
            className="mx-auto text-[#514A3F]"
          />

          <h2 className="mt-3 captain-ride-text--large font-extrabold text-black">
            Trip information unavailable
          </h2>

          <p className="mt-1.5 captain-ride-text--small leading-[1.6] text-[#534C40]">
            We couldn't find the selected trip information.
          </p>

          <button
            type="button"
            onClick={() =>
              navigate(
                "/trips"
              )
            }
            className="mt-5 h-11 w-full rounded-[14px] bg-[#FFD400] captain-ride-text--small font-extrabold text-black"
          >
            BACK TO TRIPS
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

      <div className="captain-ride-page__shell">

        {/* =================================================
            BACKGROUND
        ================================================= */}



        {/* =================================================
            HEADER
        ================================================= */}

        <header className="captain-ride-page__header captain-ride-page__header--detail">
          <div className="captain-ride-page__top">
            <button type="button" onClick={() => navigate(-1)} className="captain-ride-page__back" aria-label="Go back"><ArrowLeft size={21} strokeWidth={2.1} aria-hidden="true" /></button>
            <h1>Trip Details</h1>
            <span aria-hidden="true" />
          </div>
          <p className="captain-ride-page__intro">Review the completed trip and student pickup and drop status.</p>
        </header>

        {/* =================================================
            CONTENT
        ================================================= */}

        <main className="captain-ride-page__main">

          {/* =================================================
              TRIP SUMMARY
          ================================================= */}

          <section className="rounded-[22px] border border-[#E9DFCE] bg-[#FFFDFA] p-4 captain-ride-page__card">

            <div className="flex items-start gap-3">

              {/* TRIP ICON */}

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] bg-[#FFF0BD] captain-ride-page__icon">

                {isMorning ? (
                  <Cloud
                    size={20}
                    className="text-[#514A3F]"
                  />
                ) : (
                  <Sun
                    size={20}
                    className="text-[#514A3F]"
                  />
                )}
              </div>

              {/* TRIP INFO */}

              <div className="min-w-0 flex-1">

                <div className="flex items-start justify-between gap-2 flex-wrap">

                  <div>

                    <p className="captain-ride-text--small font-extrabold tracking-[0.13em] text-[#5B5248]">
                      COMPLETED TRIP
                    </p>

                    <h2 className="mt-1 captain-ride-text--large font-extrabold capitalize text-black">
                      {tripType} Trip
                    </h2>
                  </div>

                  <span className="rounded-full bg-[#EDF6EB] px-2.5 py-1 captain-ride-text--xs font-extrabold text-[#4E854A]">
                    COMPLETED
                  </span>
                </div>

                <div className="mt-2 flex items-center gap-1.5">

                  <Calendar
                    size={12}
                    className="text-[#514A3F]"
                  />

                  <span className="captain-ride-text--small font-semibold text-[#534C40]">
                    {formattedDate}
                  </span>
                </div>
              </div>
            </div>

            {/* =================================================
                SUMMARY STATS
            ================================================= */}

            <div className="mt-4 grid grid-cols-2 gap-2">

              {/* STUDENTS */}

              <div className="rounded-[14px] bg-[#F4F0E8] px-3 py-3">

                <div className="flex items-center gap-2">

                  <Users
                    size={13}
                    className="text-[#514A3F]"
                  />

                  <p className="captain-ride-text--small font-extrabold text-[#5B5248]">
                    PASSENGERS
                  </p>
                </div>

                <p className="mt-1.5 captain-ride-text--section font-extrabold text-black">
                  {totalStudents}
                </p>

                <p className="captain-ride-text--xs text-[#5B5248]">
                  Assigned to trip
                </p>
              </div>

              {/* STATUS */}

              <div className="rounded-[14px] bg-[#F4F0E8] px-3 py-3">

                <div className="flex items-center gap-2">

                  <ShieldCheck
                    size={13}
                    className="text-[#4E854A]"
                  />

                  <p className="captain-ride-text--small font-extrabold text-[#5B5248]">
                    TRIP STATUS
                  </p>
                </div>

                <p className="mt-1.5 captain-ride-text--label font-extrabold text-black">
                  Completed
                </p>

                <p className="mt-1 captain-ride-text--xs text-[#5B5248]">
                  Trip closed successfully
                </p>
              </div>
            </div>
          </section>

          {/* =================================================
              STUDENT SECTION TITLE
          ================================================= */}

          <div className="mb-3 mt-6 px-1">

            <p className="captain-ride-text--small font-extrabold tracking-[0.15em] text-[#171717]">
              PASSENGER STATUS
            </p>

            <div className="mt-1 flex flex-wrap items-end justify-between gap-2">

              <h2 className="captain-ride-text--section font-extrabold text-black">
                Passengers
              </h2>

              <span className="captain-ride-text--small font-bold text-[#5B5248]">
                {totalStudents} TOTAL
              </span>
            </div>
          </div>

          {/* =================================================
              LOADING
          ================================================= */}

          {loading && (
            <div className="rounded-[20px] border border-[#E9DFCE] bg-[#FFFDFA] py-12 text-center captain-ride-page__card">

              <div className="mx-auto h-8 w-8 rounded-full border-[3px] border-[#FFD400] border-t-transparent animate-spin" />

              <p className="mt-3 captain-ride-text--small font-semibold text-[#534C40]">
                Loading passengers...
              </p>
            </div>
          )}

          {/* =================================================
              ERROR
          ================================================= */}

          {!loading &&
            error && (
              <div className="rounded-[18px] border border-[#F0D1CC] bg-[#FFFDFA] p-5 text-center captain-ride-page__card">

                <CircleX
                  size={21}
                  className="mx-auto text-[#C85E55]"
                />

                <p className="mt-3 captain-ride-text--body font-extrabold text-[#A64D45]">
                  Unable to load trip details
                </p>

                <p className="mt-1 captain-ride-text--small leading-normal text-[#9A756F]">
                  {error}
                </p>
              </div>
            )}

          {/* =================================================
              EMPTY
          ================================================= */}

          {!loading &&
            !error &&
            safeStudents.length ===
              0 && (
              <div className="rounded-[20px] border border-[#E9DFCE] bg-[#FFFDFA] px-5 py-12 text-center captain-ride-page__card">

                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[15px] bg-[#FFF0BD] captain-ride-page__icon">

                  <Users
                    size={20}
                    className="text-[#514A3F]"
                  />
                </div>

                <h3 className="mt-3 captain-ride-text--label font-extrabold text-black">
                  No passengers found
                </h3>

                <p className="mt-1 captain-ride-text--small text-[#5B5248]">
                  No passenger records are available for this trip.
                </p>
              </div>
            )}

          {/* =================================================
              STUDENT LIST
          ================================================= */}

          {!loading &&
            !error &&
            safeStudents.length >
              0 && (
              <div className="space-y-2.5">

                {safeStudents.map(
                  (
                    student,
                    index
                  ) => {
                    const pickedUp =
                      isPickedUp(
                        student
                      );

                    const dropped =
                      isDropped(
                        student
                      );

                    const completed =
                      pickedUp &&
                      dropped;

                    return (
                      <section
                        key={
                          student._id ||
                          student.id ||
                          `${getStudentName(
                            student
                          )}-${index}`
                        }
                        className="rounded-[18px] border border-[#E9DFCE] bg-[#FFFDFA] p-4 captain-ride-page__card"
                      >

                        {/* =================================================
                            STUDENT HEADER
                        ================================================= */}

                        <div className="flex items-start gap-3">

                          {/* AVATAR */}

                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[#FFF0BD] captain-ride-page__icon">

                            <UserIcon
                              name={
                                getStudentName(
                                  student
                                )
                              }
                            />
                          </div>

                          {/* STUDENT INFO */}

                          <div className="min-w-0 flex-1">

                            <div className="flex items-start justify-between gap-2 flex-wrap">

                              <div className="min-w-0">

                                <h3 className="break-words captain-ride-text--label font-extrabold text-black">
                                  {getStudentName(
                                    student
                                  )}
                                </h3>

                                <div className="mt-1 flex items-center gap-1">

                                  <MapPin
                                    size={10}
                                    className="shrink-0 text-[#514A3F]"
                                  />

                                  <p className="break-words captain-ride-text--small text-[#5B5248]">
                                    {getSchoolName(
                                      student
                                    )}
                                  </p>
                                </div>
                              </div>

                              <span
                                className={`rounded-full px-2 py-1 max-w-full captain-ride-text--xs font-extrabold ${
                                  completed
                                    ? "bg-[#EDF6EB] text-[#4E854A]"
                                    : "bg-[#FFF0BD] text-[#171400]"
                                }`}
                              >
                                {completed
                                  ? "COMPLETED"
                                  : "PARTIAL"}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* =================================================
                            PICKUP / DROP
                        ================================================= */}

                        <div className="mt-4 grid grid-cols-2 gap-2">

                          {/* PICKUP */}

                          <StatusBlock
                            title="Pickup"
                            completed={
                              pickedUp
                            }
                          />

                          {/* DROP */}

                          <StatusBlock
                            title="Drop"
                            completed={
                              dropped
                            }
                          />
                        </div>
                      </section>
                    );
                  }
                )}
              </div>
            )}
        </main>
      </div>
    </div>
  );
}

/* =========================================================
   STUDENT INITIAL ICON
========================================================= */

function UserIcon({
  name,
}) {
  const initials =
    String(
      name || "S"
    )
      .split(" ")
      .filter(Boolean)
      .map(
        (
          item
        ) =>
          item[0]
      )
      .join("")
      .slice(0, 2)
      .toUpperCase();

  return (
    <span className="captain-ride-text--body font-extrabold text-[#514A3F]">
      {initials}
    </span>
  );
}

/* =========================================================
   STATUS BLOCK
========================================================= */

function StatusBlock({
  title,
  completed,
}) {
  return (
    <div className="flex items-center justify-between rounded-[12px] bg-[#F4F0E8] px-3 py-2.5">

      <div>

        <p className="captain-ride-text--small font-bold text-[#5B5248]">
          {title.toUpperCase()}
        </p>

        <p className="mt-0.5 captain-ride-text--small font-extrabold text-black">
          {completed
            ? "Completed"
            : "Not recorded"}
        </p>
      </div>

      {completed ? (
        <BadgeCheck
          size={16}
          className="text-[#4E854A]"
        />
      ) : (
        <CircleX
          size={16}
          className="text-[#C85E55]"
        />
      )}
    </div>
  );
}

export default TripDetails;