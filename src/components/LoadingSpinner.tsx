export default function LoadingSpinner({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={`${className} text-blue-600 dark:text-blue-400`} viewBox="0 0 24 24" aria-hidden>
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
        fill="none"
      />
      <path
        className="spinner-ring opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
      />
    </svg>
  );
}
