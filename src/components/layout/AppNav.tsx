import { NavLink, Link } from "react-router-dom";
import { Hexagon, Home, Library, Settings, User } from "lucide-react";
import { formatCount, initialsOf } from "@/lib/format";
import { audio } from "@/services/audio";
import { usePlayerStore } from "@/store/playerStore";

const LINKS = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/library", label: "Library", icon: Library, end: false },
  { to: "/profile", label: "Profile", icon: User, end: false },
  { to: "/settings", label: "Settings", icon: Settings, end: false },
];

export function AppNav() {
  const displayName = usePlayerStore((state) => state.displayName);
  const fragments = usePlayerStore((state) => state.stats.fragments);

  return (
    <header className="nav">
      <div className="nav__inner">
        <Link to="/" className="brand" aria-label="GLITCH home" onMouseEnter={() => audio.sfx("hover")}>
          <span className="brand__mark" aria-hidden="true" />
          <span>
            <span className="brand__word">
              GLI<em>T</em>CH
            </span>
            <span className="brand__sub">Experimental arcade</span>
          </span>
        </Link>

        <nav className="nav__links" aria-label="Primary navigation">
          {LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) => `nav__link ${isActive ? "is-active" : ""}`}
                onMouseEnter={() => audio.sfx("hover")}
              >
                <Icon aria-hidden="true" />
                {link.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="nav__status">
          <span className="nav__signal">Local session</span>
          <span className="nav__fragments" title="Data fragments recovered">
            <Hexagon aria-hidden="true" />
            {formatCount(fragments)}
          </span>
          <Link to="/profile" className="nav__profile" title="Player profile">
            <span className="nav__avatar" aria-hidden="true">
              {initialsOf(displayName)}
            </span>
            <span className="nav__name">{displayName}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
