export default function TypingIndicator() {
  return (
    <div
      className="glass-panel inline-flex items-center gap-1.5 rounded-2xl rounded-bl-md px-4 py-3"
      role="status"
      aria-label="Assistant is typing"
    >
      <span className="typing-dot h-2 w-2 rounded-full bg-blue-500 dark:bg-blue-400" />
      <span className="typing-dot h-2 w-2 rounded-full bg-blue-500 dark:bg-blue-400" />
      <span className="typing-dot h-2 w-2 rounded-full bg-blue-500 dark:bg-blue-400" />
    </div>
  );
}
