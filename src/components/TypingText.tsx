"use client";

import { useEffect, useRef, useState } from "react";
export default function TypingText({
  text,
  speed = 12,
  onComplete,
}: {
  text: string;
  speed?: number;
  onComplete?: () => void;
}) {
  const [displayed, setDisplayed] = useState("");
  const [done, setDone] = useState(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    setDisplayed("");
    setDone(false);
    let index = 0;

    const interval = window.setInterval(() => {
      index += 1;
      setDisplayed(text.slice(0, index));
      if (index >= text.length) {
        window.clearInterval(interval);
        setDone(true);
        onCompleteRef.current?.();
      }
    }, speed);

    return () => window.clearInterval(interval);
  }, [text, speed]);

  if (done) {
    return (
      <p className="text-sm sm:text-base whitespace-pre-wrap leading-relaxed">{text}</p>
    );
  }

  return (
    <div className="text-sm sm:text-base leading-relaxed whitespace-pre-wrap">
      {displayed}
      <span className="inline-block w-0.5 h-4 ml-0.5 bg-blue-600 dark:bg-blue-400 animate-pulse align-middle" />
    </div>
  );
}
