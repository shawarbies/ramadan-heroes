"use client";
import { useState } from "react";
import Image from "next/image";

const avatars = Array.from({ length: 10 }, (_, i) => ({
  id: `hero-${String(i + 1).padStart(2, "0")}`,
  src: `/avatars/hero-${String(i + 1).padStart(2, "0")}.webp`,
}));

export default function AvatarPicker({
  name = "avatar",
  defaultValue = "hero-01",
}: { name?: string; defaultValue?: string }) {
  const [selected, setSelected] = useState(defaultValue);

  return (
    <div className="hero-avatar-picker">
      <input type="hidden" name={name} value={selected} />
      <div className="hero-avatar-grid">
        {avatars.map((avatar, index) => (
          <button
            key={avatar.id}
            type="button"
            onClick={() => setSelected(avatar.id)}
            className={`hero-avatar-option${selected === avatar.id ? " is-selected" : ""}`}
            aria-label={`Select character ${index + 1}`}
            aria-pressed={selected === avatar.id}
          >
            <Image src={avatar.src} alt="" fill sizes="(max-width:600px) 22vw,120px" />
            {selected === avatar.id && <span className="hero-avatar-check">✓</span>}
          </button>
        ))}
      </div>
      <style jsx>{`
        .hero-avatar-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:10px}
        .hero-avatar-option{position:relative;aspect-ratio:1/1;overflow:hidden;padding:0;border:3px solid transparent;border-radius:20px;background:#fff1f7;cursor:pointer;transition:transform .16s,border-color .16s,box-shadow .16s}
        .hero-avatar-option :global(img){object-fit:cover;object-position:center 25%}
        .hero-avatar-option:hover{transform:translateY(-3px)}
        .hero-avatar-option.is-selected{border-color:#8b45d6;box-shadow:0 0 0 3px #8b45d622,0 5px 0 #d7b6ef}
        .hero-avatar-check{position:absolute;right:6px;top:6px;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:#7c3fc2;color:white;border:2px solid white;font-weight:900}
        @media(max-width:420px){.hero-avatar-grid{gap:7px}.hero-avatar-option{border-radius:15px}}
        @media(prefers-reduced-motion:reduce){.hero-avatar-option{transition:none}.hero-avatar-option:hover{transform:none}}
      `}</style>
    </div>
  );
}
