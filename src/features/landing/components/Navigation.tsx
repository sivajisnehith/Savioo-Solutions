import { site } from "../../../config/site.ts";
import { pages } from "../pages.ts";

export function Navigation() {
  return (
    <>
      <header className="nav">
        <div className="wrap">
          <a className="brand" href="#" aria-label={site.name + ", home"}>
            <img
              src="/savioo/logo.png"
              fetchPriority="high"
              width={368}
              height={142}
              alt=""
            />
          </a>
          <nav className="topics" aria-label="Pages">
            {pages.map(({ id, label }) => (
              <a key={id} href={"#" + id}>
                {label}
              </a>
            ))}
          </nav>
          <div className="nav-actions">
            <a className="nav-button login" href={site.appUrl}>
              Log in / Sign up
            </a>
            <a
              className="nav-button primary"
              href="#book-a-pilot"
              data-pilot=""
            >
              Book a Pilot
            </a>
          </div>
        </div>
        <div className="bar" />
      </header>
      <dialog className="opening" aria-label="Opening Savioo">
        <video
          src="/savioo/logo-joining.mp4"
          muted
          playsInline
          preload="none"
          aria-hidden="true"
        />
      </dialog>
    </>
  );
}
