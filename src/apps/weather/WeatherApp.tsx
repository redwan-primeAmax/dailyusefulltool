import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CloudSun, Droplets, Wind, Eye, Thermometer, MapPin, Search, X, ArrowLeft } from 'lucide-react';
import { ScreenShell } from '../../components/ui/ScreenShell';
import { useOS } from '../../context/OSContext';
import { BD_LOCATIONS, BD_DIVISIONS, seedFrom, type BdLocation } from './bdLocations';

/* ──────────────────────────────────────────────────────────────── */
/*  Deterministic simulated weather                                 */
/* ──────────────────────────────────────────────────────────────── */

const CONDITIONS = [
  { label: 'Sunny', emoji: '☀️' },
  { label: 'Partly Cloudy', emoji: '⛅' },
  { label: 'Overcast', emoji: '🌥️' },
  { label: 'Light Rain', emoji: '🌦️' },
  { label: 'Rainy', emoji: '🌧️' },
  { label: 'Thunderstorm', emoji: '⛈️' },
  { label: 'Hazy', emoji: '🌫️' },
];

const DAY_CONDITIONS = [
  { label: 'Sunny', emoji: '☀️' },
  { label: 'Partly Cloudy', emoji: '⛅' },
  { label: 'Cloudy', emoji: '☁️' },
  { label: 'Rainy', emoji: '🌧️' },
  { label: 'Stormy', emoji: '⛈️' },
];

interface WeatherData {
  condition: string;
  emoji: string;
  temp: number;
  feels: number;
  humidity: number;
  wind: number;
  visibility: number;
  high: number;
  low: number;
  forecast: { day: string; emoji: string; label: string; high: number; low: number }[];
}

function weatherFor(name: string): WeatherData {
  const s = seedFrom(name.toLowerCase());
  const s2 = seedFrom(name + 'b');
  const s3 = seedFrom(name + 'c');
  const cond = CONDITIONS[Math.floor(s * CONDITIONS.length) % CONDITIONS.length];
  const base = 24 + Math.round(s2 * 14);
  const forecastDays = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  return {
    condition: cond.label,
    emoji: cond.emoji,
    temp: base,
    feels: base + Math.round(s3 * 4 - 1),
    humidity: 55 + Math.round(s2 * 35),
    wind: 4 + Math.round(s3 * 22),
    visibility: 6 + Math.round(s * 18),
    high: base + 2 + Math.round(s3 * 3),
    low: base - 5 - Math.round(s2 * 3),
    forecast: forecastDays.map((day, i) => {
      const c = DAY_CONDITIONS[Math.floor(seedFrom(name + day) * DAY_CONDITIONS.length) % DAY_CONDITIONS.length];
      const hi = base + 1 + Math.round(seedFrom(name + day + 'h') * 5);
      return { day, emoji: c.emoji, label: c.label, high: hi, low: hi - 6 - Math.round(i * 0.5) };
    }),
  };
}

const WORLD_CITIES = ['Dhaka', 'Chattogram', 'Sylhet', 'Kolkata', 'Mumbai', 'New Delhi', 'Dubai', 'London', 'New York', 'Tokyo', 'Sydney', 'Singapore'];

/* ──────────────────────────────────────────────────────────────── */
/*  App                                                             */
/* ──────────────────────────────────────────────────────────────── */

export function WeatherApp() {
  const { openScreen } = useOS();
  const [location, setLocation] = useState<{ name: string; district?: string; division?: string }>({ name: 'Dhaka' });
  const [browsing, setBrowsing] = useState(false);

  const w = useMemo(() => weatherFor(location.name), [location.name]);

  return (
    <ScreenShell
      title="Weather"
      subtitle={location.name}
      icon={<CloudSun className="size-4" />}
      contentClassName="!space-y-3.5"
      onOpenSettings={() => openScreen('weather', 'settings')}
      headerActions={
        <button
          type="button"
          onClick={() => setBrowsing(true)}
          className="tap flex items-center gap-1.5 rounded-xl bg-accentsoft px-3 py-2 text-[12px] font-bold text-accent"
        >
          <MapPin className="size-3.5" /> Location
        </button>
      }
    >
      {/* Hero */}
      <div className="card overflow-hidden p-5">
        <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink2">
          <MapPin className="size-3.5 text-accent" />
          <span className="truncate">
            {location.name}
            {location.district && location.name !== location.district && <span className="text-ink3"> · {location.district}</span>}
            {location.division && <span className="text-ink3"> · {location.division}</span>}
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <div>
            <p className="text-[56px] font-light leading-none tabular-nums text-ink">{w.temp}°</p>
            <p className="mt-1.5 text-[14px] font-semibold text-ink">{w.condition}</p>
            <p className="mt-0.5 text-[11.5px] text-ink3 tabular-nums">
              H {w.high}° · L {w.low}° · Feels {w.feels}°
            </p>
          </div>
          <motion.span
            key={location.name}
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 18 }}
            className="text-[64px] leading-none"
          >
            {w.emoji}
          </motion.span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2.5">
        {[
          { icon: Droplets, label: 'Humidity', value: `${w.humidity}%`, color: '#0ea5e9' },
          { icon: Wind, label: 'Wind', value: `${w.wind} km/h`, color: '#8b5cf6' },
          { icon: Eye, label: 'Visibility', value: `${w.visibility} km`, color: '#10b981' },
          { icon: Thermometer, label: 'Feels Like', value: `${w.feels}°C`, color: '#f97316' },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="card flex items-center gap-3 p-3.5">
            <div className="grid size-9 place-items-center rounded-xl" style={{ background: `${color}1f` }}>
              <Icon className="size-4" style={{ color }} />
            </div>
            <div>
              <p className="text-[13.5px] font-bold text-ink tabular-nums">{value}</p>
              <p className="text-[10.5px] text-ink3">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Forecast */}
      <div className="card overflow-hidden">
        <div className="border-b border-hairline px-4 py-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink3">7-Day Forecast</p>
        </div>
        <div className="divide-y divide-hairline">
          {w.forecast.map((f) => (
            <div key={f.day} className="flex items-center gap-3 px-4 py-2.5">
              <span className="w-9 text-[12px] font-semibold text-ink2">{f.day}</span>
              <span className="text-[17px]">{f.emoji}</span>
              <span className="flex-1 text-[12px] text-ink3">{f.label}</span>
              <span className="text-[12.5px] font-bold tabular-nums text-ink">{f.high}°</span>
              <span className="w-7 text-right text-[12px] tabular-nums text-ink3">{f.low}°</span>
            </div>
          ))}
        </div>
      </div>

      <LocationBrowser
        open={browsing}
        onClose={() => setBrowsing(false)}
        onPick={(loc) => { setLocation(loc); setBrowsing(false); }}
        quickCities={WORLD_CITIES}
      />
    </ScreenShell>
  );
}

/* ──────────────────────────────────────────────────────────────── */
/*  Location browser                                                */
/* ──────────────────────────────────────────────────────────────── */

function LocationBrowser({
  open,
  onClose,
  onPick,
  quickCities,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (loc: { name: string; district?: string; division?: string }) => void;
  quickCities: string[];
}) {
  const [q, setQ] = useState('');
  const [division, setDivision] = useState<string | null>(null);

  const queryResults = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return BD_LOCATIONS.filter(
      (l) => l.name.toLowerCase().includes(s) || l.district.toLowerCase().includes(s) || l.division.toLowerCase().includes(s),
    ).slice(0, 30);
  }, [q]);

  const divisionLocations = useMemo(() => {
    if (!division) return [];
    const districts = new Set<string>();
    return BD_LOCATIONS.filter((l) => l.division === division && (districts.has(l.district) ? false : (districts.add(l.district), true)));
  }, [division]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[95] flex items-end sm:items-center"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        >
          <motion.button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/55 backdrop-blur-sm" />
          <motion.div
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="relative z-10 flex max-h-[86%] w-full flex-col overflow-hidden rounded-t-[28px] border-t border-hairline bg-surface text-ink"
          >
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-hairline px-4 py-3">
              <button
                type="button"
                onClick={() => { setDivision(null); setQ(''); }}
                className="tap grid size-9 place-items-center rounded-xl bg-surface2 text-ink2 disabled:opacity-30"
                disabled={!division}
              >
                <ArrowLeft className="size-4" />
              </button>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-bold text-ink">{division ?? 'Location'}</p>
              </div>
              <button type="button" onClick={onClose} className="tap grid size-9 place-items-center rounded-xl bg-surface2 text-ink2">
                <X className="size-4" />
              </button>
            </div>

            {/* Search */}
            <div className="border-b border-hairline p-3">
              <div className="flex items-center gap-2 rounded-2xl border border-hairline bg-surface2 px-3.5 py-2.5">
                <Search className="size-4 text-ink3" />
                <input
                  type="search"
                  name="weather-location-search"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  inputMode="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search city or district"
                  className="flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-ink3"
                />
                {q && (
                  <button type="button" onClick={() => setQ('')} className="text-ink3 hover:text-ink">
                    <X className="size-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Body */}
            <div className="no-scrollbar min-h-[220px] flex-1 overflow-y-auto pb-6">
              {q.trim() ? (
                <div className="divide-y divide-hairline">
                  {queryResults.length === 0 && (
                    <p className="py-10 text-center text-[13px] text-ink3">No matches for “{q}”</p>
                  )}
                  {queryResults.map((l: BdLocation) => (
                    <button
                      key={`${l.district}-${l.name}`}
                      type="button"
                      onClick={() => onPick({ name: l.name, district: l.district, division: l.division })}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface2"
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accentsoft text-accent">
                        <MapPin className="size-3.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-semibold text-ink">
                          {l.name}{l.name !== l.district && <span className="font-normal text-ink3">, {l.district}</span>}
                        </span>
                        <span className="text-[11px] text-ink3">{l.division}</span>
                      </span>
                    </button>
                  ))}
                </div>
              ) : division ? (
                <div className="p-3">
                  <div className="grid grid-cols-2 gap-2">
                    {divisionLocations.map((l: BdLocation) => (
                      <button
                        key={l.district}
                        type="button"
                        onClick={() => onPick({ name: l.name, district: l.district, division: l.division })}
                        className="tap flex items-center gap-2.5 rounded-2xl border border-hairline bg-surface2 p-3 text-left"
                      >
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accentsoft text-accent">
                          <MapPin className="size-3.5" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13.5px] font-semibold text-ink">{l.district}</span>
                          <span className="text-[10.5px] text-ink3">{l.division}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <div className="px-4 pb-1 pt-3">
                    <p className="text-[10.5px] font-bold uppercase tracking-widest text-ink3">Cities</p>
                    <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
                      {quickCities.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => onPick({ name: c })}
                          className="tap shrink-0 rounded-xl border border-hairline bg-surface2 px-3.5 py-1.5 text-[12px] font-semibold text-ink"
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="px-4 pb-1 pt-4">
                    <p className="text-[10.5px] font-bold uppercase tracking-widest text-ink3">Bangladesh Divisions</p>
                  </div>
                  <div className="divide-y divide-hairline">
                    {BD_DIVISIONS.map((div) => (
                      <button
                        key={div}
                        type="button"
                        onClick={() => setDivision(div)}
                        className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-surface2"
                      >
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accentsoft text-accent">
                          <MapPin className="size-4" />
                        </span>
                        <span className="flex-1 text-[14px] font-semibold text-ink">{div}</span>
                        <span className="text-[11px] text-ink3 tabular-nums">
                          {BD_LOCATIONS.filter((l) => l.division === div && l.name === l.district).length}
                        </span>
                        <span className="text-ink3">›</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
