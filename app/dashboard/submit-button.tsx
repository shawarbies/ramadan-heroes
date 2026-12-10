
"use client";

import { useFormStatus } from "react-dom";

export default function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button className="wide" type="submit" disabled={pending}>
      {pending ? "Creating profile..." : "Add child profile ✨"}
    </button>
  );
}
