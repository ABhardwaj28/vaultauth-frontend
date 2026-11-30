import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Clock,
  Copy,
  KeyRound,
  LogOut,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { BrandMark, ctaPrimaryInk, ctaSecondary } from "./ui/primitives";

type DemoMode = "login" | "register";
type Step = "credentials" | "factor" | "verify" | "dashboard";
type Tab = "overview" | "sessions" | "security" | "apps";
type Method = "email" | "totp";
type Notice = { text: string; kind: "error" | "info" | "success" };

interface DemoSession {
  id: string;
  device: string;
  ip: string;
  last: string;
  current?: boolean;
}

const DEMO_EMAIL = "apoorva@example.com";
const DEMO_PASSWORD = "demo-password";
const DEMO_CODE = "123456";

const SAMPLE_SESSIONS: DemoSession[] = [
  { id: "ses_7f2a", device: "Chrome on macOS", ip: "103.218.111.98", last: "Just now", current: true },
  { id: "ses_3d91", device: "Safari on iPhone", ip: "49.207.184.12", last: "12 minutes ago" },
  { id: "ses_b604", device: "Edge on Windows", ip: "103.218.111.41", last: "Yesterday, 19:42" },
];

const RECOVERY_CODES = ["7K4M-2Q9P", "VT8X-6DL1", "R3CW-05HJ", "9M2B-Y7TE"];

const CLIENTS = [
  {
    id: "va_client_7d9281608c59b46f",
    name: "People dashboard",
    scopes: "openid · profile · email",
    secret: "va_sec_demo_only_4f8c2a1b",
  },
  {
    id: "va_client_3c10fe88a4b7d2e1",
    name: "Analytics service",
    scopes: "openid · email",
    secret: "va_sec_demo_only_9b6d5e30",
  },
];

const STEPS: Array<{ key: Step; label: string }> = [
  { key: "credentials", label: "Credentials" },
  { key: "factor", label: "Method" },
  { key: "verify", label: "Verification" },
  { key: "dashboard", label: "Workspace" },
];

const TABS: Array<{ key: Tab; label: string }> = [
  { key: "overview", label: "Overview" },
  { key: "sessions", label: "Sessions" },
  { key: "security", label: "Security" },
  { key: "apps", label: "Applications" },
];

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

export function DemoPortal({ mode, onExit }: { mode: DemoMode; onExit: () => void }) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState<Step>("credentials");
  const [method, setMethod] = useState<Method>("email");
  const [email, setEmail] = useState(mode === "login" ? DEMO_EMAIL : "");
  const [password, setPassword] = useState(mode === "login" ? DEMO_PASSWORD : "");
  const [confirm, setConfirm] = useState("");
  const [digits, setDigits] = useState<string[]>(() => Array<string>(6).fill(""));
  const [notice, setNotice] = useState<Notice | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [sessions, setSessions] = useState<DemoSession[]>(SAMPLE_SESSIONS);
  const [otpEnabled, setOtpEnabled] = useState(true);
  const [totpEnabled, setTotpEnabled] = useState(false);
  const [revealedClient, setRevealedClient] = useState<string | null>(null);

  const [loginAttempts, setLoginAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [rateUntil, setRateUntil] = useState(0);
  const [attemptsLeft, setAttemptsLeft] = useState(3);
  const [challengeInvalid, setChallengeInvalid] = useState(false);
  const [resendUntil, setResendUntil] = useState(0);
  const [expiresAt, setExpiresAt] = useState(() => Date.now() + 10 * 60 * 1000);
  const [now, setNow] = useState(() => Date.now());
  const [typing, setTyping] = useState(false);
  const [credentialNonce, setCredentialNonce] = useState(0);
  const [codeNonce, setCodeNonce] = useState(0);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const firstFieldRef = useRef<HTMLInputElement | null>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const stopTypingRef = useRef<() => void>(() => {});

  const say = (text: string, kind: Notice["kind"] = "error") => setNotice({ text, kind });

  const lockSeconds = Math.max(0, Math.ceil((lockedUntil - now) / 1000));
  const rateSeconds = Math.max(0, Math.ceil((rateUntil - now) / 1000));
  const resendSeconds = Math.max(0, Math.ceil((resendUntil - now) / 1000));
  const expirySeconds = Math.max(0, Math.ceil((expiresAt - now) / 1000));

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (step === "credentials") firstFieldRef.current?.focus();
    if (step === "verify") otpRefs.current[0]?.focus();
  }, [step]);

  // Credentials are typed in front of the visitor, character by character.
  useEffect(() => {
    if (step !== "credentials") return;
    let cancelled = false;
    stopTypingRef.current = () => {
      cancelled = true;
    };
    const values = mode === "login"
      ? [DEMO_EMAIL, DEMO_PASSWORD]
      : [DEMO_EMAIL, "demo-password-12", "demo-password-12"];
    const setters = mode === "login" ? [setEmail, setPassword] : [setEmail, setPassword, setConfirm];
    const run = async () => {
      if (reduce) {
        values.forEach((value, i) => setters[i]?.(value));
        return;
      }
      setTyping(true);
      for (let i = 0; i < values.length; i += 1) {
        const value = values[i] ?? "";
        for (let c = 1; c <= value.length; c += 1) {
          await sleep(24);
          if (cancelled) return;
          setters[i]?.(value.slice(0, c));
        }
        if (cancelled) return;
        await sleep(140);
      }
      setTyping(false);
    };
    void run();
    return () => {
      cancelled = true;
      setTyping(false);
    };
  }, [step, mode, credentialNonce, reduce]);

  // The one-time code is typed into the six cells the same way.
  useEffect(() => {
    if (step !== "verify") return;
    let cancelled = false;
    stopTypingRef.current = () => {
      cancelled = true;
    };
    const run = async () => {
      if (reduce) {
        setDigits(DEMO_CODE.split(""));
        return;
      }
      setTyping(true);
      for (let i = 0; i < DEMO_CODE.length; i += 1) {
        await sleep(170);
        if (cancelled) return;
        setDigits((previous) => previous.map((digit, index) => (index <= i ? (DEMO_CODE[index] ?? "") : digit)));
      }
      setTyping(false);
    };
    void run();
    return () => {
      cancelled = true;
      setTyping(false);
    };
  }, [step, codeNonce, reduce]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onExit();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.offsetParent !== null);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onExit]);

  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      say(`${label} copied to the clipboard.`, "success");
    } catch {
      say(`${label}: ${value}`, "info");
    }
  };

  const submitCredentials = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    stopTypingRef.current();
    setTyping(false);

    if (rateSeconds > 0) {
      say(`Too many requests. Try again in ${clock(rateSeconds)}.`, "error");
      return;
    }
    if (lockSeconds > 0) {
      say(`Account locked. Try again in ${clock(lockSeconds)}.`, "error");
      return;
    }
    if (!email.trim() || !password) {
      say("Enter an email address and a password to continue.");
      return;
    }
    if (mode === "register") {
      if (password.length < 12) {
        say("Use at least 12 characters for the demo password.");
        return;
      }
      if (password !== confirm) {
        say("The two passwords do not match.");
        return;
      }
    } else if (password !== DEMO_PASSWORD) {
      const attempts = loginAttempts + 1;
      setLoginAttempts(attempts);
      if (attempts >= 3) {
        setLockedUntil(Date.now() + 5 * 60 * 1000);
        say("Account locked after 3 failed attempts. Try again in 05:00.", "error");
      } else {
        say(`Invalid email or password. ${3 - attempts} attempts remaining before lockout.`, "error");
      }
      return;
    }

    setNotice(null);
    setLoginAttempts(0);
    setStep("factor");
  };

  const chooseMethod = (selected: Method) => {
    setMethod(selected);
    setAttemptsLeft(3);
    setChallengeInvalid(false);
    setExpiresAt(Date.now() + 10 * 60 * 1000);
    setResendUntil(0);
    setNotice(null);
    setStep("verify");
  };

  const updateDigit = (index: number, raw: string) => {
    stopTypingRef.current();
    const value = raw.replace(/\D/g, "").slice(-1);
    setDigits((previous) => previous.map((digit, i) => (i === index ? value : digit)));
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>, index: number) => {
    stopTypingRef.current();
    const text = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!text) return;
    event.preventDefault();
    const next = Array<string>(6).fill("");
    for (let i = 0; i < text.length; i += 1) next[(index + i) % 6] = text[i] ?? "";
    setDigits(next);
    otpRefs.current[Math.min(index + text.length, 5)]?.focus();
  };

  const handleDigitKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const verify = () => {
    stopTypingRef.current();
    if (challengeInvalid) return;
    if (expirySeconds === 0) {
      say("The code expired. Request a new one to continue.", "error");
      return;
    }
    if (digits.join("") !== DEMO_CODE) {
      const remaining = attemptsLeft - 1;
      setAttemptsLeft(remaining);
      if (remaining <= 0) {
        setChallengeInvalid(true);
        say("Challenge invalidated after 3 incorrect attempts. Sign in again to continue.", "error");
      } else {
        say(`Incorrect code. ${remaining} attempts remaining.`, "error");
      }
      return;
    }
    setNotice(null);
    setStep("dashboard");
  };

  const resend = () => {
    if (resendSeconds > 0) return;
    setResendUntil(Date.now() + 30 * 1000);
    setExpiresAt(Date.now() + 10 * 60 * 1000);
    setAttemptsLeft(3);
    setChallengeInvalid(false);
    setDigits(Array<string>(6).fill(""));
    say("A new code was sent. Watch the cells fill in.", "info");
    setCodeNonce((value) => value + 1);
  };

  const startOver = () => {
    setChallengeInvalid(false);
    setAttemptsLeft(3);
    setLoginAttempts(0);
    setLockedUntil(0);
    setRateUntil(0);
    setDigits(Array<string>(6).fill(""));
    setNotice(null);
    setStep("credentials");
  };

  const revoke = (id: string, device: string) => {
    setSessions((previous) => previous.filter((session) => session.id !== id));
    say(`${device} was revoked. This is sample data only.`, "success");
  };

  const renderNotice = (extraClass = "") => {
    if (!notice) return null;
    const tone =
      notice.kind === "error"
        ? "border-[#F97066]/40 bg-[#F97066]/10 text-[#FFB4A9]"
        : notice.kind === "success"
          ? "border-[#10B981]/40 bg-[#10B981]/10 text-[#a7f3d0]"
          : "border-[#F07A26]/40 bg-[#F07A26]/10 text-[#ffd0a6]";
    return (
      <p role="status" aria-live="polite" className={`flex items-start gap-2 border px-3.5 py-3 text-[13px] ${tone} ${extraClass}`}>
        {notice.kind === "error" ? <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : null}
        <span>{notice.text}</span>
      </p>
    );
  };

  const renderStepRail = () => (
    <aside className="border-b border-[#1E2838] px-5 py-6 md:sticky md:top-[70px] md:max-h-[calc(100vh-70px)] md:self-start md:overflow-y-auto md:border-b-0 md:border-r md:px-7 md:py-9">
      <p className="font-mono text-[11px] tracking-[0.12em] text-[#94A3B8]">Demo flow</p>
      <ol className="mt-5 space-y-0">
        {STEPS.map((item, index) => {
          const active = step === item.key;
          const done = STEPS.findIndex((candidate) => candidate.key === step) > index;
          return (
            <li key={item.key} className="relative flex gap-3 pb-6 last:pb-0">
              {index < STEPS.length - 1 ? (
                <span className={`absolute left-[13px] top-7 h-full w-px ${done ? "bg-[#F07A26]" : "bg-[#1E2838]"}`} aria-hidden="true" />
              ) : null}
              <span
                className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center border font-mono text-[11px] ${
                  done
                    ? "border-[#F07A26] bg-[#F07A26] text-[#1b1206]"
                    : active
                      ? "border-[#F07A26] bg-[#0E1420] text-[#F07A26]"
                      : "border-[#1E2838] bg-[#0E1420] text-[#94A3B8]"
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : String(index + 1).padStart(2, "0")}
              </span>
              <span className={`pt-1 text-[13px] ${active ? "font-semibold text-white" : done ? "text-[#c7d2e0]" : "text-[#94A3B8]"}`}>
                {item.label}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="mt-8 border border-[#1E2838] bg-[#0E1420] p-4">
        <p className="font-mono text-[11px] text-[#F07A26]">Sandbox</p>
        <p className="mt-2 text-[12px] leading-5 text-[#94A3B8]">
          This follows the real sign-in flow. Everything is sample data; no request leaves the browser.
        </p>
      </div>
    </aside>
  );

  const renderCredentials = () => (
    <div className="mx-auto w-full max-w-[640px]">
      <div className="border border-[#1E2838] bg-[#0E1420]">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1E2838] px-6 py-6 sm:px-8">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#F07A26]">
              <KeyRound className="h-3.5 w-3.5" />
              {mode === "register" ? "New account" : "Returning principal"}
            </div>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.03em] text-white">
              {mode === "register" ? "Create your demo account" : "Welcome back"}
            </h2>
            <p className="mt-2 max-w-[52ch] text-[14px] leading-6 text-[#94A3B8]">
              {mode === "register"
                ? "Watch the fields fill in, then press the button to continue."
                : "The sample credentials are being entered for you. Press continue when you are ready."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCredentialNonce((value) => value + 1)}
            className="inline-flex items-center gap-2 border border-[#1E2838] px-3 py-2 text-[12px] text-[#94A3B8] hover:border-[#F07A26] hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Replay typing
          </button>
        </div>
        <form onSubmit={submitCredentials} className="space-y-5 px-6 py-7 sm:px-8">
          <label className="block">
            <span className="text-[13px] font-medium text-white">Work email</span>
            <input
              ref={firstFieldRef}
              type="email"
              value={email}
              onChange={(event) => {
                stopTypingRef.current();
                setEmail(event.target.value);
              }}
              placeholder="name@example.com"
              className="mt-2 w-full border border-[#1E2838] bg-[#080C14] px-3.5 py-3 text-[14px] text-white outline-none placeholder:text-[#94A3B8] focus:border-[#F07A26]"
            />
          </label>
          <label className="block">
            <span className="text-[13px] font-medium text-white">Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => {
                stopTypingRef.current();
                setPassword(event.target.value);
              }}
              placeholder="At least 12 characters"
              className="mt-2 w-full border border-[#1E2838] bg-[#080C14] px-3.5 py-3 text-[14px] text-white outline-none placeholder:text-[#94A3B8] focus:border-[#F07A26]"
            />
          </label>
          {mode === "register" ? (
            <label className="block">
              <span className="text-[13px] font-medium text-white">Confirm password</span>
              <input
                type="password"
                value={confirm}
                onChange={(event) => {
                  stopTypingRef.current();
                  setConfirm(event.target.value);
                }}
                placeholder="Repeat your password"
                className="mt-2 w-full border border-[#1E2838] bg-[#080C14] px-3.5 py-3 text-[14px] text-white outline-none placeholder:text-[#94A3B8] focus:border-[#F07A26]"
              />
            </label>
          ) : null}
          <p className="font-mono text-[11px] text-[#94A3B8]" aria-live="polite">
            {typing ? "Filling sample credentials…" : `Ready · ${3 - loginAttempts} sign-in attempts left`}
          </p>
          {renderNotice("mt-1")}
          {rateSeconds > 0 || lockSeconds > 0 ? (
            <div className="flex flex-wrap items-center gap-3 border border-[#F97066]/30 px-3.5 py-3">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] text-[#FFB4A9]">
                <Clock className="h-3.5 w-3.5" /> {rateSeconds > 0 ? "Rate limit" : "Lockout"} {clock(rateSeconds || lockSeconds)}
              </span>
              <button
                type="button"
                onClick={() => {
                  setRateUntil(0);
                  setLockedUntil(0);
                  setLoginAttempts(0);
                  say("Demo limits cleared. Try signing in again.", "info");
                }}
                className="text-[12px] text-[#F07A26] hover:text-white"
              >
                Reset limits
              </button>
            </div>
          ) : null}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={rateSeconds > 0 || lockSeconds > 0}
              className={`${ctaPrimaryInk} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              {mode === "register" ? "Create demo account" : "Continue to verification"}
            </button>
            {mode === "login" ? (
              <button
                type="button"
                onClick={() => {
                  stopTypingRef.current();
                  setEmail(DEMO_EMAIL);
                  setPassword("wrong-password");
                  say("Wrong password loaded. Press continue to see the error state.", "info");
                }}
                className={ctaSecondary}
              >
                Load wrong password
              </button>
            ) : null}
            {mode === "login" ? (
              <button
                type="button"
                onClick={() => {
                  stopTypingRef.current();
                  setRateUntil(Date.now() + 20 * 1000);
                  say("429 · Too many requests. The button is paused while the window resets.", "error");
                }}
                className="text-[13px] text-[#94A3B8] hover:text-white"
              >
                Trigger rate limit
              </button>
            ) : null}
          </div>
        </form>
      </div>
      <p className="mt-4 text-[12px] leading-5 text-[#94A3B8]">
        Inputs are filled automatically so the flow stays visible. You can edit any field and use the buttons to explore errors.
      </p>
    </div>
  );

  const renderFactor = () => (
    <div className="mx-auto w-full max-w-[640px]">
      <div className="border border-[#1E2838] bg-[#0E1420]">
        <div className="border-b border-[#1E2838] px-6 py-6 sm:px-8">
          <p className="font-mono text-[11px] text-[#F07A26]">Second factor</p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.03em] text-white">Choose how to verify</h2>
          <p className="mt-2 max-w-[52ch] text-[14px] leading-6 text-[#94A3B8]">
            Credentials were accepted. The real portal asks for a factor on this screen.
          </p>
        </div>
        <div className="space-y-3 px-6 py-7 sm:px-8">
          <button
            type="button"
            onClick={() => chooseMethod("email")}
            className="flex w-full items-start gap-4 border border-[#1E2838] bg-[#080C14] px-5 py-5 text-left transition-colors hover:border-[#F07A26]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#1E2838] text-[#F07A26]">
              <KeyRound className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-[14px] font-semibold text-white">Email OTP</span>
              <span className="mt-1 block font-mono text-[11px] text-[#94A3B8]">Six-digit code sent to {email}</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => chooseMethod("totp")}
            className="flex w-full items-start gap-4 border border-[#1E2838] bg-[#080C14] px-5 py-5 text-left transition-colors hover:border-[#F07A26]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#1E2838] text-[#F07A26]">
              <Smartphone className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-[14px] font-semibold text-white">Authenticator app</span>
              <span className="mt-1 block font-mono text-[11px] text-[#94A3B8]">Use a time-based code from your enrolled device</span>
            </span>
          </button>
          <button type="button" onClick={() => setStep("credentials")} className="inline-flex items-center gap-2 pt-2 text-[13px] text-[#94A3B8] hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Back to credentials
          </button>
        </div>
      </div>
    </div>
  );

  const renderVerify = () => (
    <div className="mx-auto w-full max-w-[640px]">
      <div className="border border-[#1E2838] bg-[#0E1420]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1E2838] px-6 py-5 sm:px-8">
          <div>
            <p className="font-mono text-[11px] text-[#F07A26]">
              {method === "email" ? "Email OTP challenge" : "Authenticator challenge"}
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-[-0.03em] text-white">Enter your code</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              stopTypingRef.current();
              setDigits(Array<string>(6).fill(""));
              setNotice(null);
              setCodeNonce((value) => value + 1);
            }}
            className="inline-flex items-center gap-2 border border-[#1E2838] px-3 py-2 text-[12px] text-[#94A3B8] hover:border-[#F07A26] hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Replay typing
          </button>
        </div>
        <div className="px-6 py-7 sm:px-8">
          <p className="text-[14px] leading-6 text-[#94A3B8]">
            {method === "email"
              ? `A six-digit code was sent to ${email || "your demo inbox"}.`
              : "Enter the six-digit code from your authenticator app."}
          </p>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> Expires in {clock(expirySeconds)}</span>
            <span>{attemptsLeft} attempts remaining</span>
          </div>
          {!challengeInvalid ? (
            <>
              <div className="mt-4 border border-[#F07A26]/30 bg-[#F07A26]/[0.07] px-4 py-3">
                <p className="font-mono text-[11px] text-[#F07A26]">Demo code</p>
                <p className="mt-1 font-mono text-lg tracking-[0.4em] text-white">{DEMO_CODE}</p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Six digit verification code">
                {digits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(element) => {
                      otpRefs.current[index] = element;
                    }}
                    aria-label={`Digit ${index + 1}`}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={digit}
                    onChange={(event) => updateDigit(index, event.target.value)}
                    onPaste={(event) => handlePaste(event, index)}
                    onKeyDown={(event) => handleDigitKeyDown(event, index)}
                    className="h-14 w-11 border border-[#1E2838] bg-[#080C14] text-center font-mono text-xl text-white outline-none focus:border-[#F07A26] sm:w-12"
                  />
                ))}
              </div>
              <p className="mt-3 font-mono text-[11px] text-[#94A3B8]" aria-live="polite">
                {typing ? "Entering the code…" : "Code entered · press verify when ready"}
              </p>
              {renderNotice("mt-5")}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button type="button" onClick={verify} className={ctaPrimaryInk}>Verify and continue</button>
                <button
                  type="button"
                  onClick={() => {
                    stopTypingRef.current();
                    setTyping(false);
                    setDigits(Array<string>(6).fill("0"));
                    say("Wrong code loaded. Press verify to see the attempt counter fall.", "info");
                  }}
                  className={ctaSecondary}
                >
                  Load wrong code
                </button>
                <button
                  type="button"
                  onClick={resend}
                  disabled={resendSeconds > 0}
                  className="text-[13px] text-[#94A3B8] hover:text-white disabled:opacity-50"
                >
                  {resendSeconds > 0 ? `Resend in ${clock(resendSeconds)}` : "Resend code"}
                </button>
              </div>
            </>
          ) : (
            <div className="mt-6 border border-[#F97066]/40 bg-[#F97066]/10 px-5 py-6">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[#FFB4A9]">
                <AlertTriangle className="h-4 w-4" /> Challenge invalidated
              </div>
              <p className="mt-2 text-[13px] leading-6 text-[#FFB4A9]">
                Three incorrect codes were entered. The real portal returns to sign-in at this point.
              </p>
              <button type="button" onClick={startOver} className={`${ctaPrimaryInk} mt-5`}>Start over</button>
            </div>
          )}
          <button type="button" onClick={() => setStep("factor")} className="mt-6 inline-flex items-center gap-2 text-[13px] text-[#94A3B8] hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Back to method
          </button>
        </div>
      </div>
    </div>
  );

  const renderOverview = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Active sessions", value: String(sessions.length) },
          { label: "Factors enrolled", value: String(Number(otpEnabled) + Number(totpEnabled)) },
          { label: "OAuth clients", value: String(CLIENTS.length) },
          { label: "Account status", value: "Active" },
        ].map((metric) => (
          <div key={metric.label} className="border border-[#1E2838] bg-[#0E1420] p-4">
            <p className="font-mono text-[11px] text-[#94A3B8]">{metric.label}</p>
            <p className="mt-3 font-display text-2xl font-bold text-white">{metric.value}</p>
          </div>
        ))}
      </div>
      <div className="border border-[#1E2838] bg-[#0E1420]">
        <div className="border-b border-[#1E2838] px-6 py-5">
          <h3 className="font-display text-lg font-semibold text-white">Identity record</h3>
          <p className="mt-1 text-[13px] text-[#94A3B8]">Sample principal used by this demo.</p>
        </div>
        <dl className="grid gap-x-8 gap-y-5 px-6 py-6 sm:grid-cols-2">
          {[
            ["Email", email || DEMO_EMAIL],
            ["Role", "Administrator (demo)"],
            ["Status", "Active"],
            ["User ID", "00000000-0000-0000-0000-000000000001"],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="font-mono text-[11px] text-[#94A3B8]">{label}</dt>
              <dd className="mt-1 break-all font-mono text-[13px] text-white">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex items-center gap-2 border-t border-[#1E2838] px-6 py-4 text-[13px] text-[#10B981]">
          <ShieldCheck className="h-4 w-4" /> All access controls satisfied in this demo
        </div>
      </div>
    </div>
  );

  const renderSessions = () => (
    <div className="border border-[#1E2838] bg-[#0E1420]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2838] px-6 py-5">
        <div>
          <h3 className="font-display text-lg font-semibold text-white">Active sessions</h3>
          <p className="mt-1 text-[13px] text-[#94A3B8]">Revoke a sample session to see the state update.</p>
        </div>
        <span className="font-mono text-[11px] text-[#94A3B8]">{sessions.length} live</span>
      </div>
      <div className="divide-y divide-[#1E2838]">
        {sessions.length === 0 ? (
          <p className="px-6 py-10 text-center text-[13px] text-[#94A3B8]">No sample sessions remain. Sign out and back in to reset the demo.</p>
        ) : (
          sessions.map((session) => (
            <div key={session.id} className="flex flex-wrap items-center gap-4 px-6 py-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#1E2838] bg-[#080C14] text-[#F07A26]">
                {session.device.includes("iPhone") ? <Smartphone className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
              </span>
              <div className="min-w-[160px] flex-1">
                <p className="text-[13px] font-medium text-white">{session.device}</p>
                <p className="font-mono text-[11px] text-[#94A3B8]">{session.ip} · {session.id}</p>
              </div>
              <span className="text-[12px] text-[#94A3B8]">{session.last}</span>
              {session.current ? (
                <span className="border border-[#10B981]/40 px-2 py-1 font-mono text-[10px] text-[#10B981]">This device</span>
              ) : (
                <button
                  type="button"
                  onClick={() => revoke(session.id, session.device)}
                  className="border border-[#F97066]/40 px-3 py-1.5 text-[12px] font-medium text-[#FFB4A9] hover:bg-[#F97066]/10"
                >
                  Revoke
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderSecurity = () => (
    <div className="space-y-4">
      <div className="border border-[#1E2838] bg-[#0E1420]">
        <div className="border-b border-[#1E2838] px-6 py-5">
          <h3 className="font-display text-lg font-semibold text-white">Second factors</h3>
          <p className="mt-1 text-[13px] text-[#94A3B8]">Toggle a factor to see how the demo records the change.</p>
        </div>
        {[
          { label: "Email OTP", detail: "Six-digit code delivered out of band", on: otpEnabled, set: setOtpEnabled },
          { label: "Authenticator app", detail: "Time-based codes from an enrolled device", on: totpEnabled, set: setTotpEnabled },
        ].map((factor) => (
          <div key={factor.label} className="flex items-center justify-between gap-4 border-b border-[#1E2838] px-6 py-4 last:border-b-0">
            <div>
              <p className="text-[13px] font-medium text-white">{factor.label}</p>
              <p className="mt-1 text-[12px] text-[#94A3B8]">{factor.detail}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={factor.on}
              aria-label={factor.label}
              onClick={() => {
                factor.set(!factor.on);
                say(`${factor.label} ${factor.on ? "disabled" : "enabled"} in the demo.`, "success");
              }}
              className={`relative h-7 w-12 shrink-0 border ${factor.on ? "border-[#F07A26] bg-[#F07A26]/20" : "border-[#1E2838] bg-[#080C14]"}`}
            >
              <span className={`absolute top-[5px] h-4 w-4 ${factor.on ? "left-[27px] bg-[#F07A26]" : "left-[5px] bg-[#94A3B8]"}`} />
            </button>
          </div>
        ))}
      </div>
      <div className="border border-[#1E2838] bg-[#0E1420] px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-white">Recovery codes</h3>
            <p className="mt-1 text-[12px] text-[#94A3B8]">Sample codes shown for illustration.</p>
          </div>
          <button type="button" onClick={() => copy(RECOVERY_CODES.join("\n"), "Recovery codes")} className={ctaSecondary}>
            <Copy className="mr-2 h-3.5 w-3.5" /> Copy codes
          </button>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {RECOVERY_CODES.map((code) => (
            <code key={code} className="border border-[#1E2838] bg-[#080C14] px-3 py-2 font-mono text-[12px] text-white">{code}</code>
          ))}
        </div>
      </div>
    </div>
  );

  const renderApps = () => (
    <div className="border border-[#1E2838] bg-[#0E1420]">
      <div className="border-b border-[#1E2838] px-6 py-5">
        <h3 className="font-display text-lg font-semibold text-white">OAuth applications</h3>
        <p className="mt-1 text-[13px] text-[#94A3B8]">Sample relying parties registered in the demo workspace.</p>
      </div>
      <div className="divide-y divide-[#1E2838]">
        {CLIENTS.map((client) => (
          <div key={client.id} className="px-6 py-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[14px] font-medium text-white">{client.name}</p>
                <p className="mt-1 break-all font-mono text-[11px] text-[#94A3B8]">{client.id}</p>
              </div>
              <span className="border border-[#10B981]/40 px-2 py-1 font-mono text-[10px] text-[#10B981]">Active</span>
            </div>
            <p className="mt-3 font-mono text-[11px] text-[#94A3B8]">Scopes: {client.scopes}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setRevealedClient(revealedClient === client.id ? null : client.id)}
                className={ctaSecondary}
              >
                {revealedClient === client.id ? "Hide secret" : "Reveal secret"}
              </button>
              {revealedClient === client.id ? (
                <>
                  <code className="border border-[#F07A26]/40 bg-[#F07A26]/[0.07] px-3 py-2 font-mono text-[11px] text-white">{client.secret}</code>
                  <button type="button" onClick={() => copy(client.secret, "Client secret")} className="text-[12px] text-[#F07A26] hover:text-white">
                    Copy
                  </button>
                </>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderDashboard = () => (
    <div className="mx-auto w-full max-w-[1040px]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] text-[#F07A26]">Sample workspace</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-white">Your identity, in one place</h2>
          <p className="mt-2 text-[14px] text-[#94A3B8]">Signed in as {email || DEMO_EMAIL}.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            startOver();
            setSessions(SAMPLE_SESSIONS);
          }}
          className="inline-flex items-center gap-2 border border-[#1E2838] px-4 py-2.5 text-[13px] text-[#94A3B8] hover:border-[#F07A26] hover:text-white"
        >
          <LogOut className="h-4 w-4" /> Sign out of demo
        </button>
      </div>

      <div className="mt-7 flex gap-1 overflow-x-auto border-b border-[#1E2838]" role="tablist" aria-label="Demo workspace sections">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => setTab(item.key)}
            className={`whitespace-nowrap border-b-2 px-4 py-3 text-[13px] font-medium transition-colors ${
              tab === item.key ? "border-[#F07A26] text-white" : "border-transparent text-[#94A3B8] hover:text-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-6" role="tabpanel">
        {tab === "overview" ? renderOverview() : null}
        {tab === "sessions" ? renderSessions() : null}
        {tab === "security" ? renderSecurity() : null}
        {tab === "apps" ? renderApps() : null}
      </div>
      {renderNotice("mt-6")}
    </div>
  );

  return (
    <motion.div
      className="fixed inset-0 z-[90] overflow-y-auto bg-[#060910]"
      style={{ backgroundColor: "#060910" }}
      role="dialog"
      aria-modal="true"
      aria-label="VaultAuth product demo"
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reduce ? undefined : { opacity: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      <div ref={dialogRef} className="mx-auto flex min-h-full w-full max-w-[1400px] flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#1E2838] bg-[#060910] px-5 py-4 sm:px-8 md:h-[70px]">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-7 w-7" />
            <span className="font-display text-[15px] font-bold tracking-[-0.02em] text-white">VaultAuth</span>
            <span className="border border-[#1E2838] px-1.5 py-0.5 font-mono text-[10px] text-[#94A3B8]">SSO</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden border border-[#F07A26]/40 px-2.5 py-1 font-mono text-[10px] text-[#F07A26] sm:inline">
              Demo · sample data
            </span>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-2 border border-[#1E2838] px-3 py-2 text-[12px] font-medium text-[#94A3B8] hover:border-[#F07A26] hover:text-white"
            >
              Exit demo <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        <div className="grid flex-1 md:grid-cols-[240px_minmax(0,1fr)] md:items-start lg:grid-cols-[280px_minmax(0,1fr)]">
          {renderStepRail()}
          <div className="min-w-0 px-5 py-8 sm:px-10 lg:py-12">
            {step === "credentials" ? renderCredentials() : null}
            {step === "factor" ? renderFactor() : null}
            {step === "verify" ? renderVerify() : null}
            {step === "dashboard" ? renderDashboard() : null}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
