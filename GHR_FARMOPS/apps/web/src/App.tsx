import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CaretDown,
  Check,
  CheckCircle,
  Clock,
  Compass,
  House,
  Leaf,
  MapPin,
  MagnifyingGlass,
  Package,
  Plus,
  Question,
  Sun,
  Truck,
  Wallet,
  X,
  List,
  GearSix,
  ArrowsLeftRight,
  ShieldCheck,
  TrendUp,
  QrCode,
  Sparkle,
  Warning,
  Buildings,
  Plant,
  Moon,
  ArrowLeft,
  DownloadSimple,
} from "./icons";
import { Theme, SegmentedControl, Switch, TextField, Checkbox } from "@radix-ui/themes";
import { FolkBorder } from "./folk";
import { useAuth } from "./auth";
const localDate = () => new Date().toLocaleDateString("en-CA");
import {
  Button,
  Panel,
  Modal,
  CropIcon,
  StatusPill,
  Empty,
  SectionTitle,
  TextLink,
  RouteMap,
} from "./components";
import {
  seed,
  storeSchema,
  STORAGE_KEY,
  batchSchema,
  marketOptions,
  markets,
  money,
  weight,
  now,
  transition,
  planShipment,
  type Batch,
  type Role,
  type Store,
  type Action,
} from "./domain";

const roles: Role[] = ["farmer", "transporter", "buyer", "operator"];
type LiveMarketPrice = {
  id: string;
  commodity: string;
  variety: string | null;
  grade: string | null;
  min_price_per_kg: number;
  max_price_per_kg: number;
  modal_price_per_kg: number;
  unit: string;
  observed_at: string;
  source: string;
  markets: { name: string; market_name: string; address: string | null };
};
const people: Record<Role, { name: string; initials: string; title: string }> =
  {
    farmer: { name: "Ravi Patil", initials: "RP", title: "Farmer" },
    transporter: {
      name: "Ramesh Shinde",
      initials: "RS",
      title: "Transporter",
    },
    buyer: { name: "Meera Deshmukh", initials: "MD", title: "Buyer" },
    operator: { name: "Aditi Kulkarni", initials: "AK", title: "Operator" },
  };
const navItems = [
  { to: "home", text: "Overview", icon: House },
  { to: "harvests", text: "My harvests", icon: Plant },
  { to: "markets", text: "Mandi prices", icon: TrendUp },
  { to: "shipments", text: "Shipments", icon: Truck },
];
function readStore(): Store {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value ? storeSchema.parse(JSON.parse(value)) : structuredClone(seed);
  } catch {
    return structuredClone(seed);
  }
}

export function App() {
  const auth = useAuth();
  const [store, setStore] = useState<Store>(readStore);
  const path = useLocation().pathname;
  const role = auth.profile.role;
  const navigate = useNavigate();
  const [liveMarketPrices, setLiveMarketPrices] = useState<LiveMarketPrice[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${auth.apiUrl}/v1/market/prices?commodity=Tomato&state=Maharashtra&limit=3`, {
      headers: { Authorization: `Bearer ${auth.session.access_token}` },
      signal: controller.signal,
    }).then(async (response) => {
      if (!response.ok) throw new Error("Live mandi prices unavailable");
      const body = await response.json() as { prices?: LiveMarketPrice[] };
      setLiveMarketPrices(body.prices ?? []);
    }).catch(() => setLiveMarketPrices([]));
    return () => controller.abort();
  }, [auth.apiUrl, auth.session.access_token]);
  useEffect(() => {
    if (!path.startsWith(`/${role}/`)) navigate(`/${role}/home`, { replace: true });
  }, [navigate, path, role]);
  const [menu, setMenu] = useState(false);
  const [mobile, setMobile] = useState(
    () => window.matchMedia("(max-width:760px)").matches,
  );
  useEffect(() => {
    const media = window.matchMedia("(max-width:760px)");
    const sync = () => setMobile(media.matches);
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    if (!menu || !mobile) return;
    const previous = document.activeElement as HTMLElement;
    const sidebar = document.querySelector<HTMLElement>(".sidebar");
    const items = () =>
      Array.from(
        sidebar?.querySelectorAll<HTMLElement>("a[href], button, select") || [],
      ).filter((el) => el.offsetParent !== null);
    items()[0]?.focus();
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(false);
      if (event.key === "Tab") {
        const list = items();
        const first = list[0];
        const last = list[list.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", keyboard);
    return () => {
      document.removeEventListener("keydown", keyboard);
      previous?.focus();
    };
  }, [menu, mobile]);
  const [modal, setModal] = useState<
    "harvest" | "notifications" | "help" | "settings" | null
  >(null);
  useEffect(() => {
    if (modal) setMenu(false);
  }, [modal]);
  const [toast, setToast] = useState("");
  const [query, setQuery] = useState("");
  const [offline, setOffline] = useState(!navigator.onLine);
  const theme = "light";
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      setToast(
        "Browser storage is full. Changes will last until this page closes.",
      );
    }
  }, [store]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("agribridge-theme", theme);
    } catch {
      /* Theme remains usable without persistence. */
    }
  }, [theme]);
  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  useEffect(() => {
    setMenu(false);
    setQuery("");
    window.scrollTo(0, 0);
  }, [path]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(""), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const update = (batch: Batch) =>
    setStore((s) => ({
      ...s,
      batches: s.batches.map((b) => (b.id === batch.id ? batch : b)),
    }));
  const act = (batch: Batch, action: Action, received?: number) => {
    try {
      update(transition(batch, action, role, received));
      setToast("Shipment updated. All demo workspaces share this timeline.");
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openBatch = (b: Batch) => navigate(`/${role}/shipments/${b.id}`);
  const searchResults = query.trim()
    ? store.batches.filter((b) =>
        `${b.id} ${b.crop} ${b.destination || ""}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      )
    : [];
  const activeCount = store.batches.filter((b) =>
    ["Awaiting driver", "Pickup scheduled", "In transit", "Arrived"].includes(
      b.status,
    ),
  ).length;
  const notifications = store.batches.flatMap((b) =>
    b.events.slice(-1).map((e) => ({ ...e, batch: b })),
  );
  return (
    <Theme appearance="light" accentColor="grass" grayColor="olive" radius="small" scaling="100%">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      {menu && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setMenu(false)}
        />
      )}
      <aside
        className={`sidebar ${menu ? "open" : ""}`}
        inert={mobile && !menu}
        aria-label="Workspace navigation"
      >
        {mobile && (
          <button
            className="icon-button close-navigation"
            aria-label="Close menu"
            onClick={() => setMenu(false)}
          >
            <X size={20} />
          </button>
        )}
        <Link to={`/${role}/home`} className="brand">
          <span className="brand-icon">
            <Leaf size={27} />
          </span>
          <span>
            agri<span className="brand-light">bridge</span>
            <sup>AI</sup>
          </span>
        </Link>
        <div className="workspace-choice">
          <span className="avatar">{people[role].initials}</span>
          <label>
            <span>Your workspace</span>
            <select
              aria-label="Demo workspace"
              value={role}
              disabled
            >
              {[role].map((r) => (
                <option key={r} value={r}>
                  {people[r].title}
                </option>
              ))}
            </select>
          </label>
          <CaretDown size={14} />
        </div>
        <span className="nav-label">YOUR FARM, CONNECTED</span>
        <nav aria-label="Main navigation">
          {navItems
            .filter((n) => role === "farmer" || n.to !== "harvests")
            .map(({ to, text, icon: Icon }) => (
              <NavLink key={to} to={`/${role}/${to}`}>
                <Icon size={21} />
                <span>
                  {to === "home" && role === "operator"
                    ? "Control tower"
                    : text}
                </span>
                {to === "shipments" && activeCount > 0 && (
                  <span className="nav-count">{activeCount}</span>
                )}
              </NavLink>
            ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="farm-note">
            <Leaf size={26} />
            <p>
              Good things grow
              <br />
              when we connect.
            </p>
            <span>From your farm to their table.</span>
          </div>
          <button className="side-link" onClick={() => setModal("help")}>
            <Question size={21} /> Help & support
            <ArrowUpRight size={15} />
          </button>
          <button className="side-link" onClick={() => setModal("settings")}>
            <GearSix size={21} /> Settings
          </button>
          <button className="profile" onClick={() => setModal("settings")}>
            <span className="avatar light">{people[role].initials}</span>
            <span>
              <strong>{people[role].name}</strong>
              <small>
                {role === "farmer"
                  ? "Nashik, Maharashtra"
                  : `${people[role].title} workspace`}
              </small>
            </span>
            <CaretDown size={14} />
          </button>
        </div>
      </aside>
      <div className="app-body" inert={mobile && menu}>
        <header className="topbar">
          <div className="topbar-location">
            <button
              className="icon-button mobile-menu"
              aria-label="Open navigation"
              onClick={() => setMenu(true)}
            >
              <List size={23} />
            </button>
            <MapPin size={18} />
            <span>Nashik, Maharashtra</span>
          </div>
          <div className="topbar-actions">
            <span className="demo-label">Demo workspace</span>
            <div className="search">
              <MagnifyingGlass size={18} />
              <TextField.Root
                aria-label="Search harvests or shipments"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find a harvest or shipment"
              />
              {query && (
                <div className="search-results">
                  {searchResults.length ? (
                    searchResults.map((b) => (
                      <button
                        key={b.id}
                        onClick={() => {
                          openBatch(b);
                          setQuery("");
                        }}
                      >
                        <CropIcon crop={b.crop} small />
                        <span>
                          {b.crop}
                          <small>{b.id}</small>
                        </span>
                        <ArrowUpRight size={17} />
                      </button>
                    ))
                  ) : (
                    <p>No matching harvests.</p>
                  )}
                </div>
              )}
            </div>
            <button
              className="icon-button notifications-button"
              aria-label="Open notifications"
              onClick={() => setModal("notifications")}
            >
              <Bell size={21} />
              <span />
            </button>
            <button
              className="avatar light profile-top"
              aria-label="Open profile settings"
              onClick={() => setModal("settings")}
            >
              {people[role].initials}
            </button>
          </div>
        </header>
        {offline && (
          <div className="offline-banner" role="status">
            You're offline. This demo saves changes in this browser; map tiles
            may be unavailable.
          </div>
        )}
        <main id="main-content" tabIndex={-1}>
          <Routes>
            <Route path="/" element={<Navigate to="/farmer/home" replace />} />
            <Route
              path="/:role/home"
              element={
                <Home
                  role={role}
                  batches={store.batches}
                  add={() => setModal("harvest")}
                  openBatch={openBatch}
                  available={store.available}
                  liveMarketPrices={liveMarketPrices}
                  toggleAvailable={() =>
                    setStore((s) => ({ ...s, available: !s.available }))
                  }
                />
              }
            />
            <Route
              path="/:role/harvests"
              element={
                <Harvests
                  batches={store.batches}
                  add={() => setModal("harvest")}
                  openBatch={openBatch}
                />
              }
            />
            <Route
              path="/:role/markets"
              element={
                <Markets
                  batches={store.batches}
                  role={role}
                  update={update}
                  notify={setToast}
                  liveMarketPrices={liveMarketPrices}
                />
              }
            />
            <Route
              path="/:role/shipments"
              element={
                <Shipments
                  batches={store.batches}
                  role={role}
                  openBatch={openBatch}
                />
              }
            />
            <Route
              path="/:role/shipments/:id"
              element={
                <ShipmentDetail
                  batches={store.batches}
                  role={role}
                  act={act}
                  available={store.available}
                />
              }
            />
            <Route
              path="/passport/:id"
              element={<PassportRoute batches={store.batches} />}
            />
            <Route
              path="*"
              element={
                <Empty
                  title="This path hasn't been planted yet."
                  text="Head back to your overview to continue."
                >
                  <Link className="button primary" to={`/${role}/home`}>
                    Back to overview
                  </Link>
                </Empty>
              }
            />
          </Routes>
        </main>
        <footer className="app-footer">
          <span>
            <Leaf size={14} /> Rooted in India. Growing together.
          </span>
          <span>{liveMarketPrices.length ? "Mandi prices sourced from data.gov.in." : "Prices, people & journeys shown are sample data."}</span>
        </footer>
      </div>
      <HarvestDialog
        open={modal === "harvest"}
        onClose={() => setModal(null)}
        onSave={(batch) => {
          setStore((s) => ({ ...s, batches: [batch, ...s.batches] }));
          setModal(null);
          navigate(`/farmer/shipments/${batch.id}`);
          setToast("Harvest added. Your produce passport is ready.");
        }}
      />
      <Modal
        title="Your updates"
        description="A shared timeline means fewer follow-up calls."
        open={modal === "notifications"}
        onClose={() => setModal(null)}
      >
        <div className="notification-list">
          {notifications.map((n) => (
            <button
              key={n.batch.id}
              onClick={() => {
                setModal(null);
                openBatch(n.batch);
              }}
            >
              <span className="notification-icon">
                <Bell size={20} />
              </span>
              <span>
                <strong>{n.text}</strong>
                <small>
                  {n.batch.id} · {n.time}
                </small>
              </span>
              <ArrowUpRight size={17} />
            </button>
          ))}
        </div>
      </Modal>
      <Modal
        title="A little help along the way"
        description="How to explore this AgriBridge demo."
        open={modal === "help"}
        onClose={() => setModal(null)}
      >
        <div className="help-content">
          <ol>
            <li>
              <strong>As a farmer</strong>
              <p>
                Add a harvest, compare the sample mandi returns, then request
                transport.
              </p>
            </li>
            <li>
              <strong>Switch to Transporter</strong>
              <p>
                Use the workspace selector. Accept the request, confirm loading,
                then mark arrival.
              </p>
            </li>
            <li>
              <strong>Complete the handoff</strong>
              <p>
                Switch to Buyer to accept the received quantity. Operator can
                simulate a delay and approve a bypass.
              </p>
            </li>
          </ol>
          <p className="notice">
            Changes stay in this browser. No real bookings, payments, messages,
            or GPS tracking are made.
          </p>
        </div>
      </Modal>
      <Modal
        title="Your workspace"
        description="Personalize this local demo."
        open={modal === "settings"}
        onClose={() => setModal(null)}
      >
        <div className="settings-content">
          <div className="setting-row">
            <div>
              <strong>Appearance</strong>
              <p>Light appearance is used throughout AgriBridge.</p>
            </div>
            <span>Light</span>
          </div>
          <label className="field">
            Preview as
            <select
              value={role}
              onChange={(e) => {
                navigate(`/${e.target.value}/home`);
                setModal(null);
              }}
            >
              {roles.map((r) => (
                <option key={r} value={r}>
                  {people[r].title}
                </option>
              ))}
            </select>
          </label>
          <div className="notice">
            <ShieldCheck size={20} />
            <p>
              This role switch previews connected screens. Real authentication
              and permissions will be added with the backend.
            </p>
          </div>
        </div>
      </Modal>
      {toast && (
        <div className="toast" role="status">
          <CheckCircle size={22} />
          <span>{toast}</span>
          <button
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </Theme>
  );
}

function PageHeading({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
      {children}
    </div>
  );
}

function Home({
  role,
  batches,
  add,
  openBatch,
  available,
  toggleAvailable,
  liveMarketPrices,
}: {
  role: Role;
  batches: Batch[];
  add: () => void;
  openBatch: (b: Batch) => void;
  available: boolean;
  toggleAvailable: () => void;
  liveMarketPrices: LiveMarketPrice[];
}) {
  const navigate = useNavigate();
  const active = batches.filter(
    (b) => !["Ready to plan", "Delivered"].includes(b.status),
  );
  const ready = batches.filter((b) => b.status === "Ready to plan");
  const total = batches
    .filter((b) => b.status !== "Delivered")
    .reduce((n, b) => n + b.quantity, 0);
  const delivered = batches.filter((b) => b.status === "Delivered").length;
  const first = active[0];
  const snapshotMarkets = liveMarketPrices.length
    ? liveMarketPrices.map((price) => ({
      name: price.markets.name,
      market: price.markets.market_name,
      price: price.modal_price_per_kg,
    }))
    : markets;
  return (
    <>
      <PageHeading
        title={
          role === "farmer"
            ? "Namaste, Ravi."
            : role === "operator"
              ? "Every journey, in view."
              : role === "buyer"
                ? "Your next arrivals."
                : "Ready for the road, Ramesh?"
        }
        text={
          role === "farmer"
            ? "A little less uncertainty. A lot more possibility."
            : "Your next action is always one step away."
        }
      >
        {role === "farmer" ? (
          <Button onClick={add}>
            <Plus size={19} />
            Add harvest
          </Button>
        ) : role === "transporter" ? (
          <label className="availability"><Switch size="3" checked={available} onCheckedChange={toggleAvailable} aria-label="Available for trips" />{available ? "Available for trips" : "Not taking new trips"}</label>
        ) : (
          <Button
            variant="secondary"
            onClick={() => navigate(`/${role}/shipments`)}
          >
            View shipments
            <ArrowUpRight />
          </Button>
        )}
      </PageHeading>
      <section
        className="harvest-banner"
        aria-label="From your farm to a better market"
      >
        <img
          src="/images/harvest-story.png"
          alt="Indian farmers harvesting tomatoes beside patterned green fields and a produce truck"
          fetchPriority="high"
        />
        <div className="banner-copy"><FolkBorder />
          <span className="eyebrow">YOUR HARD WORK. A BETTER WAY FORWARD.</span>
          <h2>
            From your farm.
            <br />
            To a better tomorrow.
          </h2>
          <p>
            The right market. A trusted ride.
            <br />
            Every harvest, connected.
          </p>
          <Button onClick={() => navigate(`/${role}/markets`)} arrow>Explore mandi prices</Button>
        </div>
      </section>
      <div className="stats-strip">
        <div>
          <span className="stat-icon">
            <Plant />
          </span>
          <div>
            <small>Produce ready to move</small>
            <strong>
              {weight(total)} <span>kg</span>
            </strong>
          </div>
        </div>
        <div>
          <span className="stat-icon">
            <Truck />
          </span>
          <div>
            <small>Active shipments</small>
            <strong>
              {String(active.length).padStart(2, "0")}{" "}
              <span className="stat-note">on the move</span>
            </strong>
          </div>
        </div>
        <div>
          <span className="stat-icon">
            <Package />
          </span>
          <div>
            <small>Harvests to plan</small>
            <strong>
              {String(ready.length).padStart(2, "0")}{" "}
              <span className="stat-note">awaiting a journey</span>
            </strong>
          </div>
        </div>
        <div>
          <span className="stat-icon">
            <CheckCircle />
          </span>
          <div>
            <small>Completed deliveries</small>
            <strong>
              {String(delivered).padStart(2, "0")}{" "}
              <span className="stat-note">this demo</span>
            </strong>
          </div>
        </div>
      </div>
      <div className="dashboard-grid">
        <div className="main-column">
          <SectionTitle
            title={
              role === "transporter"
                ? "Your trips & offers"
                : role === "buyer"
                  ? "Incoming produce"
                  : "Your harvest, on the move"
            }
          >
            <TextLink onClick={() => navigate(`/${role}/shipments`)}>
              View all
            </TextLink>
          </SectionTitle>
          {first ? (
            <Panel className="shipment-highlight">
              <div className="shipment-top">
                <div className="crop-title">
                  <CropIcon crop={first.crop} />
                  <div>
                    <h3>
                      {first.crop} <span>{weight(first.quantity)} kg</span>
                    </h3>
                    <small>
                      {first.id} · Grade {first.grade}
                    </small>
                  </div>
                </div>
                <StatusPill batch={first} />
              </div>
              <div className="shipment-route">
                <div>
                  <span className="route-dot" />
                  <div>
                    <small>FROM YOUR FARM</small>
                    <strong>Nashik</strong>
                  </div>
                </div>
                <div className="route-connector">
                  <span />
                  <Truck size={23} />
                  <span />
                </div>
                <div>
                  <div>
                    <small>TO THE MARKET</small>
                    <strong>{first.destination}</strong>
                  </div>
                  <MapPin size={22} />
                </div>
              </div>
              <div className="trip-summary">
                <span>
                  <span className="driver-avatar">RS</span>
                  <span>
                    <strong>
                      {first.status === "Awaiting driver"
                        ? "Awaiting assignment"
                        : "Ramesh Shinde"}
                    </strong>
                    <small>3-ton goods vehicle</small>
                  </span>
                </span>
                <span>
                  <Clock size={18} />
                  <span>
                    <strong>
                      {first.delayed
                        ? "Review needed"
                        : first.status === "In transit"
                          ? "4h 20m"
                          : first.status}
                    </strong>
                    <small>
                      {first.status === "In transit"
                        ? "Sample journey duration"
                        : "Current stage"}
                    </small>
                  </span>
                </span>
              </div>
              <div className="shipment-bottom">
                <span>
                  <ShieldCheck size={17} />
                  {first.delayed
                    ? "Operator is needed to resolve this delay"
                    : "Everyone follows the same journey"}
                </span>
                <Button
                  variant="secondary"
                  onClick={() => openBatch(first)}
                  arrow
                >
                  View journey
                </Button>
              </div>
            </Panel>
          ) : (
            <Panel>
              <Empty
                title="Your next journey starts here"
                text="Choose a market for your ready harvest, then request a ride."
              >
                <Button onClick={() => navigate(`/${role}/markets`)}>
                  Compare markets
                </Button>
              </Empty>
            </Panel>
          )}
          <div className="section-spaced">
            <SectionTitle
              title={
                role === "farmer"
                  ? "Your recent harvests"
                  : "Shared produce records"
              }
            >
              {role === "farmer" && (
                <TextLink onClick={() => navigate("/farmer/harvests")}>
                  View all harvests
                </TextLink>
              )}
            </SectionTitle>
            <div className="harvest-list">
              {batches.slice(0, 3).map((b) => (
                <button
                  className="harvest-row"
                  key={b.id}
                  onClick={() => openBatch(b)}
                >
                  <CropIcon crop={b.crop} small />
                  <div>
                    <strong>{b.crop}</strong>
                    <small>
                      {b.variety} · {b.id}
                    </small>
                  </div>
                  <span className="harvest-weight">
                    {weight(b.quantity)} kg
                  </span>
                  <StatusPill batch={b} />
                  <ArrowUpRight size={19} />
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="side-column">
          <SectionTitle title="A look at the mandis">
            <span className="sample-chip">{liveMarketPrices.length ? "Government prices" : "Sample prices"}</span>
          </SectionTitle>
          <Panel className="market-snapshot">
            <div className="snapshot-heading">
              <span>
                <CropIcon crop="Tomato" small />
                Tomato
              </span>
              <span>₹ / kg</span>
            </div>
            {snapshotMarkets.map((m) => (
              <button
                key={m.name}
                className="market-row"
                onClick={() => navigate(`/${role}/markets`)}
              >
                <span>
                  <strong>{m.name}</strong>
                  <small>{m.market}</small>
                </span>
                <span>
                  <strong>₹{m.price}</strong>
                  <small className="positive">
                    <TrendUp size={12} />
                    {liveMarketPrices.length
                      ? "modal price"
                      : m.name === "Pune"
                        ? "+2.40"
                        : m.name === "Mumbai"
                          ? "+1.80"
                          : "+0.60"}
                  </small>
                </span>
              </button>
            ))}
            <TextLink onClick={() => navigate(`/${role}/markets`)}>
              Compare your net returns
            </TextLink>
          </Panel>
          <div className="insight-card">
            <div className="insight-label">
              <Sparkle size={20} /> A smarter next step
            </div>
            <h3>
              The highest price isn't
              <br />
              always the best return.
            </h3>
            <p>
              See what stays in your pocket after transport, fees and estimated
              crop loss.
            </p>
            <button onClick={() => navigate(`/${role}/markets`)}>
              Find the right market
              <ArrowUpRight size={20} />
            </button>
            <Leaf className="insight-leaf" size={95} />
          </div>
        </div>
      </div>
    </>
  );
}

function Harvests({
  batches,
  add,
  openBatch,
}: {
  batches: Batch[];
  add: () => void;
  openBatch: (b: Batch) => void;
}) {
  const [filter, setFilter] = useState("All harvests");
  const list = batches.filter(
    (b) =>
      filter === "All harvests" ||
      (filter === "Ready to plan"
        ? b.status === filter
        : b.status === "Delivered"),
  );
  return (
    <>
      <PageHeading
        title="Every harvest has a story."
        text="Keep your produce details and its journey together."
      >
        <Button onClick={add}>
          <Plus />
          Add harvest
        </Button>
      </PageHeading>
      <FilterBar
        values={["All harvests", "Ready to plan", "Delivered"]}
        selected={filter}
        onChange={setFilter}
      />
      <div className="harvest-grid">
        {list.map((b) => (
          <Panel key={b.id}>
            <div className="harvest-card">
              <div className="flex-between">
                <CropIcon crop={b.crop} />
                <StatusPill batch={b} />
              </div>
              <h2>{b.crop}</h2>
              <p>
                {b.variety} · Grade {b.grade}
              </p>
              <strong className="harvest-quantity">
                {weight(b.quantity)} <small>kg</small>
              </strong>
              <div className="mini-details">
                <span>
                  <MapPin size={16} />
                  {b.origin}
                </span>
                <span>
                  <Package size={16} />
                  {b.id}
                </span>
              </div>
              <Button variant="secondary" onClick={() => openBatch(b)} arrow>
                View produce passport
              </Button>
            </div>
          </Panel>
        ))}
      </div>
      {!list.length && (
        <Empty
          title="No harvests here yet"
          text="Add your first harvest to start its journey."
        >
          <Button onClick={add}>Add harvest</Button>
        </Empty>
      )}
    </>
  );
}
function FilterBar({
  values,
  selected,
  onChange,
}: {
  values: string[];
  selected: string;
  onChange: (v: string) => void;
}) {
  return (
    <SegmentedControl.Root className="filter-bar" size="3" value={selected} onValueChange={value => { if (value) onChange(value); }} aria-label="Filter records">
      {values.map(v => <SegmentedControl.Item key={v} value={v}>{v}</SegmentedControl.Item>)}
    </SegmentedControl.Root>
  );
}

function Markets({
  batches,
  role,
  update,
  notify,
  liveMarketPrices,
}: {
  batches: Batch[];
  role: Role;
  update: (b: Batch) => void;
  notify: (s: string) => void;
  liveMarketPrices: LiveMarketPrice[];
}) {
  const ready = batches.filter((b) => b.status === "Ready to plan");
  const location = useLocation();
  const [selectedId, setSelectedId] = useState(
    new URLSearchParams(location.search).get("batch") ||
      ready[0]?.id ||
      batches[0]?.id,
  );
  const [confirm, setConfirm] = useState<string | null>(null);
  const batch = batches.find((b) => b.id === selectedId) || batches[0];
  const navigate = useNavigate();
  if (!batch)
    return (
      <Empty
        title="Add your first harvest"
        text="Market returns are calculated for a specific quantity and crop."
      />
    );
  const options = marketOptions(batch);
  const choice = options.find((m) => m.name === confirm);
  return (
    <>
      <PageHeading
        title="A better market for your harvest."
        text="Compare what you take home, with every cost in the open."
      />
      <div className="comparison-controls">
        <label className="field">
          Your harvest
          <select
            value={batch.id}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.crop} · {weight(b.quantity)} kg · {b.id}
              </option>
            ))}
          </select>
        </label>
        <div className="notice">
          <Compass size={22} />
          <p>
            {liveMarketPrices.length
              ? "Government modal prices are live; freight, fees, and spoilage estimates remain illustrative until routing is connected."
              : "Illustrative prices and cost estimates for the demo."}
            <br />
            {liveMarketPrices.length ? "Source: data.gov.in · Maharashtra" : "No live mandi feed or buyer commitment is connected."}
          </p>
        </div>
      </div>
      {liveMarketPrices.length > 0 && (
        <Panel className="live-market-feed">
          <div className="flex-between">
            <h2>Live government mandi prices</h2>
            <span className="sample-chip">₹ / kg · modal</span>
          </div>
          <div className="harvest-list">
            {liveMarketPrices.map((price) => (
              <div className="harvest-row" key={price.id}>
                <CropIcon crop={price.commodity} small />
                <div>
                  <strong>{price.markets.market_name}</strong>
                  <small>{price.markets.name} · {price.observed_at.slice(0, 10)}</small>
                </div>
                <span className="harvest-weight">₹{price.modal_price_per_kg.toFixed(2)}</span>
                <small>₹{price.min_price_per_kg.toFixed(2)}–₹{price.max_price_per_kg.toFixed(2)}</small>
              </div>
            ))}
          </div>
        </Panel>
      )}
      <div className="market-comparison">
        {options.map((m, i) => (
          <Panel key={m.name} className={i === 0 ? "recommended" : ""}>
            <div className="comparison-card">
              <div className="flex-between">
                <span className="market-symbol">
                  <Buildings size={25} />
                </span>
                {i === 0 && (
                  <span className="recommend-badge">
                    <Sparkle size={14} />
                    Best net return
                  </span>
                )}
              </div>
              <h2>{m.name}</h2>
              <p>{m.market}</p>
              <div className="market-price">
                ₹{m.price.toFixed(2)}
                <span> / kg</span>
              </div>
              <div className="market-distance">
                <MapPin size={15} />
                {m.distance} km
                <Clock size={15} />
                {m.hours}
              </div>
              <dl className="cost-breakdown">
                <div>
                  <dt>Produce value</dt>
                  <dd>{money(m.gross)}</dd>
                </div>
                <div>
                  <dt>Transport</dt>
                  <dd>− {money(m.freight)}</dd>
                </div>
                <div>
                  <dt>Market fees</dt>
                  <dd>− {money(m.fees)}</dd>
                </div>
                <div>
                  <dt>Estimated crop loss</dt>
                  <dd>− {money(m.spoilage)}</dd>
                </div>
                <div className="net-value">
                  <dt>Estimated net return</dt>
                  <dd>{money(m.net)}</dd>
                </div>
              </dl>
              <Button
                variant={i === 0 ? "primary" : "secondary"}
                onClick={() => setConfirm(m.name)}
                arrow
              >
                {role === "farmer" && batch.status === "Ready to plan"
                  ? `Choose ${m.name}`
                  : "View estimate"}
              </Button>
            </div>
          </Panel>
        ))}
      </div>
      <p className="comparison-footnote">
        Crop-loss assumptions: Pune 2%, Mumbai 6.5%, Nashik 0.5%. These are demo
        estimates, not calibrated shelf-life predictions.
      </p>
      <Panel>
        <div className="buyer-placeholder">
          <Buildings size={28} />
          <div>
            <h3>Direct buyer demand</h3>
            <p>
              Buyer opportunities will appear here once demand posting is
              connected.
            </p>
          </div>
          <span className="sample-chip">Coming later</span>
        </div>
      </Panel>
      <Modal
        title={choice ? `Plan a journey to ${choice.name}` : "Market estimate"}
        description={`${batch.crop} · ${weight(batch.quantity)} kg · ${batch.id}`}
        open={!!confirm}
        onClose={() => setConfirm(null)}
      >
        {choice && (
          <div className="confirmation-content">
            <div className="confirm-total">
              <small>Estimated net return</small>
              <strong>{money(choice.net)}</strong>
            </div>
            <p>
              Transport estimate: <strong>{money(choice.freight)}</strong>. A
              compatible 3-ton goods vehicle will receive this demo request.
            </p>
            <p className="notice">
              This creates a local demo shipment. It does not book a real
              vehicle or guarantee a sale.
            </p>
            {role === "farmer" && batch.status === "Ready to plan" ? (
              <Button
                onClick={() => {
                  try {
                    update(planShipment(batch, choice.name));
                    setConfirm(null);
                    notify(
                      "Transport requested. Switch to Transporter to accept the job.",
                    );
                    navigate(`/farmer/shipments/${batch.id}`);
                  } catch (e) {
                    notify((e as Error).message);
                  }
                }}
                arrow
              >
                Request transport
              </Button>
            ) : (
              <p>
                {batch.status !== "Ready to plan"
                  ? "This harvest already has a shipment plan. Add a new harvest to request transport."
                  : "Switch to the Farmer workspace to request transport."}
              </p>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}

function Shipments({
  batches,
  role,
  openBatch,
}: {
  batches: Batch[];
  role: Role;
  openBatch: (b: Batch) => void;
}) {
  const [filter, setFilter] = useState("Active");
  const list = batches.filter(
    (b) =>
      b.status !== "Ready to plan" &&
      (filter === "All" ||
        (filter === "Delivered"
          ? b.status === "Delivered"
          : b.status !== "Delivered")),
  );
  return (
    <>
      <PageHeading
        title={
          role === "transporter"
            ? "The road ahead."
            : "Every handoff, accounted for."
        }
        text="Follow your produce from pickup to the final receipt."
      />
      <FilterBar
        values={["Active", "Delivered", "All"]}
        selected={filter}
        onChange={setFilter}
      />
      <div className="shipment-list">
        {list.map((b) => (
          <Panel key={b.id}>
            <button className="shipment-list-row" onClick={() => openBatch(b)}>
              <CropIcon crop={b.crop} />
              <div>
                <h3>
                  {b.crop} · {weight(b.quantity)} kg
                </h3>
                <p>
                  {b.id} · Grade {b.grade}
                </p>
              </div>
              <div className="list-route">
                Nashik <ArrowRight size={18} /> {b.destination}
              </div>
              <StatusPill batch={b} />
              <ArrowUpRight size={21} />
            </button>
          </Panel>
        ))}
      </div>
      {!list.length && (
        <Empty
          title="No shipments in this view"
          text="Once a harvest has a destination, its journey will appear here."
        />
      )}
    </>
  );
}

function ShipmentDetail({
  batches,
  role,
  act,
  available,
}: {
  batches: Batch[];
  role: Role;
  act: (b: Batch, a: Action, received?: number) => void;
  available: boolean;
}) {
  const { id } = useParams();
  const batch = batches.find((b) => b.id === id);
  const [passport, setPassport] = useState(false);
  const [confirmation, setConfirmation] = useState<Action | null>(null);
  const [received, setReceived] = useState("");
  const [checked, setChecked] = useState(false);
  const navigate = useNavigate();
  if (!batch)
    return (
      <Empty
        title="Harvest not found"
        text="This produce passport isn't saved in this browser."
      />
    );
  const canReceive = Number(received) > 0 && Number(received) <= batch.quantity;
  const nextAction =
    role === "transporter"
      ? batch.status === "Awaiting driver"
        ? "accept"
        : batch.status === "Pickup scheduled"
          ? "pickup"
          : batch.status === "In transit" && !batch.delayed
            ? "arrive"
            : null
      : role === "buyer" && batch.status === "Arrived"
        ? "receive"
        : null;
  const actionText = {
    accept: "Accept trip",
    pickup: "Confirm pickup",
    arrive: "Mark arrival",
    receive: "Confirm receipt",
    delay: "Simulate delay",
    reroute: "Approve bypass",
  };
  const beginAction = (action: Action) => {
    setReceived(String(batch.quantity));
    setChecked(false);
    setConfirmation(action);
  };
  const waitingText =
    batch.status === "Ready to plan"
      ? "Next: compare markets and choose a destination for this harvest."
      : batch.status === "Awaiting driver"
        ? "Next: Ramesh accepts this trip in the Transporter workspace."
        : batch.status === "Pickup scheduled"
          ? "Next: the transporter verifies the load at pickup."
          : batch.status === "Arrived"
            ? "Next: the buyer checks the produce and confirms receipt."
            : batch.status === "Delivered"
              ? "Receipt recorded. This journey is complete."
              : "Next: the transporter marks arrival at the destination.";
  return (
    <>
      <button
        className="back-link"
        onClick={() => navigate(`/${role}/shipments`)}
      >
        <ArrowLeft size={17} />
        All shipments
      </button>
      <PageHeading
        title={`${batch.crop}, from farm to market.`}
        text={`${batch.id} · ${weight(batch.quantity)} kg · Grade ${batch.grade}`}
      >
        <Button variant="secondary" onClick={() => setPassport(true)}>
          <QrCode size={20} />
          Produce passport
        </Button>
      </PageHeading>
      <div className="detail-grid">
        <div>
          <Panel>
            <div className="detail-route-head">
              <div>
                <small>YOUR JOURNEY</small>
                <h2>
                  Nashik <ArrowRight size={21} />
                  {batch.destination || "Choose a destination"}
                </h2>
              </div>
              <StatusPill batch={batch} />
            </div>
            {batch.destination ? (
              <RouteMap destination={batch.destination} />
            ) : (
              <div className="unplanned">
                <Compass size={48} />
                <h3>A good harvest deserves a good destination.</h3>
                <p>
                  Compare the costs and expected return before choosing your
                  market.
                </p>
                <Button
                  onClick={() => navigate(`/${role}/markets?batch=${batch.id}`)}
                  arrow
                >
                  Compare markets
                </Button>
              </div>
            )}
            <div className="detail-facts">
              <div>
                <small>Transporter</small>
                <strong>
                  {["Ready to plan", "Awaiting driver"].includes(batch.status)
                    ? "Awaiting assignment"
                    : "Ramesh Shinde"}
                </strong>
              </div>
              <div>
                <small>Transport estimate</small>
                <strong>
                  {batch.freight ? money(batch.freight) : "Not planned"}
                </strong>
              </div>
              <div>
                <small>Vehicle capacity</small>
                <strong>3,000 kg</strong>
              </div>
            </div>
          </Panel>
          <div className="section-spaced">
            <SectionTitle title="The story so far">
              <span className="sample-chip">Shared timeline</span>
            </SectionTitle>
            <Panel>
              <ol className="timeline">
                {batch.events.map((e, i) => (
                  <li key={`${e.time}-${i}`}>
                    <span
                      className={`timeline-marker ${i === batch.events.length - 1 ? "current" : ""}`}
                    >
                      <Check size={13} />
                    </span>
                    <div>
                      <strong>{e.text}</strong>
                      <small>{e.time}</small>
                    </div>
                  </li>
                ))}
              </ol>
            </Panel>
          </div>
        </div>
        <div>
          <Panel>
            <div className="next-action">
              <span className="action-icon">
                <ArrowsLeftRight size={24} />
              </span>
              <h2>
                {batch.status === "Delivered"
                  ? "Safely handed over."
                  : "One clear next step."}
              </h2>
              <p>
                {batch.delayed
                  ? "A sample disruption needs an operator decision before the journey continues."
                  : waitingText}
              </p>
              {nextAction && (
                <Button
                  disabled={nextAction === "accept" && !available}
                  onClick={() => beginAction(nextAction)}
                  arrow
                >
                  {actionText[nextAction]}
                </Button>
              )}
              {nextAction === "accept" && !available && (
                <small>
                  Turn on availability in your overview to accept this job.
                </small>
              )}
              {role === "operator" && batch.status === "In transit" && (
                <Button
                  variant={batch.delayed ? "primary" : "secondary"}
                  onClick={() =>
                    beginAction(batch.delayed ? "reroute" : "delay")
                  }
                >
                  {batch.delayed ? "Review recovery" : "Simulate a delay"}
                </Button>
              )}
              {batch.status === "Delivered" && (
                <div className="received-box">
                  <CheckCircle size={23} />
                  <strong>
                    {weight(batch.received || batch.quantity)} kg accepted
                  </strong>
                  {batch.received !== undefined &&
                    batch.received < batch.quantity && (
                      <small>
                        {weight(batch.quantity - batch.received)} kg difference
                        recorded for review.
                      </small>
                    )}
                </div>
              )}
            </div>
          </Panel>
          <div className="journey-note">
            <ShieldCheck size={24} />
            <h3>Everyone stays in the loop.</h3>
            <p>
              Farmer, transporter and buyer follow these same handoffs. Switch
              workspaces to try each part of the demo.
            </p>
          </div>
        </div>
      </div>
      <Modal
        title="Your produce passport"
        description="A digital record of this harvest and its journey."
        open={passport}
        onClose={() => setPassport(false)}
      >
        <Passport batch={batch} />
      </Modal>
      <Modal
        title={confirmation ? actionText[confirmation] : ""}
        description="Review this demo handoff before updating the shared timeline."
        open={!!confirmation}
        onClose={() => setConfirmation(null)}
      >
        <div className="confirmation-content">
          {confirmation === "receive" ? (
            <label className="field">
              Accepted quantity (kg)
              <TextField.Root
                type="number"
                min="1"
                max={batch.quantity}
                required
                value={received}
                onChange={(e) => setReceived(e.target.value)}
                aria-invalid={!canReceive}
                aria-describedby="receipt-help"
              />
              <small id="receipt-help">
                Dispatched: {weight(batch.quantity)} kg. Enter 1 to{" "}
                {batch.quantity} kg. Any difference is recorded.
              </small>
            </label>
          ) : confirmation === "reroute" ? (
            <div className="notice">
              <Compass size={24} />
              <p>
                <strong>Sample bypass recommendation</strong>
                <br />
                An alternate road avoids the demo incident. Actual route time
                and feasibility will require a routing provider.
              </p>
            </div>
          ) : (
            <p>
              {confirmation === "pickup"
                ? `Verify ${weight(batch.quantity)} kg of Grade ${batch.grade} ${batch.crop.toLowerCase()} is loaded and the produce passport matches ${batch.id}.`
                : confirmation === "accept"
                  ? `Accept the Nashik to ${batch.destination} trip for ${money(batch.freight || 0)}? Vehicle capacity: 3,000 kg.`
                  : confirmation === "arrive"
                    ? "Mark the vehicle as arrived. The buyer still needs to confirm receipt before this shipment is complete."
                    : "Create a sample road disruption so the operator can demonstrate recovery."}
            </p>
          )}
          <label className="check-field">
            <Checkbox size="3" checked={checked} onCheckedChange={value => setChecked(value === true)} />
            I have reviewed this demo update.
          </label>
          <Button
            disabled={!checked || (confirmation === "receive" && !canReceive)}
            onClick={() => {
              if (confirmation) act(batch, confirmation, Number(received));
              setConfirmation(null);
            }}
          >
            {confirmation ? actionText[confirmation] : "Confirm"}
          </Button>
        </div>
      </Modal>
    </>
  );
}

function Passport({ batch }: { batch: Batch }) {
  const [qr, setQr] = useState("");
  const [failed, setFailed] = useState(false);
  const url = `${window.location.origin}/passport/${batch.id}`;
  useEffect(() => {
    let active = true;
    import("qrcode")
      .then(({ default: QRCode }) =>
        QRCode.toDataURL(url, {
          margin: 2,
          width: 200,
          color: { dark: "#244d35", light: "#fffdf6" },
        }),
      )
      .then((value) => {
        if (active) setQr(value);
      })
      .catch(() => setFailed(true));
    return () => {
      active = false;
    };
  }, [url]);
  return (
    <div className="passport">
      <div className="passport-mark">
        <Leaf size={24} />
        agribridge <small>PRODUCE PASSPORT</small>
      </div>
      <CropIcon crop={batch.crop} />
      <h2>{batch.crop}</h2>
      <p>
        {batch.variety} · Grade {batch.grade}
      </p>
      <strong>{weight(batch.quantity)} kg</strong>
      <dl>
        <div>
          <dt>Origin</dt>
          <dd>{batch.origin}</dd>
        </div>
        <div>
          <dt>Harvest date</dt>
          <dd>{batch.harvestedAt}</dd>
        </div>
        <div>
          <dt>Batch</dt>
          <dd>{batch.id}</dd>
        </div>
      </dl>
      {qr ? (
        <img
          src={qr}
          width="164"
          height="164"
          alt={`QR code for produce passport ${batch.id}`}
        />
      ) : (
        <p>
          {failed
            ? "QR preview unavailable. The batch details remain accessible."
            : "Preparing QR…"}
        </p>
      )}
      <p className="passport-note">
        Demo passport. The QR opens this record on the same running app; local
        records are not shared across devices.
      </p>
      {qr && (
        <a
          className="button secondary"
          href={qr}
          download={`${batch.id}-passport.png`}
        >
          <DownloadSimple size={18} />
          Download QR
        </a>
      )}
    </div>
  );
}
function PassportRoute({ batches }: { batches: Batch[] }) {
  const { id } = useParams();
  const b = batches.find((x) => x.id === id);
  return b ? (
    <div className="passport-page">
      <Panel>
        <Passport batch={b} />
      </Panel>
    </div>
  ) : (
    <Empty
      title="Passport unavailable"
      text="This local demo record may belong to another browser. Shared passports will be enabled with the backend."
    />
  );
}

function HarvestDialog({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (batch: Batch) => void;
}) {
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const initial = {
    crop: "Tomato",
    variety: "",
    quantity: "",
    grade: "A",
    harvestedAt: localDate(),
    origin: "Nashik, Maharashtra",
  };
  const [form, setForm] = useState(initial);
  useEffect(() => {
    if (open) {
      setStep(0);
      setError("");
      setForm(initial);
    }
  }, [open]);
  const change = (key: keyof typeof form, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = batchSchema.safeParse({
      ...form,
      variety: form.variety.trim() || `${form.crop} harvest`,
      quantity: Number(form.quantity),
      id: `AB-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      status: "Ready to plan",
      delayed: false,
      events: [{ text: "Harvest registered by Ravi Patil", time: now() }],
    });
    if (!parsed.success) {
      setError(
        "Enter a crop, pickup location and quantity between 1 and 3,000 kg.",
      );
      return;
    }
    if (form.harvestedAt > localDate()) {
      setError("The harvest date cannot be in the future.");
      return;
    }
    if (step === 0) {
      setError("");
      setStep(1);
    } else onSave(parsed.data);
  };
  return (
    <Modal
      title={
        step === 0
          ? "Tell us about your harvest."
          : "Ready to give it a journey?"
      }
      description={
        step === 0
          ? "A few details now. A clearer path to market next."
          : "Check the details for your digital produce passport."
      }
      open={open}
      onClose={onClose}
    >
      <form className="harvest-form" onSubmit={submit}>
        {step === 0 ? (
          <>
            <div className="form-grid">
              <label className="field">
                Crop
                <select
                  value={form.crop}
                  onChange={(e) => change("crop", e.target.value)}
                >
                  {["Tomato", "Onion", "Potato", "Wheat"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                Variety <span className="optional">(optional)</span>
                <TextField.Root
                  value={form.variety}
                  onChange={(e) => change("variety", e.target.value)}
                  placeholder="e.g. Abhinav"
                  maxLength={60}
                />
              </label>
              <label className="field">
                Quantity (kg)
                <TextField.Root
                  type="number"
                  required
                  min="1"
                  max="3000"
                  step="1"
                  value={form.quantity}
                  onChange={(e) => change("quantity", e.target.value)}
                  placeholder="e.g. 1500"
                  aria-describedby="quantity-help"
                />
                <small id="quantity-help">
                  Up to 3,000 kg per demo vehicle.
                </small>
              </label>
              <label className="field">
                Grade
                <select
                  value={form.grade}
                  onChange={(e) => change("grade", e.target.value)}
                >
                  <option value="A">Grade A</option>
                  <option value="B">Grade B</option>
                </select>
              </label>
              <label className="field">
                Harvest date
                <TextField.Root
                  type="date"
                  required
                  max={localDate()}
                  value={form.harvestedAt}
                  onChange={(e) => change("harvestedAt", e.target.value)}
                />
              </label>
              <label className="field">
                Pickup location
                <select
                  value={form.origin}
                  onChange={(e) => change("origin", e.target.value)}
                >
                  <option>Nashik, Maharashtra</option>
                </select>
                <small>First demo corridor: Nashik.</small>
              </label>
            </div>
            <div className="notice">
              <QrCode size={23} />
              <p>We'll create a digital passport and QR code for this batch.</p>
            </div>
          </>
        ) : (
          <div className="review-harvest">
            <CropIcon crop={form.crop} />
            <h3>
              {weight(Number(form.quantity))} kg of {form.crop.toLowerCase()}
            </h3>
            <p>
              {form.variety || `${form.crop} harvest`} · Grade {form.grade}
            </p>
            <dl>
              <div>
                <dt>Harvested</dt>
                <dd>{form.harvestedAt}</dd>
              </div>
              <div>
                <dt>Pickup</dt>
                <dd>{form.origin}</dd>
              </div>
            </dl>
          </div>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-footer">
          <Button
            variant="ghost"
            onClick={() => (step === 1 ? setStep(0) : onClose())}
          >
            {step === 1 ? "Back to details" : "Cancel"}
          </Button>
          <Button type="submit" arrow>
            {step === 0 ? "Review harvest" : "Create harvest"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
