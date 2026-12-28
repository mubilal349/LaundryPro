import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Plus,
  Minus,
  Shirt,
  CheckCircle2,
  ZoomIn,
  ShoppingBag,
  X,
  ArrowRight,
} from "lucide-react";

export const formatAmount = (amount) =>
  `PKR ${Number(amount || 0).toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const formatUnit = (unit) =>
  ({ PER_KG: "per kg", PER_ITEM: "per item", PER_LOAD: "per load" })[unit] ||
  String(unit || "")
    .replaceAll("_", " ")
    .toLowerCase();

export const getQuantityStep = (unit) => (unit === "PER_KG" ? 0.5 : 1);

function ImagePreview({ service, src, quantity, onAdd, onClose }) {
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 });

  const move = (box, scale, x, y) => {
    if (!box) return { scale: 1, x: 0, y: 0 };

    const next = Math.min(4, Math.max(1, scale));
    const maxX = ((next - 1) * box.clientWidth) / 2;
    const maxY = ((next - 1) * box.clientHeight) / 2;

    return {
      scale: next,
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y)),
    };
  };

  const zoom = (amount) =>
    setView((v) =>
      move(document.getElementById("zoom-box"), v.scale + amount, v.x, v.y),
    );

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={service.name}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-white p-4 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-bold text-slate-900 dark:text-white">
            {service.name}
          </h3>

          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="Close preview"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        <div
          id="zoom-box"
          onWheel={(e) => zoom(e.deltaY < 0 ? 0.25 : -0.25)}
          onDoubleClick={() => (view.scale > 1 ? zoom(-4) : zoom(1))}
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;

            const box = e.currentTarget;
            const { movementX, movementY } = e;

            setView((v) =>
              move(box, v.scale, v.x + movementX, v.y + movementY),
            );
          }}
          className={`mt-3 h-[60vh] touch-none select-none overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800 ${
            view.scale > 1
              ? "cursor-grab active:cursor-grabbing"
              : "cursor-zoom-in"
          }`}
        >
          <img
            src={src}
            alt={service.name}
            draggable={false}
            style={{
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
            }}
            className="h-full w-full object-contain"
          />
        </div>

        <div className="mt-3 flex items-center justify-center gap-3 text-slate-700 dark:text-slate-200">
          <button
            type="button"
            onClick={() => zoom(-0.5)}
            disabled={view.scale === 1}
            aria-label="Zoom out"
            className="rounded-lg border border-slate-200 p-2 disabled:opacity-40 dark:border-slate-700"
          >
            <Minus size={16} />
          </button>

          <button
            type="button"
            onClick={() => setView({ scale: 1, x: 0, y: 0 })}
            className="w-16 text-sm font-bold"
          >
            {Math.round(view.scale * 100)}%
          </button>

          <button
            type="button"
            onClick={() => zoom(0.5)}
            disabled={view.scale === 4}
            aria-label="Zoom in"
            className="rounded-lg border border-slate-200 p-2 disabled:opacity-40 dark:border-slate-700"
          >
            <Plus size={16} />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            {formatAmount(service.pricePerUnit)} {formatUnit(service.unit)}
          </p>

          <button
            type="button"
            disabled={quantity > 0}
            onClick={() => onAdd(service)}
            className="rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
          >
            {quantity > 0 ? "Added" : "Add to order"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default function ServiceCard({
  service,
  selected,
  onAdd,
  onRemove,
  onQuantityChange,
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const quantity = selected?.quantity || 0;
  const step = getQuantityStep(service.unit);
  const imageUrl = service.imageUrl || service.category?.imageUrl;
  const hasImage = imageUrl && !imageFailed;

  const changeQuantity = (amount) => {
    const next = Math.max(0, quantity + amount);

    if (next === 0) onRemove(service.id);
    else onQuantityChange(service, next);
  };

  const handleOrderClick = (event) => {
    event.stopPropagation();

    if (quantity === 0) {
      onAdd(service);
    }
  };

  return (
    <article
      className={`flex flex-col rounded-2xl border bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl dark:bg-slate-900 ${
        quantity > 0
          ? "border-teal-500 ring-2 ring-teal-500/20"
          : "border-slate-200 hover:border-teal-200 dark:border-slate-800 dark:hover:border-teal-800"
      }`}
    >
      <div className="group/image relative aspect-[4/3] overflow-hidden rounded-2xl bg-teal-50 dark:bg-teal-900/30">
        {hasImage ? (
          <>
            {/* Image preview remains independently clickable */}
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              aria-label={`View larger image of ${service.name}`}
              className="absolute inset-0 z-0 cursor-zoom-in"
            >
              <img
                src={imageUrl}
                alt={service.name}
                loading="lazy"
                onError={() => setImageFailed(true)}
                className="h-full w-full object-contain transition duration-500 ease-out group-hover/image:scale-105"
              />

              <span className="absolute bottom-2 right-2 rounded-lg bg-slate-900/70 p-2 text-white transition-opacity group-hover/image:opacity-0">
                <ZoomIn size={16} />
              </span>
            </button>

            {/* Animated Order overlay */}
            <div
              className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-slate-950/50 opacity-100 transition-all duration-300 ease-out md:opacity-0 md:group-hover/image:opacity-100 ${
                quantity > 0 ? "md:opacity-100" : ""
              }`}
            >
              <button
                type="button"
                onClick={handleOrderClick}
                disabled={quantity > 0}
                className={`pointer-events-auto cursor-pointer group/order flex items-center gap-3 rounded-full border border-white/30 bg-white/95 py-2.5 pl-2.5 pr-5 text-sm font-bold text-slate-900 shadow-xl backdrop-blur-md transition-all duration-300 ease-out hover:scale-105 hover:bg-white active:scale-95 disabled:cursor-default ${
                  quantity > 0
                    ? "border-teal-300 bg-teal-50 text-teal-800"
                    : "translate-y-3 scale-90 md:group-hover/image:translate-y-0 md:group-hover/image:scale-100"
                }`}
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-full text-white shadow-lg transition-all duration-300 ${
                    quantity > 0
                      ? "bg-teal-600"
                      : "bg-teal-600 group-hover/order:bg-teal-700"
                  }`}
                >
                  {quantity > 0 ? (
                    <CheckCircle2 size={21} />
                  ) : (
                    <ArrowRight
                      size={22}
                      className="transition-transform duration-300 group-hover/order:translate-x-1"
                    />
                  )}
                </span>

                <span>{quantity > 0 ? "Added" : "Order"}</span>
              </button>
            </div>
          </>
        ) : (
          <div className="flex h-full items-center justify-center text-teal-700 dark:text-teal-400">
            <Shirt size={48} />
          </div>
        )}

        {quantity > 0 && (
          <span className="pointer-events-none absolute left-2 top-2 z-20 inline-flex items-center gap-1 rounded-full bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white shadow-md">
            <CheckCircle2 size={13} /> Added
          </span>
        )}
      </div>

      <div className="mt-5 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-400">
          {service.category?.name || "Laundry service"}
        </p>

        <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
          {service.name}
        </h3>

        <p className="mt-2 min-h-10 text-sm leading-5 text-slate-500 dark:text-slate-400">
          {service.description || "Professional laundry care for your clothes."}
        </p>
      </div>

      <div className="mt-5 flex items-end justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
        <div>
          <p className="text-lg font-extrabold text-slate-900 dark:text-white">
            {formatAmount(service.pricePerUnit)}
          </p>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            {formatUnit(service.unit)}
          </p>
        </div>

        {quantity === 0 ? (
          <button
            type="button"
            onClick={() => onAdd(service)}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 active:scale-95"
          >
            <Plus size={16} /> Add
          </button>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 p-1 dark:border-slate-700">
            <button
              type="button"
              onClick={() => changeQuantity(-step)}
              aria-label={`Decrease ${service.name} quantity`}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 active:scale-90 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Minus size={15} />
            </button>

            <input
              type="number"
              min={step}
              step={step}
              value={quantity}
              aria-label={`${service.name} quantity`}
              onChange={(event) =>
                onQuantityChange(service, event.target.value)
              }
              className="w-14 bg-transparent text-center text-sm font-bold text-slate-900 outline-none dark:text-white"
            />

            <button
              type="button"
              onClick={() => changeQuantity(step)}
              aria-label={`Increase ${service.name} quantity`}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700 transition hover:bg-teal-100 active:scale-90 dark:bg-teal-900/40 dark:text-teal-400"
            >
              <Plus size={15} />
            </button>
          </div>
        )}
      </div>

      {quantity > 0 && (
        <p
          aria-live="polite"
          className="mt-4 rounded-lg bg-teal-50 px-3 py-2 text-right text-sm font-bold text-teal-800 dark:bg-teal-900/20 dark:text-teal-400"
        >
          {formatAmount(quantity * Number(service.pricePerUnit || 0))}
        </p>
      )}

      {previewOpen && (
        <ImagePreview
          service={service}
          src={imageUrl}
          quantity={quantity}
          onAdd={onAdd}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </article>
  );
}

export function SelectionBar({ count, subtotal }) {
  if (!count) return null;

  return (
    <div className="sticky bottom-4 z-30 flex items-center justify-between gap-3 rounded-2xl bg-slate-900 p-4 text-white shadow-lg dark:border dark:border-slate-700">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <ShoppingBag size={17} />
        {count} selected, {formatAmount(subtotal)}
      </p>

      <button
        type="button"
        onClick={() =>
          document
            .getElementById("order-selection")
            ?.scrollIntoView({ behavior: "smooth" })
        }
        className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold transition hover:bg-teal-700"
      >
        View selection
      </button>
    </div>
  );
}
