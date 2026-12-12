import { initials } from "../utils/format";

export default function Avatar({ user, size = 40, online }) {
  const url = user?.avatar?.url;
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {url ? <img src={url} alt="" loading="lazy" /> : <span aria-hidden="true">{initials(user?.name)}</span>}
      {online !== undefined && <span className={`presence ${online ? "online" : ""}`} title={online ? "Online" : "Offline"} />}
    </span>
  );
}
