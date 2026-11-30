const PATHS = {
  dashboard: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" /><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .6 3.2 2.3 3.5 5.2" /></>,
  list: <><path d="M8 6h13M8 12h13M8 18h13" /><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" /></>,
  plus: <><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>,
  bell: <><path d="M6 9a6 6 0 0 1 12 0c0 6 2 7.5 2 7.5H4S6 15 6 9z" /><path d="M10 20a2 2 0 0 0 4 0" /></>,
  shield: <><path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z" /><path d="M9 12l2 2 4-4" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>,
  userplus: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" /><path d="M19 8v6M16 11h6" /></>,
};
export const Icon = ({ name }) => <svg viewBox="0 0 24 24" aria-hidden="true">{PATHS[name]}</svg>;
const COLORS = ["#e0806f", "#d99a4e", "#6fa3c7", "#7fb28a", "#a58ac9", "#c9798f"];
export const hue = (s = "") => [...s].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length;
export const Avatar = ({ name = "?", size = 44, dot }) => (
  <span className="avatar" style={{ width: size, height: size, background: COLORS[hue(name)], fontSize: size * 0.38 }}>
    {name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
    {dot && <i className={"dot " + dot} title={dot === "on" ? "Active" : "Inactive"} />}
  </span>
);
