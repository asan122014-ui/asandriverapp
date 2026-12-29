import { bindSessionSocket } from '../session/session';
import {
  useState,
  useEffect,
  useRef,
} from "react";

import {
  Sun,
  Cloud,
  Users,
  Clock,
  Home,
  User,
  Receipt,
  Wallet,
  IndianRupee,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  CalendarDays,
  Route,
  MapPin,
} from "lucide-react";
import "./CaptainRidePages.css";
import Students from "./Students";
import CaptainEarningsWallet from '../components/CaptainEarningsWallet';
import { readCaptainPayouts } from '../utils/captainEarningsWallet';

import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import axios from "../utils/axiosInstance";
import { io } from "socket.io-client";

/* =========================================================
   API
========================================================= */

const API =
  "https://asan-driverapp.onrender.com";

/* =========================================================
   TRIPS
========================================================= */

function Trips({ paymentsOnly = false }) {
  const navigate =
    useNavigate();

  /* =======================================================
     STATE
  ======================================================= */

  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get("view");
  const activeTab = paymentsOnly ? "Payments" : requestedTab === "morning" ? "Morning" : requestedTab === "afternoon" ? "Afternoon" : (requestedTab === "customers" || requestedTab === "passengers") ? "Customers" : "All";
  const setActiveTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === "All") next.delete("view");
    else next.set("view", tab.toLowerCase());
    if (tab !== activeTab) setSearchParams(next);
  };

  const [
    tripsData,
    setTripsData,
  ] = useState(
    []
  );

  const [
    invoices,
    setInvoices,
  ] = useState(
    []
  );

  const [payouts, setPayouts] = useState([]);
  const [locationAdjustments, setLocationAdjustments] = useState([]);
  const [adjustmentsHeld, setAdjustmentsHeld] = useState(false);
  const paymentLoad = useRef(0);
  const [invoiceError, setInvoiceError] = useState("");
  const [payoutError, setPayoutError] = useState("");
  const [locationAdjustmentError, setLocationAdjustmentError] = useState("");

  const [
    loading,
    setLoading,
  ] = useState(
    true
  );

  const [
    error,
    setError,
  ] = useState(
    ""
  );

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
          ? JSON.parse(
              stored
            )
          : null;
      } catch (
        error
      ) {
        console.error(
          "Invalid Driver data:",
          error
        );

        return null;
      }
    };

  /* =======================================================
     FETCH TRIPS
  ======================================================= */

  const fetchTrips = async () => {
    const driver = getDriver();
    if (!driver?.driverId) { navigate("/"); return; }
    const loadId = paymentsOnly ? ++paymentLoad.current : null;
    const current = () => !paymentsOnly || (paymentLoad.current === loadId && getDriver()?.driverId === driver.driverId);
    setLoading(true);
    setError("");
    try {
      if (!paymentsOnly) {
        try {
          const { data } = await axios.get(`${API}/api/trip/history/${driver.driverId}`);
          setTripsData(Array.isArray(data?.data) ? data.data : []);
        } catch (error) { setError(error?.response?.data?.message || "Unable to load trip history."); }
      } else {
        await Promise.allSettled([
          (async () => {
            setInvoiceError("");
            try {
              const { data } = await axios.get(`${API}/api/invoices/driver/${driver.driverId}`);
              if (current()) setInvoices(Array.isArray(data?.data) ? data.data : []);
            } catch { if (current()) { setInvoices([]); setInvoiceError("Unable to load invoices. Please retry."); } }
          })(),
          (async () => {
            setPayoutError("");
            setLocationAdjustmentError("");
            try {
              const data = await readCaptainPayouts(async (params) => {
                if (!current()) throw Error("Payment session changed");
                const response = await axios.get(`${API}/api/invoices/driver/payouts`, { params });
                if (!current() || !Array.isArray(response.data?.data) || response.data.data.some(row => row?.driverId !== driver.driverId)) throw Error("Payment owner changed");
                return response.data;
              });
              if (!current()) return;
              setPayouts(Array.isArray(data?.data) ? data.data : []);
              setLocationAdjustments(data.locationAdjustments); setAdjustmentsHeld(data.locationAdjustmentsHeld);
            } catch { if (current()) { setPayouts([]); setLocationAdjustments([]); setAdjustmentsHeld(false); setPayoutError("Unable to load driver payments. Please retry."); } }
          })(),
        ]);
      }
    } finally { if (current()) setLoading(false); }
  };

  /* =======================================================
     LOAD
  ======================================================= */

  useEffect(() => {
    fetchTrips();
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
    socket.on("driver_route_updated", fetchTrips);

    return () => {
      if (paymentsOnly) paymentLoad.current++;
      socket.off("driver_route_updated", fetchTrips);
      unbindSessionSocket();
      socket.disconnect();
    };
  }, [paymentsOnly]);

  /* =======================================================
     TOTAL TRIPS
  ======================================================= */

  const totalTrips =
    Object.keys(
      tripsData.reduce(
        (
          accumulator,
          trip
        ) => {
          const key =
            `${
              trip.tripType
            }-${
              new Date(
                trip.createdAt
              ).toDateString()
            }`;

          accumulator[
            key
          ] =
            true;

          return accumulator;
        },
        {}
      )
    ).length;

  /* =======================================================
     INVOICE SUMMARY
  ======================================================= */

  const totalInvoices = new Set([
    ...invoices.map((invoice) => `invoice:${invoice._id}`),
    ...payouts.map((payout) => payout.invoiceId?._id ? `invoice:${payout.invoiceId._id}` : payout.bookingId?._id ? `booking:${payout.bookingId._id}` : `payout:${payout._id}`),
  ]).size;

  const persistedRoutePayoutRequestIds = new Set(payouts.filter((payout) => payout.payoutType === "location_adjustment").map((payout) => String(payout.locationChangeRequestId || payout.routeChange?.requestId || "")));
  const displayOnlyRoutePayouts = locationAdjustments.flatMap((adjustment) => {
    const requestId = String(adjustment._id || "");
    const driverDistanceCharge = Number(adjustment.distanceCharge || 0);
    const isPaid = adjustment.paid ?? Boolean(adjustment.paymentId);
    if (!requestId || !isPaid || driverDistanceCharge <= 0 || persistedRoutePayoutRequestIds.has(requestId)) return [];
    const totalPaise = Math.round(driverDistanceCharge * 100);
    const midServicePaise = Math.round(totalPaise / 2);
    const serviceDate = adjustment.paidAt || adjustment.appliedAt;
    const locationLabel = adjustment.locationType === "home" ? "Home pickup" : "School drop-off";
    const routeChange = {
      requestId,
      locationType: adjustment.locationType,
      address: adjustment.address,
      oldDistanceKm: Number(adjustment.oldDistanceKm || 0),
      newDistanceKm: Number(adjustment.newDistanceKm || 0),
      remainingServiceDays: Number(adjustment.remainingServiceDays || 0),
      driverDistanceCharge,
    };
    return [
      { installment: "mid_service", amount: midServicePaise / 100 },
      { installment: "service_complete", amount: (totalPaise - midServicePaise) / 100 },
    ].map((installment) => ({
      _id: `route-${requestId}-${installment.installment}`,
      locationChangeRequestId: requestId,
      payoutType: "location_adjustment",
      status: "Pending",
      ...installment,
      serviceName: `${adjustment.childName || "Child"} · ${locationLabel} route change`,
      serviceMonth: serviceDate ? new Date(serviceDate).toISOString().slice(0, 7) : "",
      serviceReference: `RC-${requestId.slice(-6).toUpperCase()}`,
      routeChange,
      proofAvailable: false,
    }));
  });
  const displayPayouts = [...payouts, ...displayOnlyRoutePayouts];
  const displayedRoutePayoutRequestIds = new Set(displayPayouts.filter((payout) => payout.payoutType === "location_adjustment").map((payout) => String(payout.locationChangeRequestId || payout.routeChange?.requestId || "")));
  const routeUpdatesWithoutInstallments = locationAdjustments.filter((adjustment) => !displayedRoutePayoutRequestIds.has(String(adjustment._id)));

  /* =======================================================
     FILTER TRIPS
  ======================================================= */

  const filteredTrips =
    activeTab ===
    "All"
      ? tripsData
      : activeTab ===
          "Payments" || activeTab === "Customers"
      ? []
      : tripsData.filter(
          (
            trip
          ) =>
            trip?.tripType
              ?.toLowerCase() ===
            activeTab.toLowerCase()
        );

  /* =======================================================
     GROUP TRIPS

     Groups multiple student trip records
     into one trip card per trip type/date.
  ======================================================= */

  const groupedTrips =
    Object.values(
      filteredTrips.reduce(
        (
          accumulator,
          trip
        ) => {
          const key =
            `${
              trip.tripType
            }-${
              new Date(
                trip.createdAt
              ).toDateString()
            }`;

          if (
            !accumulator[
              key
            ]
          ) {
            accumulator[
              key
            ] = {
              ...trip,

              totalStudents:
                0,

              paymentsReceived:
                0,
            };
          }

          accumulator[
            key
          ].totalStudents +=
            1;

          if (trip.paymentReceived) {
            accumulator[key].paymentsReceived += 1;
          }

          return accumulator;
        },
        {}
      )
    );

  /* =======================================================
     TRIP STATUS
  ======================================================= */

  const getTripStatus =
    (
      status = ""
    ) => {
      const normalized =
        String(
          status
        )
          .trim()
          .toLowerCase();

      switch (
        normalized
      ) {
        case "completed":
          return {
            label:
              "COMPLETED",

            className:
              "bg-[#EDF6EB] text-[#4E854A]",
          };

        case "in progress":
        case "in_progress":
        case "in-progress":
          return {
            label:
              "IN PROGRESS",

            className:
              "bg-[#EAF2FF] text-[#5577A8]",
          };

        case "delayed":
          return {
            label:
              "DELAYED",

            className:
              "bg-[#FFF0C5] text-[#936200]",
          };

        case "cancelled":
          return {
            label:
              "CANCELLED",

            className:
              "bg-[#FBE7E4] text-[#B85149]",
          };

        default:
          return {
            label:
              status ||
              "NOT STARTED",

            className:
              "bg-[#F2EEE7] text-[#756D64]",
          };
      }
    };

  /* =======================================================
     INVOICE STATUS
  ======================================================= */

  const getInvoiceStatus =
    (
      status = ""
    ) => {
      const normalized =
        String(
          status
        )
          .trim()
          .toLowerCase();

      switch (
        normalized
      ) {
        case "paid":
        case "success":
          return {
            label:
              "PAID",

            className:
              "bg-[#EDF6EB] text-[#4E854A]",
          };

        case "overdue":
          return {
            label:
              "OVERDUE",

            className:
              "bg-[#FBE7E4] text-[#B85149]",
          };

        default:
          return {
            label:
              "PENDING",

            className:
              "bg-[#FFF0C5] text-[#936200]",
          };
      }
    };

  /* =======================================================
     FORMAT DATE
  ======================================================= */

  const formatDate =
    (
      date
    ) => {
      if (!date) {
        return "-";
      }

      return new Date(
        date
      ).toLocaleDateString(
        "en-IN",
        {
          day:
            "numeric",

          month:
            "short",

          year:
            "numeric",
        }
      );
    };

  /* =======================================================
     FORMAT MONTH
  ======================================================= */

  const formatMonth =
    (
      month
    ) => {
      if (!month) {
        return "-";
      }

      try {
        return new Date(
          `${month}-01`
        ).toLocaleString(
          "en-IN",
          {
            month:
              "long",

            year:
              "numeric",
          }
        );
      } catch {
        return month;
      }
    };

  /* =======================================================
     LOADING
  ======================================================= */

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

            {paymentsOnly ? <Wallet size={13} className="text-[#171717]" /> : <Route size={13} className="text-[#171717]" />}

            <p className="captain-ride-text--small font-extrabold tracking-[0.16em] text-[#171717]">
              {paymentsOnly ? "EARNINGS & PAYOUTS" : "DRIVER HISTORY"}
            </p>
          </div>

          <h1 className="mt-2 captain-ride-text--heading font-extrabold text-black">
            {paymentsOnly ? "Payments" : "My Trips"}
          </h1>

          <p className="mt-1.5 max-w-[310px] captain-ride-text--body leading-[1.6] text-[#534C40]">
            {paymentsOnly ? "Track your earnings, scheduled installments and route adjustments." : "Review completed duties and your assigned customers."}
          </p>
        </header>

        {/* =================================================
            CONTENT
        ================================================= */}

        <main className="captain-ride-page__main">
          {paymentsOnly && <CaptainEarningsWallet payouts={payouts} loading={loading} error={payoutError} refresh={fetchTrips} adjustmentsHeld={adjustmentsHeld} />}
          {!paymentsOnly && (
            <>
              <div className="captain-ride-page__tabs captain-ride-page__tabs--section" role="group" aria-label="Trip sections">
                <button type="button" className="captain-ride-page__tab" aria-pressed={activeTab !== "Customers"} onClick={() => { if (activeTab === "Customers") setActiveTab("All"); }}>Trips</button>
                <button type="button" className="captain-ride-page__tab" aria-pressed={activeTab === "Customers"} onClick={() => setActiveTab("Customers")}>Customers</button>
              </div>
              {activeTab !== "Customers" && (
                <div className="captain-ride-page__tabs captain-ride-page__tabs--filters" role="group" aria-label="Trip filters">
                  {["All", "Morning", "Afternoon"].map(tab => (
                    <button key={tab} type="button" className="captain-ride-page__tab" aria-pressed={activeTab === tab} onClick={() => setActiveTab(tab)}>{tab}</button>
                  ))}
                </div>
              )}
            </>
          )}
          {activeTab === "Customers" ? <Students /> : loading ? (
            <div className="py-12 text-center" role="status">
              <div className="mx-auto h-9 w-9 rounded-full border-[3px] border-[#FFD400] border-t-transparent animate-spin" />
              <p className="mt-3 captain-ride-text--body text-[#534C40]">{paymentsOnly ? "Loading payments..." : "Loading trip history..."}</p>
            </div>
          ) : <>


          {/* =================================================
              SUMMARY
          ================================================= */}

          <section className="mt-3 rounded-[20px] border border-[#E9DFCE] bg-[#FFFDFA] p-3.5 captain-ride-page__card">

            <p className="px-1 captain-ride-text--small font-extrabold tracking-[0.14em] text-[#5B5248]">
              OVERVIEW
            </p>

            <div className={paymentsOnly ? "mt-3 grid grid-cols-2 gap-2" : "mt-3"}>

              {/* TRIPS */}
              {!paymentsOnly && (
              <div className="rounded-[14px] bg-[#F4F0E8] px-2.5 py-3">

                <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#FFF0BD] captain-ride-page__icon">

                  <Route
                    size={14}
                    className="text-[#514A3F]"
                  />
                </div>

                <p className="mt-2 captain-ride-text--section font-extrabold text-black">
                  {totalTrips}
                </p>

                <p className="captain-ride-text--xs font-bold text-[#5B5248]">
                  TRIPS
                </p>
              </div>

              )}
              {/* INVOICES */}
              {paymentsOnly && <>
              <div className="col-span-2 rounded-[14px] bg-[#F4F0E8] px-2.5 py-3">

                <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#EDF6EB]">

                  <Receipt
                    size={14}
                    className="text-[#4E854A]"
                  />
                </div>

                <p className="mt-2 captain-ride-text--section font-extrabold text-black">
                  {invoiceError ? "—" : totalInvoices}
                </p>

                <p className="captain-ride-text--xs font-bold text-[#5B5248]">
                  {invoiceError ? "INVOICES UNAVAILABLE" : totalInvoices === 0 ? "NO SERVICE RECORDS YET" : "SERVICE RECORDS"}
                </p>
              </div>

              </>}
            </div>
          </section>

          {paymentsOnly && (invoiceError || payoutError || locationAdjustmentError) && (
            <div role="alert" className="mt-3 rounded-[14px] border border-[#F0D1CC] bg-[#FFFDFA] px-3 py-2.5 captain-ride-text--small leading-normal text-[#A64D45]">
              {invoiceError && <p>Invoices: {invoiceError}</p>}
              {payoutError && <p>Driver payments: {payoutError}</p>}
              {locationAdjustmentError && <p>Parent route changes: {locationAdjustmentError}</p>}
              <button type="button" onClick={fetchTrips} className="mt-1 font-extrabold underline">RETRY</button>
            </div>
          )}

          {/* =================================================
              TABS
          ================================================= */}

          {/* =================================================
              SECTION TITLE
          ================================================= */}

          <div className="mb-3 mt-5 px-1">

            <p className="captain-ride-text--small font-extrabold tracking-[0.15em] text-[#171717]">
              {activeTab ===
              "Payments"
                ? "PAYMENT RECORDS"
                : "TRIP HISTORY"}
            </p>

            <div className="mt-1 flex flex-wrap items-end justify-between gap-2">

              <h2 className="captain-ride-text--section font-extrabold text-black">

                {activeTab ===
                "Payments"
                  ? "Payments & adjustments"
                  : activeTab ===
                      "All"
                  ? "Recent Trips"
                  : `${activeTab} Trips`}
              </h2>

              <span className="captain-ride-text--small font-bold text-[#5B5248]">

                {activeTab ===
                "Payments"
                  ? `${displayPayouts.length} INSTALLMENTS · ${locationAdjustments.length} ROUTE CHANGES`
                  : `${groupedTrips.length} TOTAL`}
              </span>
            </div>
          </div>

          {/* =================================================
              ERROR
          ================================================= */}

          {!paymentsOnly && error && (
            <div className="mb-3 rounded-[17px] border border-[#F0D1CC] bg-[#FFFDFA] p-4 text-center captain-ride-page__card">

              <AlertCircle
                size={20}
                className="mx-auto text-[#C85E55]"
              />

              <p className="mt-2 captain-ride-text--body font-extrabold text-[#A64D45]">
                Unable to load trips
              </p>

              <p className="mt-1 captain-ride-text--small leading-normal text-[#9A756F]">
                {error}
              </p>

              <button
                type="button"
                onClick={
                  fetchTrips
                }
                className="mt-3 rounded-[11px] bg-[#FFD400] px-4 py-2.5 captain-ride-text--small font-extrabold text-black"
              >
                TRY AGAIN
              </button>
            </div>
          )}

          {/* =================================================
              TRIPS
          ================================================= */}

          {!paymentsOnly ? (
            <>

              {/* EMPTY */}

              {!error &&
                groupedTrips.length ===
                  0 && (
                  <div className="rounded-[20px] border border-[#E9DFCE] bg-[#FFFDFA] py-12 text-center captain-ride-page__card">

                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[15px] bg-[#FFF0BD] captain-ride-page__icon">

                      <Route
                        size={20}
                        className="text-[#514A3F]"
                      />
                    </div>

                    <h3 className="mt-3 captain-ride-text--label font-extrabold text-black">
                      No trips found
                    </h3>

                    <p className="mt-1 captain-ride-text--small text-[#5B5248]">
                      Your completed trips will appear here.
                    </p>
                  </div>
                )}

              {/* TRIP LIST */}

              {!error &&
                groupedTrips.length >
                  0 && (
                  <div className="space-y-2.5">

                    {groupedTrips.map(
                      (
                        trip
                      ) => {
                        const status =
                          getTripStatus(
                            trip.status
                          );

                        const isMorning =
                          String(
                            trip.tripType ||
                              ""
                          ).toLowerCase() ===
                          "morning";

                        const driver =
                          getDriver();

                        return (
                          <button
                            key={`${trip.tripType}-${new Date(
                              trip.createdAt
                            ).toDateString()}`}
                            type="button"
                            onClick={() =>
                              navigate(
                                "/trip-details",
                                {
                                  state: {
                                    driverId:
                                      driver?.driverId,

                                    tripType:
                                      trip.tripType,

                                    tripDate:
                                      trip.createdAt,
                                  },
                                }
                              )
                            }
                            className="w-full rounded-[18px] border border-[#E9DFCE] bg-[#FFFDFA] p-4 text-left captain-ride-page__card"
                          >

                            {/* HEADER */}

                            <div className="flex items-start gap-3">

                              {/* ICON */}

                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#FFF0BD] captain-ride-page__icon">

                                {isMorning ? (
                                  <Cloud
                                    size={18}
                                    className="text-[#514A3F]"
                                  />
                                ) : (
                                  <Sun
                                    size={18}
                                    className="text-[#514A3F]"
                                  />
                                )}
                              </div>

                              {/* DETAILS */}

                              <div className="min-w-0 flex-1">

                                <div className="flex items-start justify-between gap-2 flex-wrap">

                                  <div>

                                    <p className="captain-ride-text--small font-extrabold tracking-[0.12em] text-[#5B5248]">
                                      DUTY HISTORY
                                    </p>

                                    <h3 className="mt-1 captain-ride-text--label font-extrabold capitalize text-black">
                                      {trip.tripType} Trip
                                    </h3>
                                  </div>

                                  <span
                                    className={`rounded-full px-2 py-1 max-w-full captain-ride-text--xs font-extrabold ${status.className}`}
                                  >
                                    {
                                      status.label
                                    }
                                  </span>
                                </div>

                                <div className="mt-1.5 flex items-center gap-1.5">

                                  <CalendarDays
                                    size={10}
                                    className="text-[#514A3F]"
                                  />

                                  <span className="captain-ride-text--small font-semibold text-[#534C40]">
                                    {formatDate(
                                      trip.createdAt
                                    )}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* STATS */}

                            <div className="mt-3 grid grid-cols-2 gap-2">

                              <div className="flex items-center gap-2 rounded-[11px] bg-[#F4F0E8] px-3 py-2.5">

                                <Users
                                  size={13}
                                  className="text-[#514A3F]"
                                />

                                <div>

                                  <p className="captain-ride-text--small font-extrabold text-black">
                                    {
                                      trip.totalStudents
                                    }
                                  </p>

                                  <p className="captain-ride-text--xs text-[#5B5248]">
                                    {trip.totalStudents === 1 ? "Customer" : "Customers"}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 rounded-[11px] bg-[#F4F0E8] px-3 py-2.5">

                                <Clock
                                  size={13}
                                  className="text-[#514A3F]"
                                />

                                <div>

                                  <p className="captain-ride-text--small font-extrabold text-black">
                                    {trip.duration ||
                                      "N/A"}
                                  </p>

                                  <p className="captain-ride-text--xs text-[#5B5248]">
                                    Minutes
                                  </p>
                                </div>
                              </div>
                            </div>

                            {/* FOOTER */}

                            <div className="mt-3 flex items-center justify-between border-t border-[#E9DFCE] pt-3">

                              <p className="captain-ride-text--small font-semibold text-[#534C40]">
                                View customer trip details
                              </p>

                              <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#FFF0BD] captain-ride-page__icon">

                                <ChevronRight
                                  size={14}
                                  className="text-[#514A3F]"
                                />
                              </div>
                            </div>
                          </button>
                        );
                      }
                    )}
                  </div>
                )}
            </>
          ) : (
            /* =================================================
               INVOICES
            ================================================= */

            <>
              {/* EMPTY */}

              {displayPayouts.length === 0 && locationAdjustments.length === 0 && (
                <div className="rounded-[20px] border border-[#E9DFCE] bg-[#FFFDFA] py-12 text-center captain-ride-page__card">

                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[15px] bg-[#FFF0BD] captain-ride-page__icon">

                    <Receipt
                      size={20}
                      className="text-[#514A3F]"
                    />
                  </div>

                  <h3 className="mt-3 captain-ride-text--label font-extrabold text-black">
                    {payoutError || locationAdjustmentError ? "Payment records unavailable" : "No payment records yet"}
                  </h3>

                  <p className="mt-1 captain-ride-text--small text-[#5B5248]">
                    {payoutError || locationAdjustmentError || "Monthly driver installments and parent-paid route adjustments will appear here."}
                  </p>
                </div>
              )}

              {routeUpdatesWithoutInstallments.length > 0 && (
                <section className="mb-3 rounded-[18px] border border-[#E9DFCE] bg-[#FFFDFA] p-4 captain-ride-page__card">
                  <div className="mb-3">
                    <p className="captain-ride-text--small font-extrabold tracking-[0.12em] text-[#5B5248]">ROUTE UPDATES</p>
                    <h3 className="mt-1 captain-ride-text--label font-extrabold text-black">Changed locations</h3>
                    <p className="mt-1 captain-ride-text--small leading-normal text-[#534C40]">Any added driver distance charge appears in the scheduled installments below.</p>
                  </div>
                  <div className="space-y-2.5">
                    {routeUpdatesWithoutInstallments.map((adjustment) => {
                      const paid = adjustment.paid ?? Boolean(adjustment.paymentId);
                      const driverDistancePaise = Math.round(Number(adjustment.distanceCharge || 0) * 100);
                      const midServiceAmount = Math.round(driverDistancePaise / 2) / 100;
                      const serviceEndAmount = (driverDistancePaise - Math.round(driverDistancePaise / 2)) / 100;
                      const locationLabel = adjustment.locationType === "home" ? "Home pickup" : "School drop-off";
                      return (
                        <article key={adjustment._id} className="rounded-[14px] border border-[#E9DFCE] bg-[#FFFDF8] p-3">
                          <div className="flex items-start justify-between gap-2 flex-wrap">
                            <div className="flex min-w-0 items-start gap-2">
                              <MapPin size={13} className="mt-0.5 shrink-0 text-[#514A3F]" />
                              <div className="min-w-0">
                                <p className="captain-ride-text--small font-extrabold text-black">{adjustment.childName} · {locationLabel}</p>
                                <p className="mt-1 break-words captain-ride-text--small leading-normal text-[#746B61]">{adjustment.address || "Updated location"}</p>
                              </div>
                            </div>
                            <span className={`rounded-full px-2 py-1 max-w-full captain-ride-text--xs font-extrabold ${paid ? "bg-[#E8F5EB] text-[#347344]" : "bg-[#F3F1ED] text-[#766F66]"}`}>
                              {Number(adjustment.distanceCharge || 0) > 0 ? "PAYOUT SCHEDULED" : "NO EXTRA CHARGE"}
                            </span>
                          </div>
                          <div className="mt-2 grid grid-cols-2 gap-2">
                            <InvoiceItem label="Route distance" value={`${Number(adjustment.oldDistanceKm || 0).toFixed(2)} km → ${Number(adjustment.newDistanceKm || 0).toFixed(2)} km`} />
                            <InvoiceItem label="Extra distance" value={`${Number(adjustment.addedDistanceKm || 0).toFixed(2)} km`} />
                            {paid && <InvoiceItem label="Remaining service days" value={`${Number(adjustment.remainingServiceDays || 0).toFixed(1)} days`} />}
                            <InvoiceItem label="New monthly price" value={`₹${Number(adjustment.newMonthlyPrice || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} />
                          </div>
                          {paid && (
                            <div className="mt-2 rounded-[11px] bg-[#EDF6EB] px-3 py-2.5">
                              <div className="flex justify-between gap-2 captain-ride-text--small">
                                <span className="text-[#52715B]">Distance charges</span>
                                <strong className="text-[#2F7041]">₹{Number(adjustment.distanceCharge || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                              </div>
                              <div className="mt-2 space-y-1 border-t border-[#D8EBDD] pt-2 captain-ride-text--xs text-[#52715B]">
                                <div className="flex justify-between gap-2"><span>After half the service</span><strong>₹{midServiceAmount.toFixed(2)}</strong></div>
                                <div className="flex justify-between gap-2"><span>At service end</span><strong>₹{serviceEndAmount.toFixed(2)}</strong></div>
                              </div>
                            </div>
                          )}
                          {!paid && adjustment.appliedAt && <p className="mt-2 captain-ride-text--xs text-[#5B5248]">Route updated {formatDate(adjustment.appliedAt)}. No adjustment payment was due.</p>}
                        </article>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* INVOICE LIST */}

              {displayPayouts.length >
                0 && (
                <div className="space-y-2.5">

                  {displayPayouts.map(
                    (
                      payout
                    ) => {
                      const invoice = payout.invoiceId || {};
                      const status = payout.sourceStatus === "needs_review" ? {label:"UNDER REVIEW",className:"bg-[#FFF0C5] text-[#936200]"} : payout.status === "Paid" ? {label:"RECORDED PAID",className:"bg-[#EDF6EB] text-[#4E854A]"} : getInvoiceStatus(payout.status);

                      return (
                        <section
                          key={
                            payout._id
                          }
                          className="rounded-[18px] border border-[#E9DFCE] bg-[#FFFDFA] p-4 captain-ride-page__card"
                        >

                          {/* HEADER */}

                          <div className="flex items-start gap-3">

                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[#FFF0BD] captain-ride-page__icon">

                              <Receipt
                                size={16}
                                className="text-[#514A3F]"
                              />
                            </div>

                            <div className="min-w-0 flex-1">

                              <div className="flex items-start justify-between gap-2 flex-wrap">

                                <div>

                                  <p className="captain-ride-text--small font-extrabold tracking-[0.12em] text-[#5B5248]">
                                    {payout.installment === "mid_service" ? "AFTER HALF THE SERVICE" : "AT SERVICE END"}
                                  </p>

                                  <h3 className="mt-1 captain-ride-text--label font-extrabold text-black">
                                    {payout.serviceReference || invoice.invoiceNumber || "Monthly service"}
                                  </h3>
                                </div>

                                <span
                                  className={`rounded-full px-2 py-1 captain-ride-text--xs font-extrabold ${status.className}`}
                                >
                                  {
                                    status.label
                                  }
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* DETAILS */}

                          <div className="mt-3 grid grid-cols-2 gap-2">

                            {/* STUDENT */}

                            <InvoiceItem
                              label="Customer"
                              value={
                                payout.serviceName || invoice.childId
                                  ?.name ||
                                "Not Available"
                              }
                            />

                            {/* MONTH */}

                            <InvoiceItem
                              label="Month"
                              value={
                                formatMonth(
                                  payout.serviceMonth || invoice.month
                                )
                              }
                            />

                            {/* AMOUNT */}

                            <div className="rounded-[12px] bg-[#F4F0E8] px-3 py-2.5">

                              <div className="flex items-center gap-1">

                                <IndianRupee
                                  size={10}
                                  className="text-[#514A3F]"
                                />

                                <p className="captain-ride-text--xs font-bold text-[#5B5248]">
                                  DRIVER DISTANCE CHARGES
                                </p>
                              </div>

                              <p className="mt-1 captain-ride-text--body font-extrabold text-black">
                                  ₹
                                {Number(payout.amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </p>
                            </div>

                          </div>

                          {payout.payoutType === "location_adjustment" && payout.routeChange && (
                            <p className="mt-2 rounded-[11px] bg-[#F4F0E8] px-3 py-2 captain-ride-text--xs font-semibold text-[#746B61]">
                              Route distance {Number(payout.routeChange.oldDistanceKm || 0).toFixed(2)} km → {Number(payout.routeChange.newDistanceKm || 0).toFixed(2)} km · Added {Math.max(0, Number(payout.routeChange.newDistanceKm || 0) - Number(payout.routeChange.oldDistanceKm || 0)).toFixed(2)} km
                            </p>
                          )}

                          {payout.status === "Paid" && payout.sourceStatus !== "needs_review" && payout.paidAt && (
                              <div className="mt-2 flex items-center gap-2 rounded-[11px] bg-[#EDF6EB] px-3 py-2">

                                <CheckCircle2
                                  size={12}
                                  className="text-[#4E854A]"
                                />

                                <p className="captain-ride-text--small font-bold text-[#4E854A]">
                                  Recorded paid on{" "}
                                  {formatDate(
                                    payout.paidAt
                                  )}
                                </p>
                              </div>
                            )}

                          {payout.proofAvailable && (
                            <div className="mt-2 rounded-[11px] bg-[#F5F3EF] px-3 py-2">
                              <p className="captain-ride-text--xs font-bold uppercase text-[#5B5248]">Payment confirmation</p>
                              <button type="button" className="mt-1 captain-ride-text--small font-bold text-[#514A3F]" onClick={async () => { try { const { data } = await axios.get(`${API}/api/invoices/driver/payouts/${payout._id}/proof`, { responseType: "blob" }); const url = URL.createObjectURL(data); const tab = window.open(url, "_blank", "noopener,noreferrer"); if (!tab) URL.revokeObjectURL(url); else setTimeout(() => URL.revokeObjectURL(url), 60000); } catch (proofError) { console.error("Could not open payout proof", proofError); } }}>View transfer receipt</button>
                            </div>
                          )}
                        </section>
                      );
                    }
                  )}
                </div>
              )}
            </>
          )}
          </>}
        </main>
        </div>

        {/* =================================================
            BOTTOM NAV
        ================================================= */}

          <nav className="captain-ride-page__nav" aria-label="Main navigation">
            {[
              { icon: Home, label: "Home", path: "/dashboard" },
              { icon: Clock, label: "Trips", path: "/trips" },
              { icon: Wallet, label: "Payments", path: "/payments" },
              { icon: User, label: "Profile", path: "/profile" },
            ].map(({ icon: Icon, label, path }) => (
              <button key={path} type="button" className="captain-ride-page__nav-item"
                aria-current={label === (paymentsOnly ? "Payments" : "Trips") ? "page" : undefined}
                onClick={() => navigate(path)}>
                <span className="captain-ride-page__nav-icon"><Icon size={21} strokeWidth={label === (paymentsOnly ? "Payments" : "Trips") ? 2.2 : 1.9} aria-hidden="true" /></span>
                <span>{label}</span>
              </button>
            ))}
          </nav>
      </div>
    </div>
  );
}

/* =========================================================
   INVOICE ITEM
========================================================= */

function InvoiceItem({
  label,
  value,
}) {
  return (
    <div className="rounded-[12px] bg-[#F4F0E8] px-3 py-2.5">

      <p className="captain-ride-text--xs font-bold uppercase text-[#5B5248]">
        {label}
      </p>

      <p className="mt-1 break-words captain-ride-text--small font-extrabold leading-[1.4] text-black">
        {value ||
          "Not Available"}
      </p>
    </div>
  );
}

export default Trips;
