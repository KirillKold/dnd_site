"use client";

import React, { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import {
  ImageOverlay,
  MapContainer,
  Marker,
  ZoomControl,
  useMap,
  useMapEvents,
} from "react-leaflet";
import {
  Compass,
  Crown,
  Info,
  Loader2,
  MapPin as MapPinIcon,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthProvider";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { PIN_CATEGORY_CONFIG } from "@/lib/dnd";
import type { MapPin, MapPinCategory } from "@/types/database";

const MAP_WIDTH = 1600;
const MAP_HEIGHT = 900;
const IMAGE_BOUNDS: L.LatLngBoundsExpression = [
  [0, 0],
  [MAP_HEIGHT, MAP_WIDTH],
];
const MAX_BOUNDS: L.LatLngBoundsExpression = [
  [-180, -260],
  [MAP_HEIGHT + 180, MAP_WIDTH + 260],
];

function percentToLatLng(xPercent: number, yPercent: number): [number, number] {
  const lat = ((100 - yPercent) / 100) * MAP_HEIGHT;
  const lng = (xPercent / 100) * MAP_WIDTH;
  return [lat, lng];
}

function latLngToPercent(lat: number, lng: number): { x: number; y: number } | null {
  const x = (lng / MAP_WIDTH) * 100;
  const y = ((MAP_HEIGHT - lat) / MAP_HEIGHT) * 100;
  if (x < 0 || x > 100 || y < 0 || y > 100) return null;
  return {
    x: Math.round(x * 100) / 100,
    y: Math.round(y * 100) / 100,
  };
}

function createPinIcon(category: MapPinCategory, selected: boolean): L.DivIcon {
  const color = PIN_CATEGORY_CONFIG[category]?.color ?? "#d4af37";
  const ring = selected
    ? `box-shadow: 0 0 0 4px ${color}44, 0 0 20px ${color}; transform: scale(1.18);`
    : `box-shadow: 0 4px 14px rgba(0,0,0,0.85), 0 0 10px ${color}66;`;

  const symbol =
    category === "city"
      ? "&#9813;"
      : category === "dungeon"
        ? "&#9760;"
        : category === "quest"
          ? "&#10022;"
          : "&#9888;";

  return L.divIcon({
    className: "custom-map-pin-wrapper",
    iconSize: [34, 34],
    iconAnchor: [17, 32],
    html: `
      <div style="
        position: relative;
        width: 32px;
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 180ms ease;
      ">
        <div style="
          width: 28px;
          height: 28px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          background: radial-gradient(circle at 35% 35%, #262b38, #0f1115);
          border: 2px solid ${color};
          display: flex;
          align-items: center;
          justify-content: center;
          ${ring}
        ">
          <span style="
            transform: rotate(45deg);
            color: ${color};
            font-size: 13px;
            line-height: 1;
            font-weight: 700;
          ">${symbol}</span>
        </div>
      </div>
    `,
  });
}

function FitMapInitial() {
  const map = useMap();

  useEffect(() => {
    map.fitBounds(IMAGE_BOUNDS, { padding: [16, 16] });
  }, [map]);

  return null;
}

function MapClickHandler({
  enabled,
  onPickCoords,
}: {
  enabled: boolean;
  onPickCoords: (coords: { x: number; y: number }) => void;
}) {
  useMapEvents({
    click(e) {
      if (!enabled) return;
      const pct = latLngToPercent(e.latlng.lat, e.latlng.lng);
      if (pct) {
        onPickCoords(pct);
      }
    },
  });
  return null;
}

interface WorldMapClientProps {
  initialPins: MapPin[];
  initialIsFallback: boolean;
}

export function WorldMapClient({ initialPins, initialIsFallback }: WorldMapClientProps) {
  const { isDM } = useAuth();
  const [pins, setPins] = useState<MapPin[]>(initialPins);
  const [isFallback, setIsFallback] = useState<boolean>(initialIsFallback);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(initialPins[0]?.id ?? null);
  const [categoryFilter, setCategoryFilter] = useState<"all" | MapPinCategory>("all");

  // DM Edit Mode state
  const [editMode, setEditMode] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [draftCoords, setDraftCoords] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [editingPinId, setEditingPinId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<MapPinCategory>("city");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const visiblePins = useMemo(() => {
    if (categoryFilter === "all") return pins;
    return pins.filter((p) => p.category === categoryFilter);
  }, [pins, categoryFilter]);

  const selectedPin = useMemo(
    () => pins.find((p) => p.id === selectedPinId) ?? null,
    [pins, selectedPinId]
  );

  function openCreateModal(coords: { x: number; y: number }) {
    setDraftCoords(coords);
    setEditingPinId(null);
    setTitle("");
    setCategory("city");
    setDescription("");
    setFormError(null);
    setModalMode("create");
  }

  function openEditModal(pin: MapPin) {
    setDraftCoords({ x: pin.x_percent, y: pin.y_percent });
    setEditingPinId(pin.id);
    setTitle(pin.title);
    setCategory(pin.category);
    setDescription(pin.description);
    setFormError(null);
    setModalMode("edit");
  }

  async function handleSavePin(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setFormError("Укажите название локации.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const supabase = getSupabaseBrowserClient();

      if (modalMode === "create") {
        const { data, error } = await supabase
          .from("map_pins")
          .insert({
            title: title.trim(),
            description: description.trim(),
            x_percent: draftCoords.x,
            y_percent: draftCoords.y,
            category,
          })
          .select("*")
          .single();

        if (error) throw new Error(error.message);

        const created = data as MapPin;
        setPins((prev) => {
          const realOnly = isFallback ? [] : prev.filter((p) => !p.is_fallback);
          return [...realOnly, created];
        });
        setIsFallback(false);
        setSelectedPinId(created.id);
        setModalMode(null);
      } else if (modalMode === "edit" && editingPinId) {
        const { data, error } = await supabase
          .from("map_pins")
          .update({
            title: title.trim(),
            description: description.trim(),
            category,
          })
          .eq("id", editingPinId)
          .select("*")
          .single();

        if (error) throw new Error(error.message);

        const updated = data as MapPin;
        setPins((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        setSelectedPinId(updated.id);
        setModalMode(null);
      }
    } catch {
      setFormError(
        "Не удалось сохранить метку. Убедитесь, что у вас есть права Мастера Игры и схема базы данных применена."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePin(pin: MapPin) {
    if (pin.is_fallback) return;
    setDeleting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.from("map_pins").delete().eq("id", pin.id);
      if (error) throw new Error(error.message);

      setPins((prev) => prev.filter((p) => p.id !== pin.id));
      if (selectedPinId === pin.id) {
        setSelectedPinId(null);
      }
    } catch {
      // Права проверяются политиками RLS
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-4">
      {/* Header & Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#d4af37]">
            <Compass className="h-4 w-4" />
            <span>Атлас Картографа</span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#f4ede0]">
            Карта мира Пепельного Предела
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Category Filters */}
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition cursor-pointer ${
              categoryFilter === "all"
                ? "border-[#d4af37]/70 bg-[#d4af37]/15 text-[#e8c967]"
                : "border-slate-800 bg-[#181b22] text-[#9a9080] hover:text-[#e8e0cf]"
            }`}
          >
            Все ({pins.length})
          </button>

          {(Object.keys(PIN_CATEGORY_CONFIG) as MapPinCategory[]).map((cat) => {
            const cfg = PIN_CATEGORY_CONFIG[cat];
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition cursor-pointer ${
                  active
                    ? cfg.badgeClass
                    : "border-slate-800 bg-[#181b22] text-[#9a9080] hover:text-[#e8e0cf]"
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: cfg.color }}
                />
                <span>{cfg.shortLabel}</span>
              </button>
            );
          })}

          {/* DM-only Map Edit Mode Toggle */}
          {isDM && (
            <button
              type="button"
              onClick={() => setEditMode((prev) => !prev)}
              className={`ml-0 sm:ml-2 inline-flex items-center gap-2 rounded-lg border px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                editMode
                  ? "border-[#d4af37] bg-[#d4af37] text-[#0f1115] shadow-[0_0_20px_rgba(212,175,55,0.4)]"
                  : "border-[#d4af37]/60 bg-[#d4af37]/12 text-[#e8c967] hover:bg-[#d4af37]/25"
              }`}
            >
              <Crown className="h-3.5 w-3.5" />
              <span>
                {editMode ? "Режим правки карты: ВКЛ" : "Режим правки карты"}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* DM Edit Mode Active Banner */}
      {isDM && editMode && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#d4af37]/50 bg-[#d4af37]/12 px-4 py-2.5 text-xs sm:text-sm text-[#f4e5b5]">
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-[#d4af37]" />
            <span>
              <strong>Режим правки карты активен:</strong> нажмите в любую точку карты, чтобы
              начертать новую метку локации.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setEditMode(false)}
            className="text-xs font-semibold uppercase tracking-wider text-[#d4af37] hover:underline cursor-pointer"
          >
            Готово
          </button>
        </div>
      )}

      {/* Fallback Preview Notice */}
      {isFallback && (
        <div className="flex items-start gap-3 rounded-xl border border-[#d4af37]/25 bg-[#181b22]/90 px-4 py-2.5 text-xs text-[#c5bdb0]">
          <Info className="h-4 w-4 shrink-0 text-[#d4af37] mt-0.5" />
          <span>
            Отображаются демонстрационные метки картографа, пока таблица локаций в базе данных
            пуста или ещё не инициализирована.
          </span>
        </div>
      )}

      {/* Map + Side Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Interactive Leaflet Map */}
        <div
          className={`lg:col-span-8 xl:col-span-9 relative overflow-hidden rounded-2xl border border-[#d4af37]/30 bg-[#0a0c10] shadow-[0_20px_50px_-15px_rgba(0,0,0,0.9)] ${
            editMode && isDM ? "map-edit-cursor" : ""
          }`}
          style={{ height: "min(70vh, 660px)", minHeight: "420px" }}
        >
          <MapContainer
            crs={L.CRS.Simple}
            center={[MAP_HEIGHT / 2, MAP_WIDTH / 2]}
            zoom={-0.5}
            minZoom={-1.5}
            maxZoom={2.5}
            zoomSnap={0.25}
            zoomControl={false}
            maxBounds={MAX_BOUNDS}
            maxBoundsViscosity={0.85}
            className="h-full w-full z-0"
          >
            <ZoomControl
              position="topleft"
              zoomInTitle="Приблизить карту"
              zoomOutTitle="Отдалить карту"
            />
            <FitMapInitial />
            <ImageOverlay url="/world-map.jpg" bounds={IMAGE_BOUNDS} />
            <MapClickHandler enabled={editMode && isDM} onPickCoords={openCreateModal} />

            {visiblePins.map((pin) => (
              <Marker
                key={pin.id}
                position={percentToLatLng(pin.x_percent, pin.y_percent)}
                icon={createPinIcon(pin.category, pin.id === selectedPinId)}
                eventHandlers={{
                  click: () => setSelectedPinId(pin.id),
                }}
              />
            ))}
          </MapContainer>
        </div>

        {/* Location Details Side Panel */}
        <aside className="lg:col-span-4 xl:col-span-3 flex flex-col gap-4">
          <div className="gothic-card flex-1 rounded-2xl p-5 flex flex-col justify-between">
            {selectedPin ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
                      PIN_CATEGORY_CONFIG[selectedPin.category]?.badgeClass
                    }`}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor: PIN_CATEGORY_CONFIG[selectedPin.category]?.color,
                      }}
                    />
                    {PIN_CATEGORY_CONFIG[selectedPin.category]?.label}
                  </span>

                  <button
                    type="button"
                    onClick={() => setSelectedPinId(null)}
                    className="rounded p-1 text-[#8d8578] hover:text-[#e8e0cf] cursor-pointer"
                    aria-label="Закрыть описание локации"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div>
                  <h2 className="font-display text-2xl font-bold text-[#f4ede0]">
                    {selectedPin.title}
                  </h2>
                  <p className="mt-1 text-[11px] font-mono text-[#8d8578]">
                    Координаты: {selectedPin.x_percent.toFixed(1)}% В &bull;{" "}
                    {selectedPin.y_percent.toFixed(1)}% Ю
                  </p>
                </div>

                <div className="gothic-divider" />

                <p className="text-sm leading-relaxed text-[#cfc6b6] whitespace-pre-line">
                  {selectedPin.description ||
                    "Летописные сведения об этом месте пока не внесены."}
                </p>

                {isDM && !selectedPin.is_fallback && (
                  <div className="flex items-center gap-2 pt-3 border-t border-[#d4af37]/15">
                    <button
                      type="button"
                      onClick={() => openEditModal(selectedPin)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#d4af37]/40 bg-[#d4af37]/10 px-3 py-2 text-xs font-semibold text-[#e8c967] hover:bg-[#d4af37]/20 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Изменить</span>
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => handleDeletePin(selectedPin)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-900/60 bg-red-950/30 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-950/60 disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{deleting ? "..." : "Удалить"}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
                <MapPinIcon className="h-9 w-9 text-[#d4af37]/45" />
                <h3 className="mt-3 font-display text-lg font-semibold text-[#e8e0cf]">
                  Выберите локацию
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#9a9080]">
                  Нажмите на любую метку на карте, чтобы прочесть её хронику, узнать об угрозах
                  и слухах.
                </p>
              </div>
            )}

            {/* Quick Location Jump List */}
            <div className="mt-6 border-t border-[#d4af37]/15 pt-4">
              <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9a9080]">
                Отмеченные земли ({visiblePins.length})
              </p>
              <div className="max-h-44 space-y-1 overflow-y-auto pr-1">
                {visiblePins.map((pin) => (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={() => setSelectedPinId(pin.id)}
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition cursor-pointer ${
                      pin.id === selectedPinId
                        ? "bg-[#d4af37]/15 text-[#e8c967] font-semibold"
                        : "text-[#b8b0a0] hover:bg-[#1f232d] hover:text-[#e8e0cf]"
                    }`}
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: PIN_CATEGORY_CONFIG[pin.category]?.color }}
                    />
                    <span className="truncate">{pin.title}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Create / Edit Marker Modal (DM Only) */}
      {modalMode && isDM && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="gothic-card w-full max-w-md overflow-hidden rounded-xl border-[#d4af37]/40">
            <div className="flex items-center justify-between border-b border-[#d4af37]/20 bg-[#14171e] px-5 py-4">
              <h2 className="font-display text-xl font-bold text-[#e8c967]">
                {modalMode === "create" ? "Новая метка на карте" : "Редактировать метку"}
              </h2>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded p-1 text-[#9a9080] hover:text-[#e8e0cf] cursor-pointer"
                aria-label="Закрыть окно"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSavePin} className="p-5 space-y-4">
              {formError && (
                <div className="rounded-lg border border-red-500/40 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200">
                  {formError}
                </div>
              )}

              <div className="rounded-lg border border-[#d4af37]/20 bg-[#11141a] px-3 py-2 text-xs font-mono text-[#a69e8e]">
                Позиция: {draftCoords.x.toFixed(2)}% В &bull; {draftCoords.y.toFixed(2)}% Ю
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#c5bdb0] mb-1.5">
                  Название локации *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="например, Крипта Королевы Воронов"
                  className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] px-3.5 py-2 text-sm text-[#e8e0cf] focus:border-[#d4af37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#c5bdb0] mb-1.5">
                  Категория
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as MapPinCategory)}
                  className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] px-3.5 py-2 text-sm text-[#e8e0cf] focus:border-[#d4af37] focus:outline-none"
                >
                  <option value="city">Город / Твердыня</option>
                  <option value="dungeon">Подземелье / Руины</option>
                  <option value="quest">Задание</option>
                  <option value="danger">Опасность</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#c5bdb0] mb-1.5">
                  Описание и предания
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Опишите слухи, правящие фракции или опасности, поджидающие путников..."
                  className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] px-3.5 py-2 text-sm leading-relaxed text-[#e8e0cf] focus:border-[#d4af37] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#c5bdb0] cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#d4af37] bg-gradient-to-b from-[#d4af37] to-[#b08d26] px-5 py-2 text-xs font-bold uppercase tracking-widest text-[#0f1115] disabled:opacity-50 cursor-pointer"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>
                    {modalMode === "create" ? "Сохранить метку" : "Обновить метку"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
