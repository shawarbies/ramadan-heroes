import Image from "next/image";

export default function HeroAvatar({
  avatar, size = 64,
}: { avatar?: string | null; size?: number }) {
  const valid = Boolean(avatar && /^hero-(0[1-9]|10)$/.test(avatar));
  if (!valid) {
    return <span style={{width:size,height:size,display:"inline-flex",alignItems:"center",justifyContent:"center",borderRadius:20,background:"#fff0f7",fontSize:size*.58,flexShrink:0}}>{avatar || "🌟"}</span>;
  }
  return <span style={{width:size,height:size,display:"inline-block",position:"relative",overflow:"hidden",borderRadius:20,background:"#fff0f7",flexShrink:0}}>
    <Image src={`/avatars/${avatar}.webp`} alt="Child hero avatar" fill sizes={`${size}px`} style={{objectFit:"cover",objectPosition:"center 25%"}} />
  </span>;
}
