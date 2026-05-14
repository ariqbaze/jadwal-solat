'use client';

import { useEffect, useRef, useState } from 'react';
import { Alert, Badge, Button, Card, FloatButton, Spin, Tooltip, Typography } from 'antd';
import {
  BellOutlined,
  BulbOutlined,
  ClockCircleOutlined,
  DatabaseOutlined,
  EnvironmentOutlined,
  MoonOutlined,
  ReloadOutlined,
  StarOutlined,
  SunOutlined,
} from '@ant-design/icons';
import { useTheme } from './providers';

const { Title, Text } = Typography;

interface PrayerTimes {
  Fajr: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

interface YearCache {
  year: number;
  city: string;
  lat: number;
  lon: number;
  data: Record<string, PrayerTimes>;
}

interface PrayerCard {
  key: string;
  label: string;
  time: string;
  icon: React.ReactNode;
  color: string;
}

function cacheKey(year: number) {
  return `jadwal-solat-${year}`;
}

function todayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getCurrentPrayer(cards: PrayerCard[]): string {
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  let current = cards[cards.length - 1].key;
  for (let i = 0; i < cards.length; i++) {
    const [h, m] = cards[i].time.split(':').map(Number);
    if (nowMinutes >= h * 60 + m) {
      current = cards[i].key;
    }
  }
  return current;
}

async function fetchAndCache(lat: number, lon: number): Promise<YearCache> {
  const year = new Date().getFullYear();
  const [calRes, geoRes] = await Promise.all([
    fetch(
      `https://api.aladhan.com/v1/calendar/${year}?latitude=${lat}&longitude=${lon}&method=20`
    ),
    fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
      { headers: { 'Accept-Language': 'id' } }
    ),
  ]);

  if (!calRes.ok) throw new Error('Gagal mengambil data kalender sholat.');
  const calData = await calRes.json();

  const geoData = geoRes.ok ? await geoRes.json() : null;
  const addr = geoData?.address ?? {};
  const city =
    addr.city || addr.town || addr.regency || addr.county || addr.state || 'Lokasi Anda';

  const data: Record<string, PrayerTimes> = {};
  for (const days of Object.values(calData.data) as Record<string, unknown>[][]) {
    for (const day of days) {
      const d = day as {
        date: { gregorian: { date: string } };
        timings: Record<string, string>;
      };
      const [dd, mm, yyyy] = d.date.gregorian.date.split('-');
      const key = `${yyyy}-${mm}-${dd}`;
      data[key] = {
        Fajr: d.timings.Fajr.split(' ')[0],
        Dhuhr: d.timings.Dhuhr.split(' ')[0],
        Asr: d.timings.Asr.split(' ')[0],
        Maghrib: d.timings.Maghrib.split(' ')[0],
        Isha: d.timings.Isha.split(' ')[0],
      };
    }
  }

  const cache: YearCache = { year, city, lat, lon, data };
  localStorage.setItem(cacheKey(year), JSON.stringify(cache));
  return cache;
}

export default function JadwalSolatPage() {
  const { isDark, toggleTheme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [city, setCity] = useState<string>('');
  const [date, setDate] = useState<string>('');
  const [times, setTimes] = useState<PrayerTimes | null>(null);
  const [clock, setClock] = useState<string>('');
  const [fromCache, setFromCache] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>('default');
  const [scheduledCount, setScheduledCount] = useState(0);
  const notifTimeouts = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setClock(
        now.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotifPermission(Notification.permission);
    }
  }, []);

  const loadData = (forceRefresh = false) => {
    const year = new Date().getFullYear();
    const key = cacheKey(year);

    setDate(
      new Date().toLocaleDateString('id-ID', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    );

    // --- Cek localStorage ---
    if (!forceRefresh) {
      try {
        const raw = localStorage.getItem(key);
        if (raw) {
          const cache: YearCache = JSON.parse(raw);
          const t = cache.data[todayKey()];
          if (t) {
            setTimes(t);
            setCity(cache.city);
            setFromCache(true);
            setLoading(false);
            return;
          }
        }
      } catch {
        // cache rusak, hapus dan lanjut fetch
        localStorage.removeItem(key);
      }
    }

    // --- Tidak ada cache: ambil lokasi lalu fetch ---
    if (!navigator.geolocation) {
      setError('Browser Anda tidak mendukung geolocation.');
      setLoading(false);
      setRefreshing(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const cache = await fetchAndCache(latitude, longitude);
          const t = cache.data[todayKey()];
          if (!t) throw new Error('Data hari ini tidak tersedia di kalender.');
          setTimes(t);
          setCity(cache.city);
          setFromCache(false);
          setError(null);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
        } finally {
          setLoading(false);
          setRefreshing(false);
        }
      },
      (err) => {
        const messages: Record<number, string> = {
          1: 'Izin lokasi ditolak. Aktifkan izin lokasi di browser Anda.',
          2: 'Lokasi tidak dapat ditentukan.',
          3: 'Permintaan lokasi timeout.',
        };
        setError(messages[err.code] ?? 'Gagal mendapatkan lokasi.');
        setLoading(false);
        setRefreshing(false);
      },
      { timeout: 10000 }
    );
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    return () => { notifTimeouts.current.forEach(clearTimeout); };
  }, []);

  const handleRefresh = () => {
    const year = new Date().getFullYear();
    localStorage.removeItem(cacheKey(year));
    setRefreshing(true);
    setError(null);
    setTimes(null);
    setCity('');
    setFromCache(false);
    loadData(true);
  };

  const prayerCards: PrayerCard[] = times
    ? [
        { key: 'subuh',   label: 'Subuh',   time: times.Fajr,    icon: <StarOutlined />,         color: isDark ? '#818cf8' : '#4f46e5' },
        { key: 'dzuhur',  label: 'Dzuhur',  time: times.Dhuhr,   icon: <SunOutlined />,          color: isDark ? '#38bdf8' : '#0284c7' },
        { key: 'ashar',   label: 'Ashar',   time: times.Asr,     icon: <ClockCircleOutlined />,  color: isDark ? '#34d399' : '#059669' },
        { key: 'maghrib', label: 'Maghrib', time: times.Maghrib, icon: <SunOutlined />,          color: isDark ? '#fb923c' : '#ea580c' },
        { key: 'isya',    label: 'Isya',    time: times.Isha,    icon: <MoonOutlined />,         color: isDark ? '#a78bfa' : '#7c3aed' },
      ]
    : [];

  const currentPrayer = times ? getCurrentPrayer(prayerCards) : null;

  function scheduleNotifications(cards: PrayerCard[]): number {
    notifTimeouts.current.forEach(clearTimeout);
    notifTimeouts.current = [];
    const now = new Date();
    let count = 0;
    for (const card of cards) {
      const [h, m] = card.time.split(':').map(Number);
      const target = new Date(now);
      target.setHours(h, m, 0, 0);
      const ms = target.getTime() - now.getTime();
      if (ms > 0) {
        const id = setTimeout(() => {
          new Notification(`Waktu ${card.label}`, {
            body: `${card.time} — Saatnya sholat ${card.label}`,
            icon: '/icons/icon-192.png',
            tag: `solat-${card.key}`,
          });
        }, ms);
        notifTimeouts.current.push(id);
        count++;
      }
    }
    return count;
  }

  const handleActivateNotif = async () => {
    if (!('Notification' in window)) return;
    let perm = Notification.permission;
    if (perm === 'default') {
      perm = await Notification.requestPermission();
      setNotifPermission(perm);
    }
    if (perm === 'granted') {
      const count = scheduleNotifications(prayerCards);
      setScheduledCount(count);
      setNotifEnabled(true);
    }
  };

  return (
    <main className="min-h-screen" style={{ background: isDark ? '#0d1117' : '#f1f5f9' }}>
      {/* Header */}
      <div
        style={{
          background: isDark ? 'linear-gradient(180deg, #161b22 0%, #0d1117 100%)' : 'linear-gradient(180deg, #14532d 0%, #166534 100%)',
          borderBottom: isDark ? '1px solid #2e3250' : '1px solid #15803d',
          padding: '40px 24px 32px',
          textAlign: 'center',
          color: '#fff',
          position: 'relative',
        }}
      >
        <Title level={1} style={{ color: '#fff', margin: 0, fontSize: 32 }}>
          🕌 Jadwal Sholat
        </Title>

        {city && (
          <Text style={{ color: isDark ? '#94a3b8' : '#bbf7d0', fontSize: 16, display: 'block', marginTop: 8 }}>
            <EnvironmentOutlined style={{ marginRight: 6 }} />
            {city}
          </Text>
        )}
        {date && (
          <Text style={{ color: isDark ? '#64748b' : '#86efac', fontSize: 14, display: 'block', marginTop: 4 }}>
            {date}
          </Text>
        )}
        {clock && (
          <Text
            style={{
              color: '#c9a84c',
              fontSize: 48,
              fontWeight: 700,
              display: 'block',
              marginTop: 12,
              letterSpacing: 4,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {clock}
          </Text>
        )}

        <div style={{ marginTop: 8, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
          <Text style={{ color: isDark ? '#3d4a5c' : '#86efac', fontSize: 12 }}>Sumber: Kementerian Agama RI</Text>
          {fromCache && (
            <Tooltip title={`Data tahun ${new Date().getFullYear()} tersimpan di perangkat`}>
              <Text style={{ color: isDark ? '#2e3250' : '#86efac', fontSize: 12, cursor: 'default' }}>
                <DatabaseOutlined style={{ marginRight: 4 }} />
                Cache
              </Text>
            </Tooltip>
          )}
          <Tooltip title="Perbarui lokasi &amp; jadwal">
            <Button
              type="text"
              size="small"
              icon={<ReloadOutlined spin={refreshing} />}
              onClick={handleRefresh}
              loading={refreshing}
              style={{ color: isDark ? '#3d4a5c' : '#86efac', padding: '0 4px', height: 20, minWidth: 0 }}
            />
          </Tooltip>
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '32px 16px' }}>
        {error && (
          <Alert
            message="Gagal Memuat Jadwal"
            description={error}
            type="error"
            showIcon
            style={{ marginBottom: 24, borderRadius: 12 }}
          />
        )}

        {(loading || refreshing) && (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <Spin size="large" />
            <Text style={{ display: 'block', marginTop: 16, color: isDark ? '#64748b' : '#475569' }}>
              {refreshing ? 'Memperbarui jadwal...' : 'Memeriksa cache dan memuat jadwal...'}
            </Text>
          </div>
        )}

        {!loading && !refreshing && !error && times && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: 16,
            }}
          >
            {prayerCards.map((card) => {
              const isCurrent = card.key === currentPrayer;
              return (
                <div key={card.key}>
                  <Badge.Ribbon
                    text="Sekarang"
                    color="#c9a84c"
                    style={{ display: isCurrent ? 'block' : 'none' }}
                  >
                    <Card
                      hoverable
                      variant="outlined"
                      style={{
                        textAlign: 'center',
                        borderRadius: 12,
                        background: isDark ? '#161b22' : '#ffffff',
                        border: isCurrent
                          ? '1.5px solid #c9a84c'
                          : isDark ? '1px solid #2e3250' : '1px solid #e2e8f0',
                        boxShadow: isCurrent
                          ? '0 0 20px rgba(201,168,76,0.2)'
                          : isDark ? '0 2px 8px rgba(0,0,0,0.4)' : '0 2px 8px rgba(0,0,0,0.08)',
                      }}
                      styles={{ body: { padding: '20px 12px' } }}
                    >
                      <div
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: '50%',
                          background: card.color + '18',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          margin: '0 auto 12px',
                          fontSize: 22,
                          color: card.color,
                        }}
                      >
                        {card.icon}
                      </div>
                      <Text
                        strong
                        style={{ display: 'block', fontSize: 13, color: isDark ? '#64748b' : '#94a3b8', marginBottom: 6 }}
                      >
                        {card.label}
                      </Text>
                      <Title
                        level={3}
                        style={{ margin: 0, color: card.color, fontVariantNumeric: 'tabular-nums' }}
                      >
                        {card.time}
                      </Title>
                    </Card>
                  </Badge.Ribbon>
                </div>
              );
            })}
          </div>
        )}
        {!loading && !refreshing && !error && times && (
          <div style={{ marginTop: 24, textAlign: 'center' }}>
            {notifPermission === 'denied' ? (
              <Text style={{ color: isDark ? '#64748b' : '#94a3b8', fontSize: 13 }}>
                <BellOutlined style={{ marginRight: 6 }} />
                Izin notifikasi ditolak. Aktifkan di pengaturan browser.
              </Text>
            ) : notifEnabled ? (
              <Text style={{ color: scheduledCount > 0 ? '#c9a84c' : isDark ? '#64748b' : '#94a3b8', fontSize: 14 }}>
                <BellOutlined style={{ marginRight: 6 }} />
                {scheduledCount > 0
                  ? `Notifikasi aktif — ${scheduledCount} waktu sholat tersisa hari ini`
                  : 'Semua waktu sholat hari ini telah berlalu'}
              </Text>
            ) : (
              <Button
                type="primary"
                icon={<BellOutlined />}
                onClick={handleActivateNotif}
                style={{ background: '#c9a84c', borderColor: '#c9a84c', color: '#0d1117', fontWeight: 600 }}
              >
                Aktifkan Notifikasi Hari Ini
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Float Button Toggle Tema */}
      <FloatButton
        icon={isDark ? <SunOutlined /> : <BulbOutlined />}
        tooltip={isDark ? 'Ganti ke Light Mode' : 'Ganti ke Dark Mode'}
        onClick={toggleTheme}
        style={{ bottom: 32, right: 32 }}
      />
    </main>
  );
}
