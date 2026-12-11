"use client";

import React, { useState } from "react";
import { Loader2, Trash2, Upload, X } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { DEFAULT_STATS, STAT_DEFINITIONS, formatModifier, normalizeStats } from "@/lib/dnd";
import type { Character, CharacterStats, CharacterStatus } from "@/types/database";

interface CharacterFormModalProps {
  mode: "create" | "edit";
  userId: string;
  initialCharacter?: Character;
  onClose: () => void;
  onSaved: (saved: Character) => void;
  onDeleted?: (deletedId: string) => void;
}

export function CharacterFormModal({
  mode,
  userId,
  initialCharacter,
  onClose,
  onSaved,
  onDeleted,
}: CharacterFormModalProps) {
  const [name, setName] = useState(initialCharacter?.name ?? "");
  const [race, setRace] = useState(initialCharacter?.race ?? "Человек");
  const [characterClass, setCharacterClass] = useState(
    initialCharacter?.character_class ?? "Воин"
  );
  const [level, setLevel] = useState(initialCharacter?.level ?? 1);
  const [status, setStatus] = useState<CharacterStatus>(initialCharacter?.status ?? "alive");
  const [avatarUrl, setAvatarUrl] = useState(initialCharacter?.avatar_url ?? "");
  const [shortBio, setShortBio] = useState(initialCharacter?.short_bio ?? "");
  const [backstory, setBackstory] = useState(initialCharacter?.backstory ?? "");
  const [armorClass, setArmorClass] = useState(initialCharacter?.armor_class ?? 14);
  const [maxHp, setMaxHp] = useState(initialCharacter?.max_hp ?? 20);
  const [currentHp, setCurrentHp] = useState(initialCharacter?.current_hp ?? 20);
  const [speed, setSpeed] = useState(initialCharacter?.speed ?? 30);
  const [stats, setStats] = useState<CharacterStats>(
    initialCharacter ? normalizeStats(initialCharacter.stats) : { ...DEFAULT_STATS }
  );
  const [inventory, setInventory] = useState(initialCharacter?.inventory ?? "");

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateStat(key: keyof CharacterStats, value: number) {
    const clamped = Number.isNaN(value) ? 10 : Math.min(30, Math.max(1, value));
    setStats((prev) => ({ ...prev, [key]: clamped }));
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Пожалуйста, выберите файл изображения (PNG, JPG или WebP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Размер изображения портрета не должен превышать 5 МБ.");
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || "png";
      const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const { data: publicData } = supabase.storage.from("avatars").getPublicUrl(filePath);
      setAvatarUrl(publicData.publicUrl);
    } catch {
      setError(
        "Не удалось загрузить портрет. Убедитесь, что хранилище портретов создано через скрипт схемы базы данных."
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Укажите имя персонажа.");
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const payload = {
        name: name.trim(),
        race: race.trim() || "Неизвестно",
        character_class: characterClass.trim() || "Искатель приключений",
        level: Math.min(20, Math.max(1, Number(level) || 1)),
        status,
        avatar_url: avatarUrl.trim() || null,
        short_bio: shortBio.trim(),
        backstory: backstory.trim(),
        armor_class: Math.max(0, Number(armorClass) || 10),
        max_hp: Math.max(1, Number(maxHp) || 10),
        current_hp: Math.max(0, Number(currentHp) || 0),
        speed: Math.max(0, Number(speed) || 30),
        stats,
        inventory: inventory.trim(),
      };

      if (mode === "create") {
        const { data, error: insertError } = await supabase
          .from("characters")
          .insert({ ...payload, user_id: userId })
          .select("*")
          .single();

        if (insertError) throw new Error(insertError.message);
        onSaved({ ...(data as Character), stats: normalizeStats(data.stats) });
      } else if (initialCharacter) {
        const { data, error: updateError } = await supabase
          .from("characters")
          .update(payload)
          .eq("id", initialCharacter.id)
          .select("*")
          .single();

        if (updateError) throw new Error(updateError.message);
        onSaved({ ...(data as Character), stats: normalizeStats(data.stats) });
      }
    } catch {
      setError(
        "Не удалось сохранить персонажа. Проверьте права доступа и убедитесь, что таблицы базы данных инициализированы."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!initialCharacter) return;
    setError(null);
    setDeleting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: deleteError } = await supabase
        .from("characters")
        .delete()
        .eq("id", initialCharacter.id);

      if (deleteError) throw new Error(deleteError.message);
      onDeleted?.(initialCharacter.id);
    } catch {
      setError("Не удалось удалить персонажа. Проверьте права доступа.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="character-form-title"
    >
      <div className="gothic-card relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border-[#d4af37]/40">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#d4af37]/20 bg-[#14171e] px-6 py-4">
          <h2 id="character-form-title" className="font-display text-2xl font-bold text-[#e8c967]">
            {mode === "create"
              ? "Создание нового героя"
              : `Редактирование: ${initialCharacter?.name ?? ""}`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#9a9080] hover:bg-[#232734] hover:text-[#e8e0cf] cursor-pointer"
            aria-label="Закрыть окно"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-6">
          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-950/50 px-4 py-3 text-sm text-red-200">
              {error}
            </div>
          )}

          {/* Avatar Upload & Preview */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-lg border border-[#d4af37]/15 bg-[#12151b] p-4">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-[#d4af37]/35 bg-[#181b22] flex items-center justify-center text-center px-1">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt="Предпросмотр портрета"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="font-display text-xs text-[#8d8578]">Нет портрета</span>
              )}
            </div>
            <div className="flex-1 w-full space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 rounded-lg border border-[#d4af37]/50 bg-[#d4af37]/15 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-[#e8c967] hover:bg-[#d4af37]/25 cursor-pointer transition">
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  <span>{uploading ? "Загрузка..." : "Загрузить портрет"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
                <span className="text-xs text-[#8d8578]">
                  Загрузка файла в облачное хранилище портретов
                </span>
              </div>
              <input
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="Или вставьте прямую ссылку на изображение..."
                className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] px-3 py-1.5 text-xs text-[#e8e0cf] placeholder-[#6f685c] focus:border-[#d4af37] focus:outline-none"
              />
            </div>
          </div>

          {/* Core Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#c5bdb0] mb-1.5">
                Имя персонажа *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="например, Серафина Вален"
                className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] px-3.5 py-2 text-sm text-[#e8e0cf] focus:border-[#d4af37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#c5bdb0] mb-1.5">
                Состояние
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as CharacterStatus)}
                className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] px-3.5 py-2 text-sm text-[#e8e0cf] focus:border-[#d4af37] focus:outline-none"
              >
                <option value="alive">Жив</option>
                <option value="wounded">Ранен</option>
                <option value="missing">Пропал</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#c5bdb0] mb-1.5">
                Раса *
              </label>
              <input
                type="text"
                required
                value={race}
                onChange={(e) => setRace(e.target.value)}
                placeholder="например, Тифлинг, Высший эльф, Горный дварф"
                className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] px-3.5 py-2 text-sm text-[#e8e0cf] focus:border-[#d4af37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#c5bdb0] mb-1.5">
                Класс *
              </label>
              <input
                type="text"
                required
                value={characterClass}
                onChange={(e) => setCharacterClass(e.target.value)}
                placeholder="например, Паладин — Клятва Мести"
                className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] px-3.5 py-2 text-sm text-[#e8e0cf] focus:border-[#d4af37] focus:outline-none"
              />
            </div>
          </div>

          {/* Combat Vitals */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#c5bdb0] mb-1">
                Уровень
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={level}
                onChange={(e) => setLevel(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] px-3 py-2 text-sm font-semibold text-[#e8c967] focus:border-[#d4af37] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#c5bdb0] mb-1">
                КД (Доспех)
              </label>
              <input
                type="number"
                min={0}
                max={40}
                value={armorClass}
                onChange={(e) => setArmorClass(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] px-3 py-2 text-sm font-semibold text-[#e8e0cf] focus:border-[#d4af37] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#c5bdb0] mb-1">
                Текущие хиты
              </label>
              <input
                type="number"
                min={0}
                value={currentHp}
                onChange={(e) => setCurrentHp(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] px-3 py-2 text-sm font-semibold text-[#e8e0cf] focus:border-[#d4af37] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#c5bdb0] mb-1">
                Макс. хиты
              </label>
              <input
                type="number"
                min={1}
                value={maxHp}
                onChange={(e) => setMaxHp(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] px-3 py-2 text-sm font-semibold text-[#e8e0cf] focus:border-[#d4af37] focus:outline-none"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#c5bdb0] mb-1">
                Скорость (фт.)
              </label>
              <input
                type="number"
                min={0}
                step={5}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] px-3 py-2 text-sm font-semibold text-[#e8e0cf] focus:border-[#d4af37] focus:outline-none"
              />
            </div>
          </div>

          {/* Six Core Attributes */}
          <div>
            <h3 className="font-display text-base font-bold uppercase tracking-wider text-[#d4af37] mb-3">
              Характеристики
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {STAT_DEFINITIONS.map((def) => (
                <div
                  key={def.key}
                  className="rounded-lg border border-[#d4af37]/20 bg-[#12151b] p-3 text-center"
                >
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#9a9080]">
                    {def.label}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={stats[def.key]}
                    onChange={(e) => updateStat(def.key, Number(e.target.value))}
                    className="mt-1.5 w-full rounded border border-slate-700/80 bg-[#0f1115] py-1 text-center text-base font-bold text-[#e8e0cf] focus:border-[#d4af37] focus:outline-none"
                  />
                  <div className="mt-1.5 text-xs font-semibold text-[#d4af37]">
                    {def.abbr} ({formatModifier(stats[def.key])})
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Short Bio */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#c5bdb0] mb-1.5">
              Краткая биография
            </label>
            <input
              type="text"
              value={shortBio}
              onChange={(e) => setShortBio(e.target.value)}
              placeholder="Краткое описание или титул для карточки героя..."
              className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] px-3.5 py-2 text-sm text-[#e8e0cf] focus:border-[#d4af37] focus:outline-none"
            />
          </div>

          {/* Full Backstory */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#c5bdb0] mb-1.5">
              Предыстория
            </label>
            <textarea
              rows={5}
              value={backstory}
              onChange={(e) => setBackstory(e.target.value)}
              placeholder="Изложите полную историю вашего героя. Разделяйте абзацы пустой строкой..."
              className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] px-3.5 py-2.5 text-sm leading-relaxed text-[#e8e0cf] focus:border-[#d4af37] focus:outline-none"
            />
          </div>

          {/* Inventory / Notes */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#c5bdb0] mb-1.5">
              Снаряжение и заметки
            </label>
            <textarea
              rows={4}
              value={inventory}
              onChange={(e) => setInventory(e.target.value)}
              placeholder="- Длинный меч&#10;- Набор путешественника&#10;- 50 зм"
              className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] px-3.5 py-2.5 text-sm font-mono leading-relaxed text-[#e8e0cf] focus:border-[#d4af37] focus:outline-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d4af37]/15 pt-4">
            {mode === "edit" && initialCharacter ? (
              <div>
                {confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-red-300">Удалить безвозвратно?</span>
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={deleting}
                      className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-50 cursor-pointer"
                    >
                      {deleting ? "Удаление..." : "Подтвердить"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-[#c5bdb0] cursor-pointer"
                    >
                      Отмена
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-900/60 bg-red-950/30 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-950/60 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Удалить персонажа</span>
                  </button>
                )}
              </div>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-700/80 bg-[#181b22] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#c5bdb0] hover:text-[#e8e0cf] cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="inline-flex items-center gap-2 rounded-lg border border-[#d4af37] bg-gradient-to-b from-[#d4af37] to-[#b08d26] px-5 py-2 text-xs font-bold uppercase tracking-widest text-[#0f1115] shadow-[0_0_20px_rgba(212,175,55,0.25)] hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{mode === "create" ? "Создать" : "Сохранить"}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
