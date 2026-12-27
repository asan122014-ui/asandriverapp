import { scrollAppTo } from "./layout/appViewport";
import CaptainSystemMonitor from "./components/CaptainSystemMonitor";
import CaptainPermissionReview from "./components/CaptainPermissionReview";
import DailyAttendance from "./components/DailyAttendance";
import CaptainSessionRecovery from "./components/CaptainSessionRecovery";
import { permissionReviewNeeded } from "./utils/captainSystemStatus";
import CaptainForegroundNotices from "./components/CaptainForegroundNotices";
import NotificationAccess, { requestExplainedPushPermission, requestExplainedWebPermission } from "./components/NotificationAccess";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  Toaster,
} from "react-hot-toast";

import {
  getToken, onMessage,
} from "firebase/messaging";

import {
  useJsApiLoader,
} from "@react-google-maps/api";

import {
  Capacitor,
} from "@capacitor/core";

import {
  PushNotifications,
} from "@capacitor/push-notifications";

import {
  messaging,
} from "./firebase";

import axios from "./utils/axiosInstance";

/* =========================================================
   PAGES
========================================================= */

import DriverLogin from "./pages/DriverLogin";
import DriverDashboard from "./pages/DriverDashboard";
import Profile from "./pages/Profile";
import Trips from "./pages/Trips";
import TripDetails from "./pages/TripDetails";
import ActiveTripScreen from "./pages/ActiveTripScreen";
import TripSuccess from "./pages/TripSuccess";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import CaptainTerms from "./pages/CaptainTerms";
import HelpSupport from "./pages/HelpSupport";
import Notifications from "./pages/Notifications";
import VerificationPending from "./pages/VerificationPending";

/* =========================================================
   COMPONENTS
========================================================= */

import ProtectedRoute from "./components/ProtectedRoute";
import DriverOnboarding from "./components/DriverOnboarding";
import { captainPermissionServices } from "./utils/captainPermissionRuntime";
import { CAPTAIN_PERMISSION_REVIEW_KEY, CAPTAIN_PERMISSION_NOTICE_EVENT, requestCaptainOnboardingPermissions } from "./utils/captainOnboardingPermissions";

/* =========================================================
   GOOGLE MAP LIBRARIES
========================================================= */

const LIBRARIES = [
  "marker",
  "places",
];

/* =========================================================
   APP
========================================================= */

function App() {
  const location =
    useLocation();
  const navigate = useNavigate();

  const [showDriverOnboarding, setShowDriverOnboarding] = useState(() => {
    try {
      return localStorage.getItem("asan_driver_onboarding_completed") !== "true";
    } catch (error) {
      console.warn("Unable to read driver onboarding state:", error);
      return true;
    }
  });

  const [onboardingPermissions, setOnboardingPermissions] = useState(false);
  const onboardingBusy = useRef(false);
  const onboardingNotificationChecked = useRef(false);
  const completeDriverOnboarding = async () => {
    if (onboardingBusy.current) return;
    onboardingBusy.current = true;
    try {
      let alreadyCompleted = false;
      try {
        alreadyCompleted = localStorage.getItem("asan_driver_onboarding_completed") === "true";
        // Keep the review recoverable if Android closes the app during a permission dialog.
        if (Capacitor.getPlatform() === "android" && !alreadyCompleted) localStorage.setItem(CAPTAIN_PERMISSION_REVIEW_KEY, "true");
        // Get Started stays one-time; returning users enter review, never the slides again.
        localStorage.setItem("asan_driver_onboarding_completed", "true");
      } catch { /* Storage unavailable; retry saving when permission prompts finish. */ }
      if (Capacitor.getPlatform() === "android" && !alreadyCompleted) {
        setOnboardingPermissions(true);
        const result = await requestCaptainOnboardingPermissions(captainPermissionServices());
        onboardingNotificationChecked.current = result.notificationChecked;
        if (permissionReviewNeeded(result)) navigate("/permissions", { replace: true, state: { onboarding: true } });
        else { try { localStorage.removeItem(CAPTAIN_PERMISSION_REVIEW_KEY); } catch { /* Storage unavailable. */ } }
        if (result.notificationChecked) {
          try { localStorage.setItem("asan_driver_onboarding_notifications_checked", "true"); } catch { /* Storage unavailable. */ }
        }
      }
    } finally {
      try {
        localStorage.setItem("asan_driver_onboarding_completed", "true");
      } catch (error) {
        console.warn("Unable to save driver onboarding state:", error);
      }
      setOnboardingPermissions(false);
      setShowDriverOnboarding(false);
      onboardingBusy.current = false;
    }
  };

  /* =======================================================
     SCROLL TO TOP ON PAGE CHANGE
  ======================================================= */

  useEffect(() => {
    const scrollToTop =
      () => {
        scrollAppTo({
          top: 0,
          left: 0,
          behavior: "auto",
        });

        if (
          document.documentElement
        ) {
          document.documentElement.scrollTop =
            0;

          document.documentElement.scrollLeft =
            0;
        }

        if (
          document.body
        ) {
          document.body.scrollTop =
            0;

          document.body.scrollLeft =
            0;
        }
      };

    scrollToTop();

    const frame =
      requestAnimationFrame(
        scrollToTop
      );

    const timeout =
      window.setTimeout(
        scrollToTop,
        50
      );

    return () => {
      cancelAnimationFrame(
        frame
      );

      window.clearTimeout(
        timeout
      );
    };
  }, [
    location.pathname,
  ]);

  const [sessionRevision,setSessionRevision]=useState(0);
  useEffect(()=>{const update=()=>setSessionRevision(value=>value+1);window.addEventListener('asan:session-updated',update);return ()=>window.removeEventListener('asan:session-updated',update);},[]);
  /* =======================================================
     CURRENT DRIVER SESSION
  ======================================================= */

  const {
    driver,
    accessToken,
    rejectionData,
  } =
    useMemo(() => {
      const token =
        localStorage.getItem(
          "accessToken"
        );

      const storedDriver =
        localStorage.getItem(
          "driver"
        );

      const storedRejection =
        localStorage.getItem(
          "rejectionData"
        );

      let parsedDriver =
        null;

      let parsedRejection =
        null;

      /* =====================================================
         DRIVER
      ===================================================== */

      if (
        storedDriver
      ) {
        try {
          parsedDriver =
            JSON.parse(
              storedDriver
            );
        } catch (
          error
        ) {
          console.error(
            "Invalid stored Driver data:",
            error
          );

          localStorage.removeItem(
            "driver"
          );
        }
      }

      /* =====================================================
         REJECTION
      ===================================================== */

      if (
        storedRejection
      ) {
        try {
          parsedRejection =
            JSON.parse(
              storedRejection
            );
        } catch (
          error
        ) {
          console.error(
            "Invalid stored Driver rejection data:",
            error
          );

          localStorage.removeItem(
            "rejectionData"
          );
        }
      }

      return {
        driver:
          parsedDriver,

        accessToken:
          token,

        rejectionData:
          parsedRejection,
      };
    }, [
      location.pathname, sessionRevision,
    ]);

  /* =======================================================
     DRIVER STATUS
  ======================================================= */

  const driverStatus =
    String(
      driver?.status ||
        ""
    )
      .trim()
      .toLowerCase();

  const hasRejectedState =
    driverStatus ===
      "rejected" ||
    Boolean(
      rejectionData
        ?.rejectionReason
    );

  /* =======================================================
     DEFAULT AUTH ROUTE
  ======================================================= */

  const defaultRoute =
    useMemo(() => {
      /* =====================================================
         NO TOKEN
      ===================================================== */

      if (
        !accessToken
      ) {
        return "/DriverLogin";
      }

      /* =====================================================
         REJECTION STATE

         The Driver document may already be deleted from
         MongoDB, but the old JWT still exists locally.

         VerificationPending will call:

         GET /api/driver-auth/rejection-status

         and display the rejection reason.
      ===================================================== */

      if (
        hasRejectedState
      ) {
        return "/verification-pending";
      }

      /* =====================================================
         TOKEN EXISTS BUT DRIVER LOCAL DATA IS MISSING

         Do not immediately throw the Driver to Sign In.

         VerificationPending can check the backend using the
         existing Driver JWT and determine whether the account
         was rejected.
      ===================================================== */

      if (
        !driver
      ) {
        return "/verification-pending";
      }

      /* =====================================================
         APPROVED
      ===================================================== */

      if (
        driverStatus ===
        "approved"
      ) {
        return "/dashboard";
      }

      /* =====================================================
         PENDING / LEGACY REJECTED / UNKNOWN
      ===================================================== */

      return "/verification-pending";
    }, [
      accessToken,
      driver,
      driverStatus,
      hasRejectedState,
    ]);

  // If onboarding was interrupted, reopen its permission review without rerunning
  // the slides or permission dialogs. Never interrupt a logged-in/active duty.
  useEffect(() => {
    if (Capacitor.getPlatform()!=="android" || showDriverOnboarding || onboardingPermissions || accessToken
      || !["/","/DriverLogin"].includes(location.pathname)) return;
    try {
      if (localStorage.getItem(CAPTAIN_PERMISSION_REVIEW_KEY)==="true") {
        navigate("/permissions",{replace:true,state:{onboarding:true}});
      }
    } catch { /* Storage unavailable. */ }
  },[accessToken,location.pathname,showDriverOnboarding,onboardingPermissions,navigate]);

  // Android may grant notification access from Settings after the initial
  // registration attempt. Re-register only on a real grant transition.
  const [nativePermissionRevision,setNativePermissionRevision] = useState(0);
  useEffect(()=>{
    if(Capacitor.getPlatform()!=="android")return;
    let last, alive=true, sequence=0;
    const check=async()=>{
      const id=++sequence;
      try {
        const value=(await PushNotifications.checkPermissions()).receive;
        if(!alive||id!==sequence)return;
        if(last!==undefined && last!=="granted" && value==="granted") setNativePermissionRevision(previous=>previous+1);
        last=value;
      } catch { /* Permission status will be checked on the next resume. */ }
    };
    const resume=()=>{if(document.visibilityState!=="hidden")void check();};
    void check();window.addEventListener("focus",resume);document.addEventListener("visibilitychange",resume);
    window.addEventListener(CAPTAIN_PERMISSION_NOTICE_EVENT,resume);
    return()=>{alive=false;window.removeEventListener("focus",resume);document.removeEventListener("visibilitychange",resume);
      window.removeEventListener(CAPTAIN_PERMISSION_NOTICE_EVENT,resume);};
  },[]);

  /* =======================================================
     GOOGLE MAPS
  ======================================================= */

  const {
    isLoaded,
    loadError,
  } =
    useJsApiLoader({
      googleMapsApiKey:
        import.meta.env
          .VITE_GOOGLE_MAPS_API_KEY,

      libraries:
        LIBRARIES,
    });

  const [mapsTimedOut, setMapsTimedOut] = useState(false);

  useEffect(() => {
    if (isLoaded) {
      setMapsTimedOut(false);
      return undefined;
    }

    const timeout = window.setTimeout(
      () => setMapsTimedOut(true),
      15000
    );

    return () => window.clearTimeout(timeout);
  }, [isLoaded]);

  /* =======================================================
     FCM / PUSH NOTIFICATIONS
  ======================================================= */

  useEffect(() => {
    /*
      FCM registration is useful while:

      - Driver is pending
      - Driver is approved

      Once the application is rejected, the original Driver
      record is removed. Do not try to save new FCM tokens to
      a deleted Driver account.
    */

    if (
      showDriverOnboarding ||
      onboardingPermissions ||
      !driver?._id ||
      !accessToken ||
      driverStatus ===
        "rejected"
    ) {
      return;
    }

    let cancelled =
      false;

    let registrationListener =
      null;

    let receivedListener = null;
    let actionListener = null;
    let webUnsubscribe = null;
    let registrationErrorListener =
      null;

    /* =====================================================
       SAVE FCM TOKEN
    ===================================================== */

    const saveDriverToken =
      async (
        fcmToken
      ) => {
        try {
          const normalizedToken =
            String(
              fcmToken ||
                ""
            ).trim();

          if (
            !normalizedToken
          ) {
            console.warn(
              "Empty FCM token received"
            );

            return;
          }

          const response =
            await axios.post(
              "/driver/save-token",
              {
                token:
                  normalizedToken,
              }
            );

          if (
            cancelled
          ) {
            return;
          }

          console.log(
            "FCM token saved:",
            response.data
              ?.message ||
              "Token saved successfully"
          );
        } catch (
          error
        ) {
          if (
            cancelled
          ) {
            return;
          }

          /*
            If the Driver has just been rejected while this
            request is in flight, the backend may correctly
            report that the Driver no longer exists.
          */

          console.error(
            "FCM token save failed:",
            error?.response
              ?.data ||
              error
          );
        }
      };

    /* =====================================================
       ANDROID / CAPACITOR PUSH
    ===================================================== */

    const setupNativeNotifications =
      async () => {
        try {
          const permissionResult =
            await (async () => {
              const current = await PushNotifications.checkPermissions();
              let checked = onboardingNotificationChecked.current;
              try { checked ||= localStorage.getItem("asan_driver_onboarding_notifications_checked") === "true"; } catch { /* Storage unavailable. */ }
              return current.receive === "prompt" && !checked ? requestExplainedPushPermission(PushNotifications) : current;
            })();

          if (
            permissionResult.receive !==
            "granted"
          ) {
            console.log(
              "Push notification permission denied"
            );

            return;
          }

          registrationListener =
            await PushNotifications.addListener(
              "registration",

              async (
                token
              ) => {
                if (
                  cancelled
                ) {
                  return;
                }

                console.log(
                  "Android push token received"
                );

                await saveDriverToken(
                  token.value
                );
              }
            );

          registrationErrorListener =
            await PushNotifications.addListener(
              "registrationError",

              (
                error
              ) => {
                if (
                  cancelled
                ) {
                  return;
                }

                console.error(
                  "Push registration failed:",
                  error
                );
              }
            );

          receivedListener = await PushNotifications.addListener("pushNotificationReceived", (notification) => { if (!cancelled) window.dispatchEvent(new CustomEvent("asan:notification", { detail: notification })); });
          actionListener = await PushNotifications.addListener("pushNotificationActionPerformed", (action) => { if (!cancelled) window.dispatchEvent(new CustomEvent("asan:notification-click", { detail: action })); });
          try {
            await PushNotifications.createChannel({ id:"captain_updates",name:"Captain updates",importance:4,visibility:0,sound:"notification_sound.mp3" });
            await PushNotifications.createChannel({ id:"captain_safety",name:"Captain safety alerts",importance:5,visibility:0,sound:"notification_sound.mp3",vibration:true });
          } catch { /* Older Android versions use their default notification channel. */ }
          if (cancelled) { await registrationListener?.remove(); await registrationErrorListener?.remove(); await receivedListener?.remove(); await actionListener?.remove(); return; }
          await PushNotifications.register();
        } catch (
          error
        ) {
          if (
            cancelled
          ) {
            return;
          }

          console.error(
            "Native push notification setup failed:",
            error
          );
        }
      };

    /* =====================================================
       WEB FCM
    ===================================================== */

    const setupWebNotifications =
      async () => {
        try {
          if (
            !messaging
          ) {
            console.log(
              "Firebase Messaging unavailable"
            );

            return;
          }

          if (
            !(
              "Notification" in
              window
            )
          ) {
            console.log(
              "Browser notifications are not supported"
            );

            return;
          }

          let permission =
            Notification.permission;

          if (
            permission ===
            "default"
          ) {
            permission =
              await requestExplainedWebPermission();
          }

          if (
            permission !==
            "granted"
          ) {
            console.log(
              "Notification permission denied"
            );

            return;
          }

          /* =================================================
             WEB PUSH VAPID KEY
          ================================================= */

          const vapidKey =
            import.meta.env
              .VITE_FIREBASE_VAPID_KEY;

          if (
            !vapidKey
          ) {
            console.error(
              "VITE_FIREBASE_VAPID_KEY is missing"
            );

            return;
          }

          const fcmToken =
            await getToken(
              messaging,
              {
                vapidKey,
              }
            );

          if (
            !fcmToken
          ) {
            console.log(
              "No FCM token received"
            );

            return;
          }

          if (
            cancelled
          ) {
            return;
          }

          console.log(
            "Web FCM token received"
          );

          webUnsubscribe = onMessage(messaging, payload => {
            if (!cancelled) window.dispatchEvent(new CustomEvent("asan:notification", { detail: payload }));
          });
          await saveDriverToken(fcmToken);
        } catch (
          error
        ) {
          if (
            cancelled
          ) {
            return;
          }

          console.error(
            "Web FCM setup failed:",
            error
          );
        }
      };

    /* =====================================================
       START PUSH SETUP
    ===================================================== */

    if (
      Capacitor.isNativePlatform()
    ) {
      setupNativeNotifications();
    } else {
      setupWebNotifications();
    }

    /* =====================================================
       CLEANUP
    ===================================================== */

    return () => {
      cancelled =
        true;

      webUnsubscribe?.();
      receivedListener?.remove();
      actionListener?.remove();
      if (
        registrationListener
      ) {
        registrationListener.remove();
      }

      if (
        registrationErrorListener
      ) {
        registrationErrorListener.remove();
      }
    };
  }, [
    driver?._id,
    driverStatus,
    accessToken,
    showDriverOnboarding,
    onboardingPermissions,
    nativePermissionRevision,
  ]);

  /* =======================================================
     MAP LOADING
  ======================================================= */

  if (showDriverOnboarding) {
    return <DriverOnboarding onComplete={completeDriverOnboarding} requestingPermissions={onboardingPermissions} />;
  }

  /* =======================================================
     ROUTES
  ======================================================= */

  return (
    <>
      <CaptainSystemMonitor /><NotificationAccess role="driver" readNotification={(id) => axios.put(`/notifications/${id}/read`)} />
      {accessToken && driver?._id && ["approved","pending"].includes(driverStatus) && <CaptainForegroundNotices key={driver._id} accountId={driver._id} approved={driverStatus === "approved"} /> }
      <Toaster
        position="top-center"
        toastOptions={{ style: { background: "#fffdfa", color: "#171717", border: "1px solid #e9dfce", borderRadius: 12, fontFamily: "ASAN Onboarding Manrope, Segoe UI, sans-serif", fontWeight: 700, fontSize: 13 }, success: { iconTheme: { primary: "#35824b", secondary: "#fffdfa" } }, error: { iconTheme: { primary: "#c64038", secondary: "#fffdfa" } } }}
      />

      {(!isLoaded && (loadError || mapsTimedOut || !import.meta.env.VITE_GOOGLE_MAPS_API_KEY)) && (
        <div
          role="status"
          className="driver-map-unavailable fixed inset-x-3 top-3 z-[100] mx-auto max-w-xl rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 shadow-lg"
        >
          Maps are unavailable. You can keep using the app. Check your connection and try again.
        </div>
      )}

      <Routes>
        <Route path="/system/session" element={<CaptainSessionRecovery />} />
        <Route path="/permissions" element={<CaptainPermissionReview />} />
        <Route path="/daily-attendance" element={<ProtectedRoute><DailyAttendance /></ProtectedRoute>} />

        {/* =================================================
            ROOT
        ================================================= */}

        <Route
          path="/"
          element={
            <Navigate
              to={
                defaultRoute
              }
              replace
            />
          }
        />

        {/* =================================================
            DRIVER AUTH
        ================================================= */}

        <Route
          path="/DriverLogin"
          element={
            <DriverLogin />
          }
        />

        {/* =================================================
            VERIFICATION / REJECTION STATUS

            Keep this route outside ProtectedRoute.

            A rejected Driver's original Driver MongoDB
            document no longer exists, so ProtectedRoute must
            not prevent this page from loading.
        ================================================= */}

        <Route
          path="/verification-pending"
          element={
            accessToken ? (
              <VerificationPending />
            ) : (
              <Navigate
                to="/DriverLogin"
                replace
              />
            )
          }
        />

        {/* =================================================
            DASHBOARD
        ================================================= */}

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DriverDashboard />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            PROFILE
        ================================================= */}

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            STUDENTS
        ================================================= */}

        <Route
          path="/students"
          element={
            <ProtectedRoute>
              <Navigate to="/trips?view=customers" replace />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            TRIPS
        ================================================= */}

        <Route
          path="/trips"
          element={
            <ProtectedRoute>
              <Trips key="trips" />
            </ProtectedRoute>
          }
        />

        <Route path="/payments" element={<ProtectedRoute><Trips key="payments" paymentsOnly /></ProtectedRoute>} />

        {/* =================================================
            TRIP DETAILS
        ================================================= */}

        <Route
          path="/trip-details"
          element={
            <ProtectedRoute>
              <TripDetails />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            ACTIVE TRIP
        ================================================= */}

        <Route
          path="/activetrip"
          element={
            <ProtectedRoute>
              <ActiveTripScreen
                googleMapsLoaded={isLoaded}
                googleMapsError={
                  loadError ||
                  (mapsTimedOut
                    ? new Error("Google Maps did not finish loading.")
                    : null)
                }
              />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            TRIP SUCCESS
        ================================================= */}

        <Route
          path="/trip-success"
          element={
            <ProtectedRoute>
              <TripSuccess />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            NOTIFICATIONS
        ================================================= */}

        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <Notifications />
            </ProtectedRoute>
          }
        />

        {/* =================================================
            PRIVACY POLICY
        ================================================= */}

        <Route
          path="/privacy-policy"
          element={
            <PrivacyPolicy />
          }
        />

        <Route path="/terms-and-conditions" element={<CaptainTerms />} />

        {/* =================================================
            HELP & SUPPORT
        ================================================= */}

        <Route
          path="/help-support"
          element={
            <HelpSupport />
          }
        />

        {/* =================================================
            FALLBACK
        ================================================= */}

        <Route
          path="*"
          element={
            <Navigate
              to={
                defaultRoute
              }
              replace
            />
          }
        />

      </Routes>
    </>
  );
}

export default App;
