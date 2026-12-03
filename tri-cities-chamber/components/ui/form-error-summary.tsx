import { AlertCircle } from "lucide-react";

/**
 * Lists a form's error messages in one box, placed next to the Save button so
 * people see what went wrong without scrolling back up. Shows nothing when
 * there are no errors. Each message also still shows under its own field.
 */
export function FormErrorSummary({ errors }: { errors: object }) {
  // `errors` maps field names to messages; blank or missing ones are skipped.
  const messages = Object.values(errors).filter(
    (m): m is string => typeof m === "string" && m.length > 0
  );
  if (messages.length === 0) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div>
        <p className="font-medium">
          {messages.length === 1 ? "Fix this before saving:" : "Fix these before saving:"}
        </p>
        <ul className="mt-1 list-disc pl-4">
          {messages.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
