import { site } from "../../../config/site.ts";
import { pages } from "../pages.ts";
import { SaviooMark } from "./SaviooMark.tsx";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div>
          <p className="footer-name">
            <SaviooMark />
            {site.name}
          </p>
          <p>AI voice agents for everyday Telugu calls.</p>
        </div>
        <ul>
          {pages.map(({ id, label }) => (
            <li key={id}>
              <a href={"#" + id}>{label}</a>
            </li>
          ))}
          <li>
            <a href="#faq">FAQ</a>
          </li>
        </ul>
      </div>
      <p className="wrap footer-end">
        © {new Date().getFullYear()} {site.name}
      </p>
    </footer>
  );
}
