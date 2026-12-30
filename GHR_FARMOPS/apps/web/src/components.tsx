import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type ButtonHTMLAttributes,
} from "react";
import { Dialog, Button as RadixButton, IconButton, Badge } from "@radix-ui/themes";
import { ArrowUpRight, X, Plant, ArrowRight } from "./icons";
import { type Batch } from "./domain";

export function Button({
  children,
  variant = "primary",
  arrow = false,
  className = "",
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "color"> & {
  variant?: "primary" | "secondary" | "ghost";
  arrow?: boolean;
}) {
  return (
    <RadixButton
      size="3"
      variant={variant === "primary" ? "solid" : variant === "secondary" ? "surface" : "ghost"}
      type="button"
      className={`button ${variant} ${className}`}
      {...props}
    >
      {children}
      {arrow && (
        <span className="button-arrow">
          <ArrowUpRight size={16} />
        </span>
      )}
    </RadixButton>
  );
}
export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`panel-shell ${className}`}>
      <div className="panel">{children}</div>
    </div>
  );
}
export function Modal({
  title,
  description,
  children,
  open,
  onClose,
  wide = false,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  open: boolean;
  onClose: () => void;
  wide?: boolean;
}) {
  const previousFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (open) previousFocus.current = document.activeElement as HTMLElement;
  }, [open]);
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(value) => {
        if (!value) {
          onClose();
          requestAnimationFrame(() => previousFocus.current?.focus());
        }
      }}
    >
      <Dialog.Content className={`agri-dialog ${wide ? "wide" : ""}`} maxWidth={wide ? "760px" : "560px"}
        onCloseAutoFocus={event => { event.preventDefault(); previousFocus.current?.focus(); }}>
        <header className="modal-header">
          <div><Dialog.Title>{title}</Dialog.Title>{description && <Dialog.Description>{description}</Dialog.Description>}</div>
          <Dialog.Close><IconButton variant="ghost" color="gray" aria-label="Close dialog"><X size={22} /></IconButton></Dialog.Close>
        </header>
        {children}
      </Dialog.Content>
    </Dialog.Root>
  );
}
export function CropIcon({
  crop,
  small = false,
}: {
  crop: string;
  small?: boolean;
}) {
  return (
    <span className={`crop-icon ${crop.toLowerCase()} ${small ? "small" : ""}`}>
      <span className="crop-letter" aria-hidden="true">{crop.slice(0, 1)}</span>
    </span>
  );
}
export function StatusPill({ batch }: { batch: Batch }) {
  return (
    <Badge size="2" radius="small" variant="soft"
      className={`status-pill ${batch.delayed ? "warning" : batch.status === "Delivered" ? "done" : batch.status === "In transit" ? "moving" : "neutral"}`}
    >
      <span />
      {batch.delayed ? "Needs attention" : batch.status}
    </Badge>
  );
}
export function Empty({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <Plant size={42} />
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </div>
  );
}
export function SectionTitle({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
      {children}
    </div>
  );
}
export function TextLink({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button className="text-link" onClick={onClick}>
      {children}
      <ArrowRight size={17} />
    </button>
  );
}
export function RouteMap({
  destination = "Pune",
  compact = false,
}: {
  destination?: string;
  compact?: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let disposed = false;
    let map: import("leaflet").Map | undefined;
    void import("leaflet")
      .then((L) => {
        if (disposed || !container.current) return;
        const end: [number, number] =
          destination === "Mumbai"
            ? [19.076, 72.8777]
            : destination === "Nashik"
              ? [19.98, 73.79]
              : [18.5204, 73.8567];
        const route: [number, number][] =
          destination === "Pune"
            ? [[19.9975, 73.7898], [19.58, 74.207], [19.18, 74.12], end]
            : [[19.9975, 73.7898], end];
        map = L.map(container.current, {
          scrollWheelZoom: false,
          zoomControl: !compact,
          attributionControl: true,
        });
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          maxZoom: 18,
        })
          .on("tileerror", () => setFailed(true))
          .addTo(map);
        L.polyline(route, {
          color: "#315b36",
          weight: 4,
          dashArray: "8 7",
        }).addTo(map);
        route
          .filter((_, i) => i === 0 || i === route.length - 1)
          .forEach((point) =>
            L.circleMarker(point, {
              color: "#fff",
              fillColor: "#315b36",
              fillOpacity: 1,
              radius: 7,
              weight: 3,
            }).addTo(map!),
          );
        L.circleMarker(route[Math.floor((route.length - 1) / 2)], {
          color: "#fff",
          fillColor: "#d8a332",
          fillOpacity: 1,
          radius: 9,
          weight: 3,
        })
          .bindTooltip("Sample vehicle position")
          .addTo(map);
        map.fitBounds(L.latLngBounds(route), {
          padding: compact ? [25, 15] : [50, 35],
          maxZoom: 11,
        });
      })
      .catch(() => setFailed(true));
    return () => {
      disposed = true;
      map?.remove();
    };
  }, [destination, compact]);
  return (
    <div className={`route-map ${compact ? "compact" : ""}`}>
      <div
        ref={container}
        aria-label={`Illustrative route from Nashik to ${destination}`}
        className="map-canvas"
      />
      <span className="map-disclaimer">
        {failed
          ? "Map tiles unavailable. Sample route shown."
          : "Illustrative route · sample position"}
      </span>
    </div>
  );
}
