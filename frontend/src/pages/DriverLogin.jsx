import { scrollAppTo } from "../layout/appViewport";
import {
  useEffect,
  useRef,
  useState,
  Children,
  cloneElement,
  isValidElement,
} from "react";

import {
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  ArrowLeft,
  ArrowRight, MapPin, IdCard, ClipboardCheck, Camera as CameraIcon, MailCheck, Upload,
  CheckCircle2,
  RefreshCw,
  FolderOpen,
} from "lucide-react";

import toast from "react-hot-toast";

import autoIcon from "../assets/auto.jpg";
import axios from "../utils/axiosInstance";
import MapPicker from "../components/MapPicker";
import CaptainAuthFirstStep from "../components/CaptainAuthFirstStep";
import { hasAcceptedCaptainAgreement, recordCaptainAgreement } from "../utils/captainLegalDocuments";
import { registrationUploadError, registrationVerificationOptions, registrationFailureMessage, registrationChallenge } from "../utils/captainRegistrationOtp";
import CaptainEmailVerified from "../components/CaptainEmailVerified";
import CaptainLoginOtp from "../components/CaptainLoginOtp";
import SignupCameraCapture from "../components/SignupCameraCapture";
import { Camera, CameraSource, CameraResultType, CameraDirection } from "@capacitor/camera";
import { Capacitor } from "@capacitor/core";
import { signupHistoryStep, signupHistoryState, canAdvanceSignup } from "../utils/signupFlow";
import { IDENTITY_TYPES, identityUploadAllowed, nextIdentitySelection } from "../utils/identityUploadSelection";
import { registrationErrors as getRegistrationErrors, uploadError, validOtp, normalizeCredential } from "../utils/driverRegistrationValidation";

/* =========================================================
   DRIVER LOGIN / SIGNUP
========================================================= */

function DriverLogin() {
  const navigate =
    useNavigate();

  /* =======================================================
     COMMON
  ======================================================= */

  const [
    loading,
    setLoading,
  ] =
    useState(false);

  const [accepted, setAccepted] = useState(() => hasAcceptedCaptainAgreement(localStorage));
  const [agreementError, setAgreementError] = useState("");
  const acceptAgreement = (checked) => {
    if (!checked || accepted) return;
    if (recordCaptainAgreement(localStorage, checked)) { setAccepted(true); setAgreementError(""); }
    else setAgreementError("Could not save your agreement. Please try again.");
  };
  const requireAgreement = () => {
    if (hasAcceptedCaptainAgreement(localStorage)) return true;
    setAccepted(false); setAgreementError("Please read and accept the Terms & Conditions and Privacy Policy.");
    toast.error("Please accept the Terms & Conditions and Privacy Policy to continue."); return false;
  };
  const location = useLocation();
  const signupFlow = useRef(null);
  if (!signupFlow.current) signupFlow.current = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2);
  const activeSignupStep = signupHistoryStep(location.state, signupFlow.current);
  const activeTab = activeSignupStep ? "signup" : "login";
  const signupStep = activeSignupStep || 1;
  const locationKeyRef = useRef(location.key);
  locationKeyRef.current = location.key;
  const setSignupStep = (step) => {
    if (canAdvanceSignup(activeSignupStep, step)) navigate(location.pathname, { state: signupHistoryState(signupFlow.current, step) });
  };
  const startSignup = () => setSignupStep(1);
  const backSignup = () => {
    if (!loading && activeSignupStep) navigate(-1);
  };

  /* =======================================================
     LOGIN
  ======================================================= */

  const [reviewAccess, setReviewAccess] = useState(false);
  const [loginOtpError, setLoginOtpError] = useState("");

  const [
    loginEmail,
    setLoginEmail,
  ] =
    useState("");

  const [
    loginOtp,
    setLoginOtp,
  ] =
    useState("");

  const [
    loginOtpSent,
    setLoginOtpSent,
  ] =
    useState(false);

  const [
    loginResendTimer,
    setLoginResendTimer,
  ] =
    useState(0);

  /* =======================================================
     SIGNUP
  ======================================================= */



  const [
    name,
    setName,
  ] =
    useState("");

  const [
    phone,
    setPhone,
  ] =
    useState("");

  const [
    email,
    setEmail,
  ] =
    useState("");

  const [
    address,
    setAddress,
  ] =
    useState("");

  const [
    latitude,
    setLatitude,
  ] =
    useState(null);

  const [
    longitude,
    setLongitude,
  ] =
    useState(null);

  /* =======================================================
     VEHICLE
  ======================================================= */

  const [
    vehicleNumber,
    setVehicleNumber,
  ] =
    useState("");

  const [
    vehicleType,
    setVehicleType,
  ] =
    useState("");

  const [
    licenseNumber,
    setLicenseNumber,
  ] =
    useState("");

  /* =======================================================
     IDENTITY
  ======================================================= */

  const [
    selectedId,
    setSelectedId,
  ] =
    useState("");

  /* =======================================================
     FILES
  ======================================================= */

  const [
    licenseFront,
    setLicenseFront,
  ] =
    useState(null);

  const [
    licenseBack,
    setLicenseBack,
  ] =
    useState(null);

  const [
    rcFront,
    setRcFront,
  ] =
    useState(null);

  const [
    rcBack,
    setRcBack,
  ] =
    useState(null);

  const [
    insuranceFile,
    setInsuranceFile,
  ] =
    useState(null);

  const [
    idFront,
    setIdFront,
  ] =
    useState(null);

  const [
    idBack,
    setIdBack,
  ] =
    useState(null);

  const [
    profilePhoto,
    setProfilePhoto,
  ] =
    useState(null);

  /* =======================================================
     REGISTRATION OTP
  ======================================================= */

  const [registerProof, setRegisterProof] = useState(null);
  const [
    registerOtp,
    setRegisterOtp,
  ] =
    useState("");

  const [
    registerResendTimer,
    setRegisterResendTimer,
  ] =
    useState(0);

  /* =======================================================
     FILE REFS
  ======================================================= */

  const licenseFrontRef =
    useRef(null);

  const licenseBackRef =
    useRef(null);

  const rcFrontRef =
    useRef(null);

  const rcBackRef =
    useRef(null);

  const insuranceRef =
    useRef(null);

  const idFrontRef =
    useRef(null);

  const idBackRef =
    useRef(null);

  const profilePhotoRef =
    useRef(null);

  /* =======================================================
     VALIDATION
  ======================================================= */

  const isValidEmail = (
    value
  ) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      String(
        value || ""
      )
        .trim()
        .toLowerCase()
    );

  const [attemptedStep, setAttemptedStep] = useState(0);
  const [registrationServerError, setRegistrationServerError] = useState("");
  useEffect(() => {
    setAttemptedStep(0);
    setRegistrationServerError("");
  }, [location.key]);
  const [verifiedRegistration, setVerifiedRegistration] = useState(null);
  const registrationErrors = getRegistrationErrors({ name, phone, email, licenseNumber, vehicleNumber, vehicleType });
  const isValidName = () => !registrationErrors.name;
  const isValidPhone = () => !registrationErrors.phone;
  const isValidOtp = validOtp;
  const isValidLicenseNumber = () => !registrationErrors.licenseNumber;
  const isValidVehicleNumber = () => !registrationErrors.vehicleNumber;
  const isValidVehicleType = () => !registrationErrors.vehicleType;
  const uploadLabels = {"licenseFront": "License front", "licenseBack": "License back", "rcFront": "RC front", "rcBack": "RC back", "insurance": "Insurance certificate", "idFront": "Identity document front", "idBack": "Identity document back"};
  const requiredUploads = { licenseFront, licenseBack, rcFront, rcBack, insurance: insuranceFile, idFront, idBack, profilePhoto };
  const stepErrors = {
    1: [registrationErrors.name, registrationErrors.phone, registrationErrors.email],
    2: [!address.trim() || !Number.isFinite(latitude) || !Number.isFinite(longitude) ? "Select your home location on the map." : ""],
    3: [registrationErrors.licenseNumber, registrationErrors.vehicleNumber, registrationErrors.vehicleType, ...["licenseFront", "licenseBack", "rcFront", "rcBack", "insurance"].map((key) => uploadError(requiredUploads[key]) ? `${uploadLabels[key]}: ${uploadError(requiredUploads[key])}` : "")],
    4: [!selectedId ? "Select your identity document type." : "", ...["idFront", "idBack"].map((key) => uploadError(requiredUploads[key]) ? `${uploadLabels[key]}: ${uploadError(requiredUploads[key])}` : "")],
    6: [registrationErrors.email, uploadError(profilePhoto), registrationUploadError(requiredUploads)],
    7: [!validOtp(registerOtp) ? "Enter the 6-digit verification code using numbers only." : ""],
  };
  const identityTypeRef = useRef("");
  const canUploadIdentity = identityUploadAllowed(selectedId);
  const selectIdentity = (type) => {
    const next = nextIdentitySelection(identityTypeRef.current, type);
    if (!next.clearUploads) return;
    identityTypeRef.current = next.type;
    setSelectedId(next.type);
    setIdFront(null);
    setIdBack(null);
  };
  const saveIdentityFile = (expectedType, setter, file) => {
    if (identityUploadAllowed(expectedType) && identityTypeRef.current === expectedType) setter(file);
  };
  const continueSignup = (step) => {
    if (!requireAgreement()) return;
    setAttemptedStep(step);
    setRegistrationServerError("");
    if (!(stepErrors[step] || []).some(Boolean)) setSignupStep(step + 1);
  };

  /* =======================================================
     STEP VALIDATION
  ======================================================= */

  const isStep1Valid =
    isValidName(
      name
    ) &&
    isValidPhone(
      phone
    ) &&
    isValidEmail(
      email
    );

  const isStep2Valid =
    typeof latitude ===
      "number" &&
    typeof longitude ===
      "number" &&
    address.trim() !==
      "";

  const isStep3Valid =
    Boolean(
      licenseFront
    ) &&
    Boolean(
      licenseBack
    ) &&
    Boolean(
      rcFront
    ) &&
    Boolean(
      rcBack
    ) &&
    Boolean(
      insuranceFile
    ) &&
    isValidVehicleNumber(
      vehicleNumber
    ) &&
    isValidVehicleType(
      vehicleType
    ) &&
    isValidLicenseNumber(
      licenseNumber
    );

  const isStep4Valid =
    Boolean(
      selectedId
    ) &&
    Boolean(
      idFront
    ) &&
    Boolean(
      idBack
    );

  /* =======================================================
     OTP TIMERS
  ======================================================= */

  useEffect(() => {
    if (
      loginResendTimer <=
      0
    ) {
      return;
    }

    const interval =
      setInterval(
        () => {
          setLoginResendTimer(
            (
              previous
            ) =>
              Math.max(
                previous -
                  1,
                0
              )
          );
        },
        1000
      );

    return () =>
      clearInterval(
        interval
      );
  }, [
    loginResendTimer,
  ]);

  useEffect(() => {
    if (
      registerResendTimer <=
      0
    ) {
      return;
    }

    const interval =
      setInterval(
        () => {
          setRegisterResendTimer(
            (
              previous
            ) =>
              Math.max(
                previous -
                  1,
                0
              )
          );
        },
        1000
      );

    return () =>
      clearInterval(
        interval
      );
  }, [
    registerResendTimer,
  ]);

  /* =======================================================
     SAVE SESSION
  ======================================================= */

  const saveDriverSession = (
    token,
    driver
  ) => {
    localStorage.setItem(
      "accessToken",
      token
    );

    localStorage.setItem(
      "driver",
      JSON.stringify(
        driver
      )
    );

    localStorage.removeItem(
      "refreshToken"
    );
  };

  /* =======================================================
     ROUTE DRIVER
  ======================================================= */

  const completedSignupRoute = useRef(null);
  useEffect(() => {
    if (activeSignupStep === 0 && completedSignupRoute.current) {
      const target = completedSignupRoute.current;
      completedSignupRoute.current = null;
      navigate(target, { replace: true });
    }
  }, [activeSignupStep, navigate]);

  const routeDriver = (driver) => {
    const target = driver?.status === "approved" ? "/dashboard" : "/verification-pending";
    // Collapse the in-memory signup history after successful signup so Android Back
    // cannot walk through completed registration screens from the dashboard.
    if (activeSignupStep > 0) {
      completedSignupRoute.current = target;
      navigate(-activeSignupStep);
      return;
    }
    navigate(target, { replace: true });
  };

  /* =======================================================
     LOGIN - SEND OTP
  ======================================================= */

  const handleSendLoginOtp =
    async () => {
      if (!requireAgreement()) return;
      setLoginOtpError("");
      const normalizedEmail =
        loginEmail
          .trim()
          .toLowerCase();

      if (
        !isValidEmail(
          normalizedEmail
        )
      ) {
        toast.error(
          "Enter a valid email address"
        );

        return;
      }

      try {
        setLoading(
          true
        );

        const res =
          await axios.post(
            "/driver-auth/send-login-otp",
            {
              email:
                normalizedEmail,
            }
          );

        if (
          !res.data
            ?.success
        ) {
          toast.error(
            res.data
              ?.message ||
              "Unable to send OTP"
          );

          return;
        }

        setReviewAccess(res.data?.reviewAccess === true);
        setLoginOtpSent(
          true
        );

        setLoginOtp(
          ""
        );

        setLoginResendTimer(
          60
        );

        toast.success(
          res.data?.message || "OTP sent to your email"
        );
      } catch (
        error
      ) {
        setLoginOtpError(error?.response?.data?.message || "Unable to send OTP. Please try again.");
        console.error(
          "SEND LOGIN OTP ERROR:",
          error?.response
            ?.data ||
            error
        );

        toast.error(
          error?.response
            ?.data
            ?.message ||
            "Failed to send OTP"
        );
      } finally {
        setLoading(
          false
        );
      }
    };

  /* =======================================================
     LOGIN - VERIFY OTP
  ======================================================= */

  const handleVerifyLoginOtp =
    async () => {
      if (!requireAgreement()) return;
      setLoginOtpError("");
      if (
        !isValidOtp(
          loginOtp
        )
      ) {
        toast.error(
          "Enter a valid 6-digit OTP"
        );

        return;
      }

      try {
        setLoading(
          true
        );

        const res =
          await axios.post(
            "/driver-auth/verify-login-otp",
            {
              email:
                loginEmail
                  .trim()
                  .toLowerCase(),

              otp:
                loginOtp,
            }
          );

        const token =
          res.data
            ?.token;

        const driver =
          res.data
            ?.data;

        if (
          !res.data
            ?.success ||
          !token ||
          !driver
        ) {
          setLoginOtpError(res.data?.message || "Login failed");
          toast.error(
            res.data
              ?.message ||
              "Login failed"
          );

          return;
        }

        saveDriverSession(
          token,
          driver
        );

        setVerifiedRegistration({ driver, email: loginEmail.trim().toLowerCase(), signIn: true });
      } catch (
        error
      ) {
        setLoginOtpError(error?.response?.data?.message || "OTP verification failed. Please try again.");
        console.error(
          "VERIFY LOGIN OTP ERROR:",
          error?.response
            ?.data ||
            error
        );

        toast.error(
          error?.response
            ?.data
            ?.message ||
            "OTP verification failed"
        );
      } finally {
        setLoading(
          false
        );
      }
    };

  /* =======================================================
     SIGNUP - SEND OTP
  ======================================================= */

  const handleSendRegisterOtp =
    async () => {
      if (!requireAgreement()) return;
      setAttemptedStep(6);
      setRegistrationServerError("");
      if ((stepErrors[6] || []).some(Boolean)) return;
      if ([1, 2, 3, 4].some(step => (stepErrors[step] || []).some(Boolean))) {
        setRegistrationServerError("Review your earlier registration details using Back before continuing.");
        return;
      }
      const requestKey = location.key;
      const requestedEmail = email.trim().toLowerCase();

      if (
        !profilePhoto
      ) {
        toast.error(
          "Upload your profile photo"
        );

        return;
      }

      try {
        setLoading(
          true
        );

        const res =
          await axios.post(
            "/driver-auth/send-register-otp",
            {
              email:
                email
                  .trim()
                  .toLowerCase(),
            }
          );

        if (
          !res.data
            ?.success
        ) {
          toast.error(
            res.data
              ?.message ||
              "Unable to send OTP"
          );

          return;
        }

        const proof = registrationChallenge(res.data, requestedEmail);
        if (!proof) { setRegistrationServerError("The verification request was not confirmed. Please request a new code."); return; }
        setRegisterProof(proof);
        setRegisterOtp("");

        setRegisterResendTimer(
          60
        );

        if (locationKeyRef.current === requestKey && signupStep === 6) setSignupStep(7);

        toast.success(
          "OTP sent to your email"
        );
      } catch (
        error
      ) {
        setRegistrationServerError(error?.response?.data?.code === "OTP_DELIVERY_FAILED" ? "We could not send a verification code. Check your email address in step 1 and try again." : error?.response?.data?.message || "Unable to submit. Please try again.");
        console.error(
          "SEND REGISTER OTP ERROR:",
          error?.response
            ?.data ||
            error
        );

        toast.error(
          error?.response
            ?.data
            ?.message ||
            "Failed to send registration OTP"
        );
      } finally {
        setLoading(
          false
        );
      }
    };

  /* =======================================================
     SIGNUP - VERIFY OTP + CREATE DRIVER
  ======================================================= */

  const handleCompleteRegistration =
    async () => {
      if (!requireAgreement()) return;
      setAttemptedStep(7);
      setRegistrationServerError("");
      if ((stepErrors[7] || []).some(Boolean)) return;
      if (!registerProof || registerProof.email !== email.trim().toLowerCase()) { setRegistrationServerError("Request a new OTP for your current email address."); return; }
      if ([1, 2, 3, 4, 6].some(step => (stepErrors[step] || []).some(Boolean))) {
        setRegistrationServerError("Review your earlier registration details using Back before continuing.");
        return;
      }

      if (
        !isValidOtp(
          registerOtp
        )
      ) {
        toast.error(
          "Enter a valid 6-digit OTP"
        );

        return;
      }

      if (
        !isStep1Valid ||
        !isStep2Valid ||
        !isStep3Valid ||
        !isStep4Valid
      ) {
        toast.error(
          "Registration information is incomplete"
        );

        return;
      }

      try {
        setLoading(
          true
        );

        const formData =
          new FormData();

        formData.append(
          "otp",
          registerOtp
        );
        formData.append("challengeId", registerProof.challengeId);

        formData.append(
          "name",
          name.trim()
        );

        formData.append(
          "phone",
          phone
        );

        formData.append(
          "email",
          email
            .trim()
            .toLowerCase()
        );

        formData.append(
          "address",
          address.trim()
        );

        formData.append(
          "latitude",
          String(
            latitude
          )
        );

        formData.append(
          "longitude",
          String(
            longitude
          )
        );

        formData.append(
          "vehicleNumber",
          vehicleNumber
            .trim()
            .toUpperCase()
        );

        formData.append(
          "vehicleType",
          vehicleType.trim()
        );

        formData.append(
          "vehicleModel",
          ""
        );

        formData.append(
          "licenseNumber",
          licenseNumber
            .trim()
            .toUpperCase()
        );

        formData.append(
          "licenseFront",
          licenseFront
        );

        formData.append(
          "licenseBack",
          licenseBack
        );

        formData.append(
          "rcFront",
          rcFront
        );

        formData.append(
          "rcBack",
          rcBack
        );

        formData.append(
          "insurance",
          insuranceFile
        );

        formData.append(
          "idFront",
          idFront
        );

        formData.append(
          "idBack",
          idBack
        );

        if (
          profilePhoto
        ) {
          formData.append(
            "profilePhoto",
            profilePhoto
          );
        }

        const res =
          await axios.post(
            "/driver-auth/verify-register-otp",
            formData,
            registrationVerificationOptions
          );

        const token =
          res.data
            ?.token;

        const driver =
          res.data
            ?.data;

        if (
          !res.data
            ?.success ||
          !token ||
          !driver
        ) {
          toast.error(
            res.data
              ?.message ||
              "Registration failed"
          );

          return;
        }

        saveDriverSession(
          token,
          driver
        );

        setVerifiedRegistration({ driver, email: email.trim().toLowerCase() });
      } catch (
        error
      ) {
        const message = registrationFailureMessage(error);
        setRegistrationServerError(message);
        toast.error(message);
      } finally {
        setLoading(
          false
        );
      }
    };

  /* =======================================================
     EXISTING SESSION
  ======================================================= */

  useEffect(() => {
    const token =
      localStorage.getItem(
        "accessToken"
      );

    if (
      !token
    ) {
      return;
    }

    const restoreSession =
      async () => {
        try {
          const res =
            await axios.get(
              "/driver-auth/me"
            );

          const driver =
            res.data
              ?.data;

          if (
            !driver
          ) {
            return;
          }

          localStorage.setItem(
            "driver",
            JSON.stringify(
              driver
            )
          );

          routeDriver(
            driver
          );
        } catch (
          error
        ) {
          console.error(
            "SESSION RESTORE ERROR:",
            error
          );
        }
      };

    restoreSession();
  }, []);

  /* =======================================================
     UI
  ======================================================= */

  useEffect(() => {
    scrollAppTo({ top: 0, left: 0, behavior: "instant" });
  }, [activeTab, loginOtpSent, signupStep, verifiedRegistration]);

  const inputClass =
    "mt-2 h-[54px] w-full rounded-[15px] border border-[#E8DED0] bg-white px-4 text-base font-semibold text-black outline-none transition placeholder:text-[#B3AAA0] focus:border-[#D9A534]";

  if (verifiedRegistration) {
    return <CaptainEmailVerified email={verifiedRegistration.email} signIn={verifiedRegistration.signIn} onContinue={() => routeDriver(verifiedRegistration.driver)} />;
  }

  if (activeTab === "login" && loginOtpSent) {
    const changeEmail = () => { setLoginOtpSent(false); setLoginOtp(""); setLoginOtpError(""); setReviewAccess(false); };
    return <CaptainLoginOtp email={loginEmail} otp={loginOtp} loading={loading} resendTimer={loginResendTimer}
      reviewAccess={reviewAccess} error={loginOtpError}
      onOtpChange={value => { setLoginOtp(value); setLoginOtpError(""); }} onVerify={handleVerifyLoginOtp}
      onResend={handleSendLoginOtp} onChangeEmail={changeEmail}
      onCreateAccount={() => { changeEmail(); startSignup(); }} />;
  }

  if ((activeTab === "login" && !loginOtpSent) || (activeTab === "signup" && signupStep === 1)) {
    const signup = activeTab === "signup";
    return <CaptainAuthFirstStep
      signup={signup} loading={loading} loginEmail={loginEmail} setLoginEmail={setLoginEmail}
      accepted={accepted} onAcceptAgreement={acceptAgreement} agreementError={agreementError}
      canSendOtp={isValidEmail(loginEmail)} onSendOtp={handleSendLoginOtp}
      name={name} setName={setName} phone={phone} setPhone={setPhone} email={email} setEmail={setEmail}
      errors={registrationErrors} attempted={attemptedStep === 1} serverError={registrationServerError}
      onContinue={() => continueSignup(1)}
      onSwitch={signup ? backSignup : startSignup}
      onBack={signup ? backSignup : undefined}
    />;
  }

  if (activeTab === "signup" && signupStep > 1) {
    return <main className="captain-auth captain-auth--signup captain-auth--later">
      <div className="captain-auth__inner">
        <header className="captain-auth__header">
          <button type="button" className="captain-auth__back" aria-label="Previous signup step" disabled={loading} onClick={backSignup}><ArrowLeft size={26} strokeWidth={2} /></button>
          <img className="captain-auth__signin-logo" src="/onboarding/ASAN_Captain_Logo_Final.png" alt="ASAN Rides Captain" width={2169} height={725}/>
          <div className="captain-auth__progress">
            <p>Step {signupStep} of 7</p>
            <div aria-label={`Registration step ${signupStep} of 7`} className="captain-auth__segments">
              {Array.from({ length: 7 }, (_, i) => <span key={i} className={i + 1 === signupStep ? "is-current" : i + 1 < signupStep ? "is-complete" : ""} />)}
            </div>
          </div>
        </header>
        <div className="captain-auth__stage">
          {registrationServerError && <p role="alert" className="captain-auth__error">{registrationServerError}</p>}
          {attemptedStep === signupStep && (stepErrors[signupStep] || []).some(Boolean) && <div role="alert" className="mb-4 mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700"><p className="font-bold">Please correct these details:</p><ul className="mt-1 list-disc pl-5">{(stepErrors[signupStep] || []).filter(Boolean).map((message) => <li key={message}>{message}</li>)}</ul></div>}
                  {/* STEP 2 */}

                  {signupStep === 2 && (
                    <StepFrame
                      eyebrow="HOME BASE"
                      title="Set Your Home Location"
                      description="Choose your home location so ASAN can map your assigned duty area accurately."

                    >
                      <div className="captain-auth__location-card overflow-hidden rounded-[17px] border border-[#E8DED0] bg-white p-2">
                        <MapPicker
                          initialLocation={address && Number.isFinite(latitude) && Number.isFinite(longitude) ? { address, latitude, longitude } : null}
                          onChange={(
                            location
                          ) => {
                            setAddress(
                              location
                                ?.address ||
                                ""
                            );

                            setLatitude(
                              location
                                ?.latitude ??
                                null
                            );

                            setLongitude(
                              location
                                ?.longitude ??
                                null
                            );
                          }}
                        />
                      </div>

                      {address && (
                        <div className="mt-4 rounded-[15px] border border-[#DCEAD8] bg-[#F5FBF3] p-4">
                          <p className="text-xs font-black tracking-[0.1em] text-[#4E854A]">
                            SELECTED LOCATION
                          </p>

                          <p className="mt-2 text-sm leading-[1.6] text-[#6F7E6D]">
                            {address}
                          </p>
                        </div>
                      )}

                      <ContinueButton disabled={loading} onClick={() => continueSignup(2)}
                      />
                    </StepFrame>
                  )}

                  {/* STEP 3 */}

                  {signupStep === 3 && (
                    <StepFrame
                      eyebrow="VEHICLE & LICENSE"
                      title="Vehicle & License Details"
                      description="Upload the required Driver and vehicle documents for verification."

                    >
                      <div className="grid grid-cols-2 gap-2">
                        <UploadField showMissing={attemptedStep === signupStep}
                          title="License Front"
                          file={
                            licenseFront
                          }
                          inputRef={
                            licenseFrontRef
                          }
                          setFile={
                            setLicenseFront
                          }
                        />

                        <UploadField showMissing={attemptedStep === signupStep}
                          title="License Back"
                          file={
                            licenseBack
                          }
                          inputRef={
                            licenseBackRef
                          }
                          setFile={
                            setLicenseBack
                          }
                        />
                      </div>

                      <FieldLabel label="LICENSE NUMBER" error={registrationErrors.licenseNumber} showError={attemptedStep === 3}>
                        <input
                          type="text"
                          placeholder="e.g. TS0920200012345"
                          value={licenseNumber}
                          onChange={(e) =>
                            setLicenseNumber(
                              e.target.value.toUpperCase()
                            )
                          }
                          className={inputClass}
                        />
                      </FieldLabel>

                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <UploadField showMissing={attemptedStep === signupStep}
                          title="RC Front"
                          file={
                            rcFront
                          }
                          inputRef={
                            rcFrontRef
                          }
                          setFile={
                            setRcFront
                          }
                        />

                        <UploadField showMissing={attemptedStep === signupStep}
                          title="RC Back"
                          file={
                            rcBack
                          }
                          inputRef={
                            rcBackRef
                          }
                          setFile={
                            setRcBack
                          }
                        />
                      </div>

                      <FieldLabel label="VEHICLE NUMBER" error={registrationErrors.vehicleNumber} showError={attemptedStep === 3}>
                        <input
                          type="text"
                          placeholder="TS09AB1234"
                          value={vehicleNumber}
                          onChange={(e) =>
                            setVehicleNumber(
                              e.target.value.toUpperCase()
                            )
                          }
                          className={inputClass}
                        />
                      </FieldLabel>

                      <fieldset className="captain-auth__vehicle-picker" aria-describedby={attemptedStep === 3 && registrationErrors.vehicleType ? "vehicle-type-error" : undefined}>
                        <legend>Vehicle type</legend>
                        <div className="captain-auth__vehicle-options">
                          {["Auto", "Van"].map(type => (
                            <button key={type} type="button" aria-pressed={vehicleType === type} className="captain-auth__identity-choice captain-auth__vehicle-option" onClick={() => setVehicleType(type)}>
                              {type}{vehicleType === type && <CheckCircle2 size={16} aria-hidden="true" />}
                            </button>
                          ))}
                        </div>
                        {attemptedStep === 3 && registrationErrors.vehicleType && <p id="vehicle-type-error" role="alert" className="mt-2 text-sm text-red-700">{registrationErrors.vehicleType}</p>}
                      </fieldset>



                      <div className="mt-4">
                        <UploadField showMissing={attemptedStep === signupStep}
                          title="Insurance Certificate"
                          file={
                            insuranceFile
                          }
                          inputRef={
                            insuranceRef
                          }
                          setFile={
                            setInsuranceFile
                          }
                          wide
                        />
                      </div>

                      <ContinueButton disabled={loading} onClick={() => continueSignup(3)}
                      />
                    </StepFrame>
                  )}

                  {/* STEP 4 */}

                  {signupStep === 4 && (
                    <StepFrame
                      eyebrow="IDENTITY"
                      title="Verify Your Identity"
                      description="Choose the identity document you are submitting and upload both sides."

                    >
                      <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2">
                        {IDENTITY_TYPES.map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => selectIdentity(type)}
                            aria-pressed={selectedId === type}
                            className={`captain-auth__identity-choice border px-2 font-bold transition ${
                              selectedId === type
                                ? "border-[#E8B949] bg-[#FFF3D3] text-black"
                                : "border-[#EEE4D5] bg-white text-[#8C8276]"
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <UploadField showMissing={attemptedStep === signupStep}
                          key={selectedId + "-front"}
                          disabled={!canUploadIdentity}
                          title="ID Front"
                          file={idFront}
                          inputRef={
                            idFrontRef
                          }
                          setFile={(file) => saveIdentityFile(selectedId, setIdFront, file)}
                        />

                        <UploadField showMissing={attemptedStep === signupStep}
                          key={selectedId + "-back"}
                          disabled={!canUploadIdentity}
                          title="ID Back"
                          file={idBack}
                          inputRef={
                            idBackRef
                          }
                          setFile={(file) => saveIdentityFile(selectedId, setIdBack, file)}
                        />
                      </div>

                      <p className="captain-auth__identity-hint" role="status">{canUploadIdentity ? "Changing the document type clears any existing ID uploads." : "Select a document type to enable ID uploads."}</p>
                      <ContinueButton disabled={loading} onClick={() => continueSignup(4)}
                      />
                    </StepFrame>
                  )}

                  {/* STEP 5 */}

                  {signupStep === 5 && (
                    <StepFrame
                      eyebrow="REVIEW"
                      title="Review Your Details"
                      description="Review your details before moving to email verification."

                    >
                      <div className="space-y-2">
                        <ReviewItem
                          label="Name"
                          value={name}
                        />

                        <ReviewItem
                          label="Phone"
                          value={phone}
                        />

                        <ReviewItem
                          label="Email"
                          value={email}
                        />

                        <ReviewItem
                          label="Address"
                          value={address}
                        />

                        <ReviewItem
                          label="Vehicle"
                          value={vehicleNumber}
                        />

                        <ReviewItem
                          label="Vehicle Type"
                          value={vehicleType}
                        />

                        <ReviewItem
                          label="License"
                          value={licenseNumber}
                        />
                      </div>

                      <ContinueButton
                        onClick={() =>
                          setSignupStep(6)
                        }
                      />
                    </StepFrame>
                  )}

                  {/* STEP 6 */}

                  {signupStep === 6 && (
                    <StepFrame
                      eyebrow="PROFILE PHOTO"
                      title="Add Your Profile Photo"
                      description="Upload a clear recent photo before we verify your email."

                    >
                      <UploadField showMissing={attemptedStep === signupStep}
                        title="Profile Photo"
                        file={
                          profilePhoto
                        }
                        inputRef={
                          profilePhotoRef
                        }
                        setFile={
                          setProfilePhoto
                        }
                        circular
                        wide
                      />

                      <button
                        type="button"
                        disabled={
                          loading
                        }
                        onClick={
                          handleSendRegisterOtp
                        }
                        className="captain-auth__submit mt-5"
                      >
                        {loading
                          ? "Sending OTP..."
                          : "Verify Email & Continue"}
                      </button>
                    </StepFrame>
                  )}

                  {/* STEP 7 */}

                  {signupStep === 7 && (
                    <StepFrame
                      eyebrow="EMAIL VERIFICATION"
                      title="Verify Your Email"
                      description="Enter the OTP we sent to your registered email."

                    >
                      <div className="captain-auth__otp-card">
                        <p className="text-xs font-black tracking-[0.1em] text-[#A0968A]">
                          OTP SENT TO
                        </p>

                        <p className="mt-1 break-all text-sm font-black text-black">
                          {email}
                        </p>
                      </div>

                      <FieldLabel label="6-DIGIT OTP" error={!validOtp(registerOtp) ? "Enter the 6-digit verification code using numbers only." : ""} showError={attemptedStep === 7}>

                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={registerOtp}
                          onChange={(e) =>
                            setRegisterOtp(
                              e.target.value
                                .replace(
                                  /\D/g,
                                  ""
                                )
                                .slice(
                                  0,
                                  6
                                )
                            )
                          }
                          placeholder="000000"
                          className="captain-auth__otp-input"
                        />
                      </FieldLabel>

                      <button
                        type="button"
                        disabled={
                          loading
                        }
                        onClick={
                          handleCompleteRegistration
                        }
                        className="captain-auth__submit mt-5"
                      >
                        {loading
                          ? "Creating Account..."
                          : "Verify & Create Account"}
                      </button>

                      <button
                        type="button"
                        disabled={
                          loading ||
                          registerResendTimer >
                            0
                        }
                        onClick={
                          handleSendRegisterOtp
                        }
                        className="captain-auth__resend"
                      >
                        <RefreshCw
                          size={13}
                        />

                        {registerResendTimer > 0
                          ? `RESEND IN ${registerResendTimer}s`
                          : "RESEND OTP"}
                      </button>

                      <div className="mt-5 flex items-start gap-2 rounded-[14px] border border-[#DCEAD8] bg-[#F5FBF3] p-3">
                        <CheckCircle2
                          size={15}
                          className="mt-0.5 shrink-0 text-[#4E854A]"
                        />

                        <p className="text-xs leading-[1.6] text-[#5D755A]">
                          Your Driver account is created only after successful OTP verification.
                        </p>
                      </div>
                    </StepFrame>
                  )}
        </div>
      </div>
    </main>;
  }

  return null;
}

/* =========================================================
   STEP FRAME
========================================================= */

function StepFrame({ eyebrow, title, description, children }) {
  const icons = { "HOME BASE": MapPin, "IDENTITY": IdCard,
    "REVIEW": ClipboardCheck, "PROFILE PHOTO": CameraIcon, "EMAIL VERIFICATION": MailCheck };
  const Icon = icons[eyebrow] || CheckCircle2;
  return <section className="captain-auth__step-frame">
    <div className="captain-auth__stage-copy">
      <h2>{title}</h2>
      <p>{description}</p>
      {eyebrow !== "VEHICLE & LICENSE" && <div aria-hidden="true" className="captain-auth__stage-art"><Icon /></div>}
    </div>
    <div className="captain-auth__stage-fields">{children}</div>
  </section>;
}

/* =========================================================
   FIELD LABEL
========================================================= */

function FieldLabel({ label, children, error, showError = false }) {
  const [touched, setTouched] = useState(false);
  const visibleError = (touched || showError) && error;
  const id = `signup-${label.toLowerCase().replace(/\s+/g, "-")}`;
  return <div className="mb-4 captain-auth__stage-field" onBlur={() => setTouched(true)}>
    <label htmlFor={id} className="text-xs font-black tracking-[0.11em] text-[#8F8579]">{label}</label>
    {Children.map(children, (child) => isValidElement(child) && ["input", "select"].includes(child.type) ? cloneElement(child, { id, "aria-invalid": Boolean(visibleError), "aria-describedby": visibleError ? `${id}-error` : undefined, className: `${child.props.className || ""} ${visibleError ? "!border-red-500" : ""}` }) : child)}
    {visibleError && <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
  </div>;
}

/* =========================================================
   CONTINUE BUTTON
========================================================= */

function ContinueButton({
  disabled = false,
  onClick,
}) {
  return (
    <div className="captain-auth__continue"><button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="captain-auth__submit"
    >
      Continue <ArrowRight size={23} strokeWidth={2.5} />
    </button></div>
  );
}

/* =========================================================
   UPLOAD FIELD
========================================================= */

function UploadField({ showMissing = false, disabled = false, title, file, inputRef, setFile, circular = false, wide = false }) {
  const [fileError, setFileError] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const alive = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    if (!file) { setPreviewUrl(""); return; }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const acceptFile = (next) => {
    if (disabled || !alive.current || !next) return;
    const error = uploadError(next);
    setFileError(error);
    if (!error) setFile(next);
  };
  const takePhoto = async () => {
    if (disabled || cameraBusy) return;
    setFileError("");
    if (!Capacitor.isNativePlatform()) { setCameraOpen(true); return; }
    setCameraBusy(true);
    try {
      const photo = await Camera.getPhoto({ source: CameraSource.Camera, resultType: CameraResultType.DataUrl,
        direction: circular ? CameraDirection.Front : CameraDirection.Rear, quality: 90, width: 1920, height: 1920, saveToGallery: false });
      if (!alive.current || !photo.dataUrl?.startsWith("data:image/")) return;
      const blob = await (await fetch(photo.dataUrl)).blob();
      const extension = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg";
      acceptFile(new File([blob], title.toLowerCase().replace(/\s+/g, "-") + "." + extension, { type: blob.type }));
    } catch (error) {
      if (alive.current && !/cancel/i.test(String(error?.message || ""))) setFileError("Camera could not open. Check camera permission or choose a file.");
    } finally { if (alive.current) setCameraBusy(false); }
  };
  return <div className={wide ? "w-full min-w-0" : "min-w-0"}>
    <input type="file" disabled={disabled} hidden accept="image/jpeg,image/png,image/webp" ref={inputRef}
      onChange={e => { acceptFile(e.target.files?.[0]); e.target.value = ""; }} />
    <div className="captain-auth__upload captain-auth__upload-card" aria-disabled={disabled}>
      {file ? <>
        {previewUrl && <img src={previewUrl} alt={title} className={circular ? "h-20 w-20 rounded-full object-cover" : "h-16 w-16 rounded-[12px] object-cover"} />}
        <p className="captain-auth__upload-title">{title}</p>
        <p className="max-w-full break-all text-xs font-bold text-[#4E854A]">{file.name}</p>
      </> : <>
        <div className="captain-auth__upload-icon"><Upload size={21} strokeWidth={1.8} /></div>
        <p className="captain-auth__upload-title">{title}</p>
        <p className="captain-auth__upload-help">{disabled ? "Select document type first" : "Choose an image"}</p>
      </>}
      <div className="captain-auth__upload-choices">
        <button type="button" disabled={disabled || cameraBusy} aria-label={"Take photo for " + title} onClick={takePhoto}>
          <CameraIcon size={16} aria-hidden="true" /> <span>Camera</span>
        </button>
        <button type="button" disabled={disabled || cameraBusy} aria-label={"Choose file for " + title} onClick={() => inputRef.current?.click()}>
          <FolderOpen size={16} aria-hidden="true" /> <span>Files</span>
        </button>
      </div>
    </div>
    {!disabled && (fileError || (showMissing && uploadError(file))) && <p role="alert" className="mt-2 text-sm text-red-700">{fileError || uploadError(file)}</p>}
    {cameraOpen && !disabled && <SignupCameraCapture title={title} front={circular}
      onCancel={() => setCameraOpen(false)} onCapture={next => { acceptFile(next); setCameraOpen(false); }} />}
  </div>;
}

/* =========================================================
   REVIEW ITEM
========================================================= */

function ReviewItem({
  label,
  value,
}) {
  return (
    <div className="captain-auth__review-card">
      <p className="text-xs font-black tracking-[0.1em] text-[#A0968A]">
        {label.toUpperCase()}
      </p>

      <p className="mt-1 break-words text-sm font-black leading-[1.5] text-black">
        {value || "—"}
      </p>
    </div>
  );
}

export default DriverLogin;
