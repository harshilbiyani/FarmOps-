import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import "./public-site.css";
import { BackgroundGrid } from "./background-grid";

export const publicRoles = [
  { id: "farmer", name: "Farmer", icon: "grass", description: ["Add harvests and quantities.", "Compare current mandi prices."], image: "farmer", width: 1774, height: 788.6 },
  { id: "transporter", name: "Transporter", icon: "directions_bus", description: ["Manage assigned pickups.", "Record delivery updates."], image: "transporter", width: 1672, height: 916.58 },
  { id: "operator", name: "Operator", icon: "warehouse", description: ["Coordinate shipments.", "Review delays and recovery."], image: "operator", width: 1961, height: 772.99 },
  { id: "buyer", name: "Buyer", icon: "shopping_basket", description: ["Review incoming produce.", "Confirm received quantities."], image: "buyer", width: 1672, height: 873.59 },
] as const;

export function MaterialIcon({ name }: { name: "potted_plant" | "arrow_forward" | "arrow_back" | "menu" | "close" | "expand_more" | "grass" | "directions_bus" | "warehouse" | "shopping_basket" }) {
  return <span className="ab-icon" aria-hidden="true" data-icon={name} />;
}

export function Brand() {
  return <Link className="ab-brand" to="/">
    <span className="ab-brand-mark"><MaterialIcon name="potted_plant" /></span>
    <span>AgriBridge<span className="ab-brand-ai"> AI</span></span>
  </Link>;
}

export function DashboardLink({ children = "Go to Dashboard" }: { children?: ReactNode }) {
  return <Link to="/dashboard" className="ab-button ab-button-primary">
    {children}<span className="ab-button-icon"><MaterialIcon name="arrow_forward" /></span>
  </Link>;
}

function Header() {
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  useEffect(() => { setOpen(false); }, [location.pathname, location.hash]);
  useEffect(() => {
    const update = () => setCompact(window.scrollY > 80);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return <header className={`ab-header${compact ? " is-compact" : ""}${open ? " menu-open" : ""}`} onKeyDown={event => {
    if (event.key === "Escape" && open) { setOpen(false); toggle.current?.focus(); }
  }}>
    <div className="ab-container ab-header-inner">
      <Brand />
      <button ref={toggle} className="ab-menu-toggle" aria-label={open ? "Close navigation" : "Open navigation"}
        aria-expanded={open} aria-controls="public-navigation" onClick={() => setOpen(!open)}>
        <MaterialIcon name={open ? "close" : "menu"} />
      </button>
      <nav id="public-navigation" className={`ab-navigation${open ? " is-open" : ""}`} aria-label="Main navigation">
        <Link to="/#roles">Who it’s for</Link>
        <Link to="/guide" aria-current={location.pathname === "/guide" ? "page" : undefined}>FAQs</Link>
        <DashboardLink>Dashboard</DashboardLink>
      </nav>
    </div>
  </header>;
}

function Footer() {
  return <footer className="ab-footer">
    <div className="ab-container ab-footer-inner">
      <div><Brand /><p className="ab-copyright">© {new Date().getFullYear()} AgriBridge AI</p></div>
      <nav aria-label="Footer navigation">
        <Link to="/#roles">Who it’s for</Link><Link to="/guide">FAQs & guides</Link>
        <Link to="/contact">Contact</Link><Link to="/dashboard">Dashboard</Link>
      </nav>
    </div>
    <img className="ab-footer-wheat" src="/images/landing/wheat_bg.svg"
      width="2145.9" height="346.7" alt="" loading="lazy" decoding="async" />
  </footer>;
}

export function PublicLayout({ children }: { children: ReactNode }) {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    document.documentElement.dataset.theme = "light";
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return <div className="ab-public">
    <a className="ab-skip" href="#main-content">Skip to content</a>
    <Header />{children}<Footer />
  </div>;
}

export function LandingPage() {
  return <PublicLayout><main id="main-content" tabIndex={-1}>
    <section className="ab-hero" aria-labelledby="hero-heading">
      <BackgroundGrid />
      <div className="ab-container ab-hero-copy">
        <div className="ab-birds" aria-hidden="true">{Array.from({ length: 5 }, (_, i) => <svg key={i} viewBox="0 0 40 20"><path d="M2 4 Q13 2 20 16 Q26 2 38 4" /></svg>)}</div>
        <h1 id="hero-heading">Manage produce from farm to market.</h1>
        <p>Farmer / Transporter / Operator / Buyer, connected through harvests, mandi prices and deliveries.</p>
        <div className="ab-actions"><DashboardLink /><Link className="ab-button ab-button-secondary" to="/guide">FAQs</Link></div>
      </div>
      <img className="ab-ecosystem" src="/images/landing/ecosystem.svg"
        width="4379.48" height="1307.38" fetchPriority="high"
        alt="Indian folk-art scene connecting a farmer harvesting crops, an operator at a storehouse, a produce transporter and a buyer at a market." />
    </section>
    <section id="roles" className="ab-roles" aria-labelledby="roles-heading">
      <div className="ab-container">
      <div className="ab-section-heading"><h2 id="roles-heading">One place for all four roles.</h2><p>Each dashboard has the tools for your part of the journey.</p></div>
      <div className="ab-role-grid">
        {publicRoles.map(role => <article className="ab-role-card" key={role.id}>
          <div className="ab-role-copy"><h3><MaterialIcon name={role.icon} />{role.name}</h3><p>{role.description.map(line => <span key={line}>{line}</span>)}</p></div>
          <div className="ab-role-art"><img src={`/images/landing/${role.image}.svg`} width={role.width} height={role.height} alt="" loading="lazy" decoding="async" /></div>
        </article>)}
      </div>
      </div>
    </section>
    <section className="ab-closing" aria-labelledby="closing-heading">
      <BackgroundGrid />
      <div className="ab-container"><h2 id="closing-heading">Open your AgriBridge dashboard.</h2><p>Sign in to access your harvests, shipments and market prices.</p><DashboardLink /></div>
    </section>
  </main></PublicLayout>;
}

const guides = {
  farmer: [
    ["What can I do as a farmer?", "Add a harvest with its crop, quantity and harvest date. Compare markets, review transport costs and follow the shipment’s latest recorded status."],
    ["Where do mandi prices come from?", "The dashboard fetches government mandi price records through the AgriBridge API. Check the crop, market and observation date before comparing prices. A quoted market price is not a guaranteed sale price."],
    ["How do I record a harvest?", "Open My harvests, select Add harvest, enter the crop and quantity, then review the details before creating the record."],
  ],
  transporter: [
    ["What can I do as a transporter?", "Review assigned transport work, confirm pickup and record arrival. Keep shipment updates current so the farmer, buyer and operator can follow the delivery."],
    ["How do I update a delivery?", "Open Shipments and select the shipment. Use the action available for its current stage, such as confirming pickup or recording arrival."],
    ["How do I get transporter access?", "Use your Google account to sign in. Transporter access currently requires operator approval; choosing a role in the interface does not grant its permissions."],
  ],
  operator: [
    ["What can I do as an operator?", "Coordinate shipments, review reported delays and assess recovery options. Check the shipment’s recorded status before taking an action."],
    ["How should I handle a delay?", "Open the affected shipment and review its latest update. Check the available recovery option and its consequences before approving a change."],
    ["Who can access the operator dashboard?", "Operator accounts are assigned by the project administrator. A new account does not receive operator permissions automatically."],
  ],
  buyer: [
    ["What can I do as a buyer?", "Review incoming produce and confirm the received quantity when a shipment arrives. Record the actual quantity so differences can be tracked."],
    ["What if the received quantity is different?", "Enter the quantity you actually received during delivery confirmation. A difference is recorded against the shipment for review."],
    ["How do I get buyer access?", "Use your Google account to sign in. Buyer access currently requires operator approval."],
  ],
} satisfies Record<string, string[][]>;

export function GuidePage() {
  const [params, setParams] = useSearchParams();
  const role = publicRoles.find(item => item.id === params.get("role")) ?? publicRoles[0];
  return <PublicLayout><main id="main-content" tabIndex={-1} className="ab-guide ab-container">
    <BackgroundGrid />
    <div className="ab-section-heading"><h1>FAQs & guides</h1><p>Choose your role to find instructions for your dashboard.</p></div>
    <nav className="ab-role-filter" aria-label="Guide by role">
      {publicRoles.map(item => <button key={item.id} type="button" aria-pressed={item.id === role.id}
        onClick={() => setParams({ role: item.id }, { replace: true })}>{item.name}</button>)}
    </nav>
    <section className="ab-guide-content" aria-labelledby="guide-heading">
      <h2 id="guide-heading">{role.name} guide</h2>
      {guides[role.id].map(([question, answer]) => <details key={question} className="ab-faq">
        <summary>{question}<MaterialIcon name="expand_more" /></summary><p>{answer}</p>
      </details>)}
      <details className="ab-faq"><summary>How do I sign in or create an account?<MaterialIcon name="expand_more" /></summary>
        <p>Select Go to Dashboard, then Continue with Google. The same sign-in creates an account for a new user and opens an existing account for a returning user.</p>
      </details>
      <div className="ab-guide-action"><DashboardLink /></div>
    </section>
  </main></PublicLayout>;
}

export function ContactPage() {
  return <PublicLayout><main id="main-content" tabIndex={-1} className="ab-guide ab-container">
    <div className="ab-section-heading"><h1>Contact AgriBridge</h1><p>For project enquiries, contact the maintainers through the project repository.</p></div>
    <a className="ab-button ab-button-primary" href="https://github.com/harshilbiyani/GHR_FARMOPS">Project repository<MaterialIcon name="arrow_forward" /></a>
    <p className="ab-contact-guide">For instructions on using the app, <Link to="/guide">read the FAQs & guides</Link>.</p>
  </main></PublicLayout>;
}
