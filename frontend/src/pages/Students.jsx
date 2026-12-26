import { bindSessionSocket } from '../session/session';
import {
  useState,
  useEffect,
  useCallback,
} from "react";

import {
  Search,
  Users,
  Home,
  Clock,
  User,
  MapPin,
  School,
  Navigation,
  CheckCircle2,
  CircleDot,
  UserCheck,
} from "lucide-react";
import "./CaptainRidePages.css";

import {
  useNavigate,
} from "react-router-dom";

import axios from "../utils/axiosInstance";
import { io } from "socket.io-client";

/* =========================================================
   API
========================================================= */

const API =
  "https://asan-driverapp.onrender.com";

/* =========================================================
   STUDENTS
========================================================= */

function Students() {
  const navigate =
    useNavigate();

  /* =======================================================
     STATE
  ======================================================= */

  const [
    studentsData,
    setStudentsData,
  ] = useState([]);

  const [
    search,
    setSearch,
  ] = useState("");

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState("");

  /* =======================================================
     GET DRIVER
  ======================================================= */

  const getDriver =
    () => {
      try {
        const stored =
          localStorage.getItem(
            "driver"
          );

        return stored
          ? JSON.parse(stored)
          : null;
      } catch (error) {
        console.error(
          "Invalid Driver data:",
          error
        );

        return null;
      }
    };

  /* =======================================================
     FETCH STUDENTS
  ======================================================= */

  const fetchStudents = useCallback(
    async () => {
      try {
        setLoading(true);
        setError("");

        const driver =
          getDriver();

        if (
          !driver?.driverId
        ) {
          navigate("/");
          return;
        }

        const response =
          await axios.get(
            `${API}/api/children/driver/${driver.driverId}`
          );

        const students =
          Array.isArray(
            response.data?.data
          )
            ? response.data.data
            : [];

        const normalizedStudents =
          students.map(
            (
              student
            ) => ({
              ...student,

              status:
                student.status ||
                "waiting",
            })
          );

        setStudentsData(
          normalizedStudents
        );
      } catch (error) {
        console.error(
          "Students fetch error:",
          error
        );

        setStudentsData([]);

        setError(
          error?.response?.data
            ?.message ||
            "Unable to load assigned students."
        );
      } finally {
        setLoading(false);
      }
    },
    [navigate]
  );

  /* =======================================================
     LOAD
  ======================================================= */

  useEffect(() => {
    fetchStudents();
    const driver = getDriver();
    const token = localStorage.getItem("accessToken");
    if (!driver?.driverId || !token) return undefined;

    const socket = io(API, {
      auth: { token },
      transports: ["polling", "websocket"],
      reconnection: true,
      reconnectionAttempts: Infinity,
    });
    const unbindSessionSocket = bindSessionSocket(socket);
    socket.on("connect", () => {
      socket.emit("join_driver_room", { driverId: driver.driverId });
    });
    socket.on("driver_route_updated", fetchStudents);

    return () => {
      socket.off("driver_route_updated", fetchStudents);
      unbindSessionSocket();
      socket.disconnect();
    };
  }, [fetchStudents]);

  /* =======================================================
     NORMALIZE STATUS
  ======================================================= */

  const normalizeStatus =
    (
      status
    ) => {
      return String(
        status || "waiting"
      )
        .trim()
        .toLowerCase()
        .replace(/[_-]/g, " ");
    };

  /* =======================================================
     FILTER
  ======================================================= */

  const filteredStudents =
    studentsData.filter(
      (
        student
      ) => {
        const name =
          String(
            student?.name ||
              ""
          ).toLowerCase();

        const school =
          String(
            student?.school ||
              student?.schoolName ||
              ""
          ).toLowerCase();

        const term =
          search
            .trim()
            .toLowerCase();

        return (
          name.includes(
            term
          ) ||
          school.includes(
            term
          )
        );
      }
    );

  /* =======================================================
     NEXT STUDENT
  ======================================================= */

  const nextStudent =
    studentsData.find(
      (
        student
      ) =>
        normalizeStatus(
          student.status
        ) === "waiting"
    );

  /* =======================================================
     STUDENT INITIALS
  ======================================================= */

  const getInitials =
    (
      name
    ) => {
      if (!name) {
        return "ST";
      }

      return String(name)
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
    };

  /* =======================================================
     STATUS STYLE
  ======================================================= */

  const getStatusStyle =
    (
      status
    ) => {
      const normalized =
        normalizeStatus(
          status
        );

      if (
        normalized ===
        "waiting"
      ) {
        return {
          label:
            "WAITING",

          className:
            "bg-[#FFF0C5] text-[#936200]",

          icon:
            CircleDot,
        };
      }

      if (
        normalized ===
          "onboard" ||
        normalized ===
          "on board"
      ) {
        return {
          label:
            "ON BOARD",

          className:
            "bg-[#EDF6EB] text-[#4E854A]",

          icon:
            UserCheck,
        };
      }

      if (
        normalized ===
          "dropped" ||
        normalized ===
          "completed"
      ) {
        return {
          label:
            "DROPPED",

          className:
            "bg-[#EEEAFB] text-[#7564A8]",

          icon:
            CheckCircle2,
        };
      }

      return {
        label:
          String(
            status ||
              "Waiting"
          ).toUpperCase(),

        className:
          "bg-[#F2EEE7] text-[#756D64]",

        icon:
          CircleDot,
      };
    };

  /* =======================================================
     LOADING
  ======================================================= */

  if (loading) {
    return (
      <div className="captain-ride-page captain-ride-page--center captain-ride-page--loading">

        <div className="flex flex-col items-center">

          <div className="h-9 w-9 rounded-full border-[3px] border-[#FFD400] border-t-transparent animate-spin" />

          <p className="mt-4 captain-ride-text--body font-semibold text-[#534C40]">
            Loading students...
          </p>
        </div>
      </div>
    );
  }

  /* =======================================================
     UI
  ======================================================= */

  return (
    <div className="captain-ride-page">

      <div className="captain-ride-page__shell captain-ride-page__shell--tabs">

        {/* =================================================
            BACKGROUND
        ================================================= */}



        {/* =================================================
            HEADER
        ================================================= */}

        <div className="captain-ride-page__scroll">
        <header className="captain-ride-page__header">

          <div className="flex items-center gap-2">

            <Users
              size={13}
              className="text-[#171717]"
            />

            <p className="captain-ride-text--small font-extrabold tracking-[0.16em] text-[#171717]">
              ASSIGNED STUDENTS
            </p>
          </div>

          <h1 className="mt-2 captain-ride-text--heading font-extrabold text-black">
            My Students
          </h1>

          <p className="mt-1.5 captain-ride-text--body leading-[1.6] text-[#534C40]">
            {studentsData.length} students currently assigned to you.
          </p>
        </header>

        {/* =================================================
            CONTENT
        ================================================= */}

        <main className="captain-ride-page__main">

          {/* =================================================
              SEARCH
          ================================================= */}

          <div className="mt-4">

            <div className="captain-ride-page__search">

              <Search
                size={15}
                className="shrink-0 text-[#514A3F]"
              />

              <input
                type="text"
                aria-label="Search student or school" placeholder="Search student or school..."
                value={
                  search
                }
                onChange={(
                  event
                ) =>
                  setSearch(
                    event.target
                      .value
                  )
                }
                className="captain-ride-page__search-input"
              />

              {search && (
                <button
                  type="button"
                  onClick={() =>
                    setSearch("")
                  }
                  className="captain-ride-page__clear"
                >
                  CLEAR
                </button>
              )}
            </div>
          </div>

          {/* =================================================
              TITLE
          ================================================= */}

          <div className="mb-3 mt-5 px-1">

            <p className="captain-ride-text--small font-extrabold tracking-[0.15em] text-[#171717]">
              STUDENT LIST
            </p>

            <div className="mt-1 flex flex-wrap items-end justify-between gap-2">

              <h2 className="captain-ride-text--section font-extrabold text-black">
                Assigned Students
              </h2>

              <p className="captain-ride-text--small font-bold text-[#5B5248]">
                {filteredStudents.length} SHOWN
              </p>
            </div>
          </div>

          {/* =================================================
              ERROR
          ================================================= */}

          {error && (
            <div className="mb-3 rounded-[17px] border border-[#F0D1CC] bg-[#FFFDFA] p-4 text-center captain-ride-page__card">

              <p className="captain-ride-text--body font-extrabold text-[#A64D45]">
                Unable to load students
              </p>

              <p className="mt-1 captain-ride-text--small leading-normal text-[#9A756F]">
                {error}
              </p>

              <button
                type="button"
                onClick={
                  fetchStudents
                }
                className="mt-3 rounded-[11px] bg-[#FFD400] px-4 py-2.5 captain-ride-text--small font-extrabold text-black"
              >
                TRY AGAIN
              </button>
            </div>
          )}

          {/* =================================================
              EMPTY
          ================================================= */}

          {!error &&
            filteredStudents.length ===
              0 && (
              <div className="rounded-[20px] border border-[#E9DFCE] bg-[#FFFDFA] py-12 text-center captain-ride-page__card">

                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[15px] bg-[#FFF0BD] captain-ride-page__icon">

                  <Users
                    size={20}
                    className="text-[#514A3F]"
                  />
                </div>

                <h3 className="mt-3 captain-ride-text--label font-extrabold text-black">
                  No students found
                </h3>

                <p className="mt-1 captain-ride-text--small text-[#5B5248]">
                  Try another name or school.
                </p>
              </div>
            )}

          {/* =================================================
              STUDENT LIST
          ================================================= */}

          {!error &&
            filteredStudents.length >
              0 && (
              <div className="space-y-2.5">

                {filteredStudents.map(
                  (
                    student
                  ) => {
                    const status =
                      getStatusStyle(
                        student.status
                      );

                    const StatusIcon =
                      status.icon;

                    const isNext =
                      nextStudent?._id ===
                      student._id;

                    return (
                      <section
                        key={
                          student._id
                        }
                        className="rounded-[18px] border border-[#E9DFCE] bg-[#FFFDFA] p-4 captain-ride-page__card"
                      >

                        {/* =================================================
                            HEADER
                        ================================================= */}

                        <div className="flex items-start gap-3">

                          {/* AVATAR */}

                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#FFF0BD] captain-ride-page__icon">

                            <span className="captain-ride-text--body font-extrabold text-[#514A3F]">
                              {getInitials(
                                student.name
                              )}
                            </span>
                          </div>

                          {/* INFO */}

                          <div className="min-w-0 flex-1">

                            <div className="flex items-start justify-between gap-2 flex-wrap">

                              <div className="min-w-0">

                                <h3 className="break-words captain-ride-text--label font-extrabold text-black">
                                  {student.name ||
                                    "Student"}
                                </h3>

                                <div className="mt-1 flex items-center gap-1">

                                  <School
                                    size={10}
                                    className="shrink-0 text-[#514A3F]"
                                  />

                                  <p className="break-words captain-ride-text--small text-[#5B5248]">
                                    {student.grade ||
                                      "-"}
                                    {" • "}
                                    {student.school ||
                                      student.schoolName ||
                                      "School not available"}
                                  </p>
                                </div>
                              </div>

                              {/* STATUS */}

                              <span
                                className={`flex shrink-0 items-center gap-1 rounded-full px-2 py-1 captain-ride-text--xs font-extrabold ${status.className}`}
                              >
                                <StatusIcon
                                  size={9}
                                />

                                {
                                  status.label
                                }
                              </span>
                            </div>

                            {/* NEXT PICKUP */}

                            {isNext && (
                              <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#FFF0BD] px-2 py-1">

                                <Navigation
                                  size={8}
                                  className="text-[#514A3F]"
                                />

                                <span className="captain-ride-text--xs font-extrabold text-[#171400]">
                                  NEXT PICKUP
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* =================================================
                            LOCATIONS
                        ================================================= */}

                        <div className="mt-3 grid grid-cols-2 gap-2">

                          {/* PICKUP */}

                          <LocationBlock
                            label="Pickup"
                            time={
                              student.pickupTime ||
                              "--"
                            }
                            location={
                              student.pickupLocation ||
                              "--"
                            }
                          />

                          {/* DROP */}

                          <LocationBlock
                            label="Drop"
                            time={
                              student.eveningPickup ||
                              student.dropTime ||
                              "--"
                            }
                            location={
                              student.dropoffLocation ||
                              student.dropLocation ||
                              "--"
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

        {/* =================================================
            BOTTOM NAV
        ================================================= */}

          <nav className="captain-ride-page__nav" aria-label="Main navigation">
            {[
              { icon: Home, label: "Home", path: "/dashboard" },
              { icon: Users, label: "Students", path: "/students" },
              { icon: Clock, label: "Trips", path: "/trips" },
              { icon: User, label: "Profile", path: "/profile" },
            ].map(({ icon: Icon, label, path }) => (
              <button key={path} type="button" className="captain-ride-page__nav-item"
                aria-current={label === "Students" ? "page" : undefined}
                onClick={() => navigate(path)}>
                <span className="captain-ride-page__nav-icon"><Icon size={21} strokeWidth={label === "Students" ? 2.2 : 1.9} aria-hidden="true" /></span>
                <span>{label}</span>
              </button>
            ))}
          </nav>
      </div>
    </div>
  );
}

/* =========================================================
   LOCATION BLOCK
========================================================= */

function LocationBlock({
  label,
  time,
  location,
}) {
  return (
    <div className="min-w-0 rounded-[12px] bg-[#F4F0E8] px-3 py-2.5">

      <div className="flex items-center gap-1.5">

        <MapPin
          size={10}
          className="shrink-0 text-[#514A3F]"
        />

        <p className="captain-ride-text--xs font-extrabold uppercase text-[#5B5248]">
          {label}
        </p>
      </div>

      <p className="mt-1.5 captain-ride-text--small font-extrabold text-black">
        {time}
      </p>

      <p className="mt-0.5 break-words captain-ride-text--xs leading-[1.4] text-[#534C40]">
        {location}
      </p>
    </div>
  );
}

export default Students;
