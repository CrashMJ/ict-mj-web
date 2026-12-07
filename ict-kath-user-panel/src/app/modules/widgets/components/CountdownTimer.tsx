import React, { useEffect, useState } from "react";
import { useAuth } from "../../auth/core/Auth";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** 2027 A/L exam — Monday, 2nd August 2027 */
const DEFAULT_EXAM_TITLE = "2027 A/L Exam";
// ISO date avoids Invalid Date in Safari / some browsers
const DEFAULT_EXAM_DATE = "2027-08-02T09:00:00";

const CountdownTimer: React.FC = () => {
  const { auth } = useAuth();
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [targetDate, setTargetDate] = useState<number | null>(null);
  const [visible, setVisible] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);
  const [subject, setSubject] = useState(DEFAULT_EXAM_TITLE);

  // Show for any logged-in student (auth session present)
  useEffect(() => {
    if (!auth?.token) {
      setVisible(false);
      setTargetDate(null);
      return;
    }

    const dateValue = new Date(DEFAULT_EXAM_DATE).getTime();
    if (Number.isNaN(dateValue)) {
      setVisible(false);
      return;
    }

    // Reset any previous hide/expire flags when mounting this exam date
    const expiredKey = `countdown_expired_${dateValue}`;
    const storedDate = localStorage.getItem("last_countdown_date");
    if (storedDate && storedDate !== String(dateValue)) {
      localStorage.removeItem(`countdown_expired_${storedDate}`);
    }
    localStorage.setItem("last_countdown_date", String(dateValue));
    localStorage.removeItem(expiredKey);

    setSubject(DEFAULT_EXAM_TITLE);
    setTargetDate(dateValue);
    setVisible(true);
    setFadeOut(false);
  }, [auth?.token]);

  useEffect(() => {
    if (!targetDate) return;

    const tick = () => {
      const distance = targetDate - Date.now();

      if (distance <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        setFadeOut(true);
        setTimeout(() => setVisible(false), 800);
        return false;
      }

      setTimeLeft({
        days: Math.floor(distance / (1000 * 60 * 60 * 24)),
        hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((distance % (1000 * 60)) / 1000),
      });
      return true;
    };

    tick();
    const timer = setInterval(() => {
      if (!tick()) clearInterval(timer);
    }, 1000);

    return () => clearInterval(timer);
  }, [targetDate]);

  if (!auth?.token || !visible || !targetDate) return null;

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString([], {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getCircleProps = (value: number, max: number) => {
    const radius = 26;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (value / max) * circumference;
    return { radius, circumference, offset };
  };

  const circles = [
    { label: "Days", value: timeLeft.days, max: 365 },
    { label: "Hours", value: timeLeft.hours, max: 24 },
    { label: "Minutes", value: timeLeft.minutes, max: 60 },
    { label: "Seconds", value: timeLeft.seconds, max: 60 },
  ];

  return (
    <div
      style={{
        ...styles.wrapper,
        opacity: fadeOut ? 0 : 1,
        transition: "opacity 0.8s ease",
      }}
    >
      <div style={styles.container}>
        <button
          type="button"
          style={styles.closeButton}
          onClick={() => setVisible(false)}
          aria-label="Close countdown"
        >
          ×
        </button>

        <div style={styles.contentRow}>
          <div style={styles.leftSection}>
            <h2 style={styles.title}>{subject}</h2>
            <p style={styles.dateText}>
              {`${formatDate(targetDate)} at ${formatTime(targetDate)}`}
            </p>
          </div>

          <div style={styles.timerBox}>
            {circles.map((item, index) => {
              const { radius, circumference, offset } = getCircleProps(
                item.value,
                item.max
              );
              return (
                <div key={index} style={styles.circleBox}>
                  <svg width="70" height="70">
                    <circle
                      stroke="rgba(255,255,255,0.3)"
                      fill="transparent"
                      strokeWidth="6"
                      r={radius}
                      cx="35"
                      cy="35"
                    />
                    <circle
                      stroke="#e80e27"
                      fill="transparent"
                      strokeWidth="6"
                      strokeLinecap="round"
                      r={radius}
                      cx="35"
                      cy="35"
                      strokeDasharray={circumference}
                      strokeDashoffset={offset}
                      style={{
                        transition: "stroke-dashoffset 0.5s linear",
                        transform: "rotate(-90deg)",
                        transformOrigin: "50% 50%",
                      }}
                    />
                    <text
                      x="50%"
                      y="50%"
                      textAnchor="middle"
                      dy="0.3em"
                      fill="#e80e27"
                      fontSize="16"
                      fontWeight="bold"
                    >
                      {String(item.value).padStart(2, "0")}
                    </text>
                  </svg>
                  <span style={styles.timeLabel}>{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    position: "fixed",
    bottom: "20px",
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: 10050,
    maxWidth: "900px",
    width: "calc(100% - 24px)",
  },
  container: {
    background: "rgba(255, 245, 240, 0.95)",
    padding: "16px 24px",
    borderRadius: "12px",
    boxShadow: "0 8px 24px rgba(0,0,0,0.18)",
    color: "#663838",
    position: "relative",
    fontFamily: "Poppins, sans-serif",
    border: "1px solid rgba(232, 14, 39, 0.25)",
  },
  contentRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "12px",
  },
  leftSection: {
    textAlign: "left",
  },
  title: {
    fontWeight: "bolder",
    fontSize: "1.25rem",
    marginBottom: "5px",
    color: "#663838",
  },
  dateText: {
    fontSize: "0.9rem",
    opacity: 0.9,
    fontWeight: "bold",
    color: "#e72a2a",
    margin: 0,
  },
  timerBox: {
    display: "flex",
    gap: "4px",
  },
  circleBox: {
    textAlign: "center",
  },
  timeLabel: {
    fontSize: "0.75rem",
    fontWeight: "bolder",
    color: "#e80e27",
    display: "block",
    marginTop: "4px",
    textTransform: "uppercase",
  },
  closeButton: {
    position: "absolute",
    top: "4px",
    right: "10px",
    background: "transparent",
    border: "none",
    color: "#663838",
    fontSize: "1.3rem",
    fontWeight: "bold",
    cursor: "pointer",
  },
};

export default CountdownTimer;
