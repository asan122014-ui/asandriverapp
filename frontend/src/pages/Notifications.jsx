import { bindSessionSocket } from '../session/session';
import {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

import { useNavigate } from "react-router-dom";

import axios from "../utils/axiosInstance";

import { io } from "socket.io-client";

import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  AlertTriangle,
  Info,
  RefreshCw,
} from "lucide-react";
import "./CaptainNotifications.css";

/* =========================================================
   SOCKET SERVER
========================================================= */

const SOCKET_URL =
  "https://asan-driverapp.onrender.com";

/* =========================================================
   NOTIFICATION SOUND
========================================================= */

const NOTIFICATION_SOUND =
  "/notification.mp3";

/* =========================================================
   NOTIFICATIONS
========================================================= */

function Notifications() {
  const navigate =
    useNavigate();

  /* =======================================================
     STATE
  ======================================================= */

  const [
    notifications,
    setNotifications,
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
     REFS
  ======================================================= */

  const socketRef =
    useRef(null);

  const audioRef =
    useRef(null);

  const isFirstLoad =
    useRef(true);

  const markingAllReadRef =
    useRef(false);

  /* =======================================================
     DRIVER
  ======================================================= */

  const getDriver =
    useCallback(() => {
      try {
        const data =
          localStorage.getItem(
            "driver"
          );

        return data
          ? JSON.parse(data)
          : null;
      } catch (error) {
        console.error(
          "Invalid Driver data:",
          error
        );

        localStorage.removeItem(
          "driver"
        );

        return null;
      }
    }, []);

  /* =======================================================
     INITIALIZE AUDIO

     Important:
     We only create the Audio object here.

     We DO NOT:
     - autoplay it
     - mute/play/pause it
     - preload it manually

     This avoids the localhost cache/media issue.
  ======================================================= */

  useEffect(() => {
    try {
      const audio =
        new Audio(
          NOTIFICATION_SOUND
        );

      audio.preload =
        "none";

      audio.volume =
        1;

      audioRef.current =
        audio;
    } catch (error) {
      console.warn(
        "Notification audio initialization failed:",
        error
      );

      audioRef.current =
        null;
    }

    return () => {
      if (
        audioRef.current
      ) {
        try {
          audioRef.current.pause();

          audioRef.current.currentTime =
            0;
        } catch {
          // Ignore cleanup errors.
        }

        audioRef.current =
          null;
      }
    };
  }, []);

  /* =======================================================
     PLAY NOTIFICATION SOUND
  ======================================================= */

  const playSound =
    useCallback(() => {
      try {
        let audio =
          audioRef.current;

        /*
          If audio object was unavailable,
          create a fresh one.
        */

        if (!audio) {
          audio =
            new Audio(
              NOTIFICATION_SOUND
            );

          audio.preload =
            "none";

          audioRef.current =
            audio;
        }

        /*
          Reset before playing.
        */

        audio.currentTime =
          0;

        const playPromise =
          audio.play();

        if (
          playPromise &&
          typeof playPromise.catch ===
            "function"
        ) {
          playPromise.catch(
            (
              error
            ) => {
              /*
                NotAllowedError simply means
                the browser blocked audio because
                the user has not interacted yet.

                This should not break notifications.
              */

              if (
                error?.name ===
                "NotAllowedError"
              ) {
                console.log(
                  "Notification sound blocked until user interaction."
                );

                return;
              }

              console.warn(
                "Notification sound failed:",
                error?.message ||
                  error
              );
            }
          );
        }
      } catch (error) {
        console.warn(
          "Notification sound error:",
          error?.message ||
            error
        );
      }
    }, []);

  /* =======================================================
     MARK ALL AS READ
  ======================================================= */

  const markAllAsRead =
    useCallback(
      async (
        driverId,
        items
      ) => {
        if (
          !driverId ||
          !Array.isArray(
            items
          )
        ) {
          return;
        }

        const hasUnread =
          items.some(
            (
              notification
            ) =>
              !notification.read
          );

        if (
          !hasUnread
        ) {
          return;
        }

        if (
          markingAllReadRef.current
        ) {
          return;
        }

        markingAllReadRef.current =
          true;

        /*
          Immediately mark them as read
          in frontend state.

          Nothing is removed from the page.
        */

        setNotifications(
          (
            previous
          ) =>
            previous.map(
              (
                notification
              ) => ({
                ...notification,

                read:
                  true,
              })
            )
        );

        try {
          /*
            One request marks all Driver
            notifications as read.

            Backend keeps them stored.

            MongoDB removes them only after
            the configured 4-day TTL.
          */

          await axios.put(
            `/notifications/read-all?driverId=${encodeURIComponent(
              driverId
            )}`
          );

          console.log(
            "✅ Driver notifications marked as read"
          );
        } catch (error) {
          console.error(
            "❌ Mark all notifications read failed:",
            error?.response?.data ||
              error
          );
        } finally {
          markingAllReadRef.current =
            false;
        }
      },
      []
    );

  /* =======================================================
     MARK SINGLE NOTIFICATION AS READ

     Used only when a NEW notification arrives
     while this page is already open.
  ======================================================= */

  const markSingleAsRead =
    useCallback(
      async (
        id
      ) => {
        if (!id) {
          return;
        }

        try {
          await axios.put(
            `/notifications/${id}/read`
          );
        } catch (error) {
          console.error(
            "❌ Mark notification read failed:",
            error?.response?.data ||
              error
          );
        }
      },
      []
    );

  /* =======================================================
     FETCH DRIVER NOTIFICATIONS
  ======================================================= */

  const fetchNotifications =
    useCallback(
      async () => {
        try {
          const driver =
            getDriver();

          const accessToken =
            localStorage.getItem(
              "accessToken"
            );

          if (
            !driver?.driverId ||
            !accessToken
          ) {
            setError(
              "Driver session expired. Please login again."
            );

            return;
          }

          /*
            Backend returns BOTH:
            - read notifications
            - unread notifications

            Therefore read notifications remain
            visible on this page.
          */

          const response =
            await axios.get(
              "/notifications"
            );

          const data =
            Array.isArray(
              response?.data?.data
            )
              ? response.data.data
              : [];

          setNotifications(
            data
          );

          setError("");

          /*
            Opening Notifications means all
            currently available notifications
            are considered viewed.
          */

          await markAllAsRead(
            driver.driverId,
            data
          );
        } catch (error) {
          console.error(
            "❌ Notification fetch error:",
            error?.response?.data ||
              error
          );

          setError(
            error?.response?.data
              ?.message ||
              "Failed to load notifications"
          );
        } finally {
          setLoading(
            false
          );
        }
      },
      [
        getDriver,
        markAllAsRead,
      ]
    );

  /* =======================================================
     INITIAL LOAD
  ======================================================= */

  useEffect(() => {
    let timer;

    const load =
      async () => {
        await fetchNotifications();

        /*
          Prevent existing notifications from
          playing sound when the page initially loads.
        */

        timer =
          setTimeout(
            () => {
              isFirstLoad.current =
                false;
            },
            500
          );
      };

    load();

    return () => {
      if (timer) {
        clearTimeout(
          timer
        );
      }
    };
  }, [
    fetchNotifications,
  ]);

  /* =======================================================
     SOCKET.IO
  ======================================================= */

  useEffect(() => {
    const driver =
      getDriver();

    const token =
      localStorage.getItem(
        "accessToken"
      );

    if (
      !driver?.driverId ||
      !token
    ) {
      return;
    }

    const socket =
      io(
        SOCKET_URL,
        {
          auth: {
            token,
          },

          transports: [
            "polling",
            "websocket",
          ],

          upgrade:
            true,

          rememberUpgrade:
            true,

          reconnection:
            true,

          reconnectionAttempts:
            Infinity,

          reconnectionDelay:
            1000,

          reconnectionDelayMax:
            5000,

          timeout:
            20000,
        }
      );
    const unbindSessionSocket = bindSessionSocket(socket);

    socketRef.current =
      socket;

    /* =====================================================
       CONNECT
    ===================================================== */

    socket.on(
      "connect",
      () => {
        console.log(
          "✅ Notification socket connected:",
          socket.id
        );

        console.log(
          "📡 Notification transport:",
          socket.io.engine
            .transport.name
        );

        socket.emit(
          "join_driver_room",
          {
            driverId:
              driver.driverId,
          }
        );
      }
    );

    /* =====================================================
       UPGRADE
    ===================================================== */

    socket.io.engine.on(
      "upgrade",
      (
        transport
      ) => {
        console.log(
          "⬆️ Notification socket upgraded to:",
          transport.name
        );
      }
    );

    /* =====================================================
       CONNECTION ERROR
    ===================================================== */

    socket.on(
      "connect_error",
      (
        socketError
      ) => {
        console.error(
          "❌ Notification socket error:",
          socketError.message
        );
      }
    );

    /* =====================================================
       NEW NOTIFICATION
    ===================================================== */

    const handleNotification =
      async (
        data
      ) => {
        if (
          !data?._id
        ) {
          return;
        }

        console.log(
          "🔔 New notification:",
          data
        );

        let added =
          false;

        /*
          Driver is already looking at
          Notifications.

          So the notification becomes
          read immediately.

          But it stays visible.
        */

        setNotifications(
          (
            previous
          ) => {
            const exists =
              previous.some(
                (
                  notification
                ) =>
                  notification._id ===
                  data._id
              );

            if (exists) {
              return previous;
            }

            added =
              true;

            return [
              {
                ...data,

                read:
                  true,

                createdAt:
                  data.createdAt ||
                  new Date().toISOString(),
              },

              ...previous,
            ];
          }
        );

        /*
          Persist read:true in MongoDB.
        */

        await markSingleAsRead(
          data._id
        );

        /*
          Play sound only for a genuinely
          new realtime notification.

          Existing notifications never play
          sound when the page loads.
        */

        if (
          added &&
          !isFirstLoad.current
        ) {
          playSound();
        }
      };

    socket.on(
      "new_notification",
      handleNotification
    );

    /* =====================================================
       DISCONNECT
    ===================================================== */

    socket.on(
      "disconnect",
      (
        reason
      ) => {
        console.log(
          "🔌 Notification socket disconnected:",
          reason
        );
      }
    );

    /* =====================================================
       CLEANUP
    ===================================================== */

    return () => {
      socket.off(
        "new_notification",
        handleNotification
      );

      socket.removeAllListeners();

      socket.io.removeAllListeners();

      unbindSessionSocket();
      socket.disconnect();

      socketRef.current =
        null;
    };
  }, [
    getDriver,
    markSingleAsRead,
    playSound,
  ]);

  /* =======================================================
     TIME FORMAT
  ======================================================= */

  const formatTime =
    (
      date
    ) => {
      if (!date) {
        return "";
      }

      const created =
        new Date(date);

      if (
        Number.isNaN(
          created.getTime()
        )
      ) {
        return "";
      }

      const now =
        new Date();

      const difference =
        Math.floor(
          (
            now.getTime() -
            created.getTime()
          ) /
            60000
        );

      if (
        difference <
        1
      ) {
        return "Just now";
      }

      if (
        difference <
        60
      ) {
        return `${difference} min ago`;
      }

      if (
        difference <
        1440
      ) {
        return `${Math.floor(
          difference /
            60
        )} hr ago`;
      }

      return created.toLocaleDateString(
        "en-IN",
        {
          day:
            "2-digit",

          month:
            "short",

          year:
            "numeric",
        }
      );
    };

  /* =======================================================
     PRIORITY STYLE

     ALL NOTIFICATION CARDS ARE WHITE.
  ======================================================= */

  const getPriorityStyle =
    (
      priority
    ) => {
      switch (
        priority
      ) {
        case "high":
          return {
            iconBg:
              "bg-[#FBE7E4]",

            iconColor:
              "text-[#C85E55]",

            label:
              "URGENT",

            labelStyle:
              "bg-[#FBE7E4] text-[#B85149]",

            Icon:
              AlertTriangle,
          };

        case "medium":
          return {
            iconBg:
              "bg-[#FFF0C5]",

            iconColor:
              "text-[#A97000]",

            label:
              "UPDATE",

            labelStyle:
              "bg-[#FFF0C5] text-[#936200]",

            Icon:
              Bell,
          };

        default:
          return {
            iconBg:
              "bg-[#F2EEE7]",

            iconColor:
              "text-[#7E756B]",

            label:
              "INFO",

            labelStyle:
              "bg-[#F1EEE8] text-[#827A71]",

            Icon:
              Info,
          };
      }
    };

  /* =======================================================
     RETRY
  ======================================================= */

  const handleRetry =
    async () => {
      setLoading(
        true
      );

      setError("");

      await fetchNotifications();
    };

  /* =======================================================
     UI
  ======================================================= */

  return (
    <div className="captain-notifications">
      <div className="captain-notifications__shell">
        <header className="captain-notifications__header">
          <div className="captain-notifications__top">
            <button type="button" onClick={() => navigate(-1)} className="captain-notifications__icon-button" aria-label="Go back">
              <ArrowLeft size={21} strokeWidth={2.1} aria-hidden="true" />
            </button>
            <h1>Notifications</h1>
            <button type="button" onClick={handleRetry} disabled={loading} className="captain-notifications__icon-button" aria-label="Refresh notifications">
              <RefreshCw size={19} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
          <p className="captain-notifications__intro">Stay updated with duty alerts, trip changes and important driver information.</p>
        </header>

        <main className="captain-notifications__main" aria-busy={loading}>
          {!loading && !error && (
            <section className="captain-notifications__card captain-notifications__status" aria-label="Notification status">
              <span className="captain-notifications__status-icon"><CheckCircle2 size={21} strokeWidth={2} aria-hidden="true" /></span>
              <div>
                <h2>You're all caught up</h2>
                <p>All notifications have been viewed</p>
              </div>
            </section>
          )}

          <section className="captain-notifications__activity" aria-labelledby="captain-alerts-heading">
            <div className="captain-notifications__section-heading">
              <h2 id="captain-alerts-heading">Your Alerts</h2>
              {!loading && !error && notifications.length > 0 && (
                <p>Alerts remain visible for up to 4 days.</p>
              )}
            </div>

            {loading && (
              <div className="captain-notifications__state" role="status">
                <span className="captain-notifications__spinner" aria-hidden="true" />
                <p>Loading alerts...</p>
              </div>
            )}

            {!loading && error && (
              <div className="captain-notifications__card captain-notifications__state" role="alert">
                <span className="captain-notifications__state-icon captain-notifications__state-icon--urgent">
                  <AlertTriangle size={23} strokeWidth={2} aria-hidden="true" />
                </span>
                <h3>Unable to load notifications</h3>
                <p>{error}</p>
                <button type="button" onClick={handleRetry} className="captain-notifications__retry">Try again</button>
              </div>
            )}

            {!loading && !error && notifications.length === 0 && (
              <div className="captain-notifications__card captain-notifications__state">
                <span className="captain-notifications__state-icon"><Bell size={25} strokeWidth={1.9} aria-hidden="true" /></span>
                <h3>No Notifications</h3>
                <p>New trip assignments, safety alerts and driver updates will appear here.</p>
              </div>
            )}

            {!loading && !error && notifications.length > 0 && (
              <ul className="captain-notifications__list">
                {notifications.map((notification) => {
                  const priority = getPriorityStyle(notification.priority);
                  const Icon = priority.Icon;
                  return (
                    <li key={notification._id} className="captain-notifications__card captain-notifications__alert" data-priority={priority.label.toLowerCase()}>
                      <span className="captain-notifications__alert-icon">
                        <Icon size={21} strokeWidth={1.9} aria-hidden="true" />
                      </span>
                      <div className="captain-notifications__alert-content">
                        <div className="captain-notifications__alert-meta">
                          <span className="captain-notifications__pill">{priority.label}</span>
                          <span className="captain-notifications__time">{formatTime(notification.createdAt)}</span>
                        </div>
                        <h3>{notification.title || "Driver Notification"}</h3>
                        <p>{notification.message}</p>
                        {["CAPTAIN_AVAILABILITY_CONFIRM","CAPTAIN_CUSTOMER_COMING","CAPTAIN_CUSTOMER_NOT_COMING"].includes(notification.notificationKey) && <button className="captain-notifications__retry" type="button" onClick={()=>navigate("/daily-attendance")}>View ride attendance</button>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

export default Notifications;

