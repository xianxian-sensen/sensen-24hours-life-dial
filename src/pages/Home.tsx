import { useState } from "react";
import { useDialStore } from "@/store/useDialStore";
import { useReminders } from "@/hooks/useReminders";
import DialCanvas from "@/components/dial/DialCanvas";
import StatsPanel from "@/components/StatsPanel";
import ReviewCard from "@/components/ReviewCard";
import PresetBar from "@/components/PresetBar";
import HistoryView from "@/components/HistoryView";
import SettingsPanel from "@/components/SettingsPanel";
import { cn } from "@/lib/utils";

type Tab = "dial" | "history" | "settings";

const TABS: { id: Tab; label: string; latin: string }[] = [
  { id: "dial", label: "拨盘", latin: "Horologium" },
  { id: "history", label: "历程", latin: "Annales" },
  { id: "settings", label: "设置", latin: "Configuratio" },
];

export default function Home() {
  useReminders();
  const [tab, setTab] = useState<Tab>("dial");
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [reviewToken, setReviewToken] = useState(0);

  const activities = useDialStore((s) => s.activities);
  const boundaries = useDialStore((s) => s.boundaries);
  const history = useDialStore((s) => s.history);
  const snapshotToday = useDialStore((s) => s.snapshotToday);

  function handleGenerate() {
    snapshotToday();
    setReviewToken((t) => t + 1);
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <Starfield />

      <main className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10 py-6 sm:py-10 lg:py-12">
        <Header />

        <nav className="mt-6 flex justify-center gap-1 rounded-full border border-gold-300/20 bg-midnight-950/60 p-1 max-w-md mx-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "flex-1 rounded-full px-4 py-2 text-sm font-serif transition-all",
                tab === t.id
                  ? "bg-gold-300/15 text-gold-100 shadow-glow"
                  : "text-muted hover:text-ink",
              )}
            >
              {t.label}
              <span className="hidden sm:inline ml-1.5 text-[10px] font-mono opacity-60">{t.latin}</span>
              {t.id === "history" && history.length > 0 && (
                <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-gold-300/20 px-1 text-[9px] font-mono text-gold-100">
                  {history.length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="mt-6 sm:mt-8">
          {tab === "dial" && (
            <DialTab
              activities={activities}
              boundaries={boundaries}
              highlighted={highlighted}
              setHighlighted={setHighlighted}
              reviewToken={reviewToken}
              onGenerate={handleGenerate}
            />
          )}
          {tab === "history" && <HistoryView />}
          {tab === "settings" && <SettingsPanel />}
        </div>

        <Footer />
      </main>
    </div>
  );
}

function DialTab({
  activities,
  boundaries,
  highlighted,
  setHighlighted,
  reviewToken,
  onGenerate,
}: {
  activities: ReturnType<typeof useDialStore.getState>["activities"];
  boundaries: number[];
  highlighted: string | null;
  setHighlighted: (id: string | null) => void;
  reviewToken: number;
  onGenerate: () => void;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-6 sm:gap-8 lg:gap-12 items-start">
      <section className="order-1 lg:order-1">
        <div className="relative mx-auto w-full max-w-[420px] sm:max-w-[520px] lg:max-w-[560px] aspect-square animate-fade-up">
          <div
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              background: "radial-gradient(circle, rgba(232,193,106,0.08) 0%, transparent 65%)",
            }}
            aria-hidden
          />
          <div className="relative w-full h-full">
            <DialCanvas activities={activities} boundaries={boundaries} highlightedId={highlighted} />
          </div>
        </div>

        <p className="mt-4 sm:mt-6 text-center font-display italic text-xs sm:text-sm text-muted leading-relaxed max-w-md mx-auto">
          一日之计，悬于此盘。
          <br className="sm:hidden" />
          四事相生，皆有归处。
        </p>
      </section>

      <aside className="order-2 lg:order-2 space-y-4 sm:space-y-5">
        <StatsPanel
          activities={activities}
          boundaries={boundaries}
          highlightedId={highlighted}
          onHighlight={setHighlighted}
        />

        <GenerateButton onClick={onGenerate} />

        <ReviewCard activities={activities} boundaries={boundaries} reviewToken={reviewToken} />

        <PresetBar currentBoundaries={boundaries} currentActivities={activities} />
      </aside>
    </div>
  );
}

function Header() {
  return (
    <header className="text-center">
      <div className="inline-flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
        <span className="h-px w-8 sm:w-12 bg-gradient-to-r from-transparent to-gold-300/60" />
        <span className="font-mono text-[9px] sm:text-[10px] tracking-[0.3em] sm:tracking-[0.4em] text-gold-300/80 uppercase">
          Horologium Vitae
        </span>
        <span className="h-px w-8 sm:w-12 bg-gradient-to-l from-transparent to-gold-300/60" />
      </div>
      <h1 className="font-display text-4xl sm:text-5xl lg:text-7xl text-ink leading-none tracking-wide">
        人生拨盘
      </h1>
      <p className="mt-3 sm:mt-4 font-serif text-xs sm:text-base text-muted leading-relaxed max-w-xl mx-auto px-2">
        将一日二十四时化为星象罗盘，拖动金点分配睡眠、工作、学习与娱乐，
        落笔成文，自见今日之得失。
      </p>
    </header>
  );
}

function GenerateButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-xl border border-gold-300/40 bg-gradient-to-r from-gold-300/15 via-gold-300/10 to-gold-300/15 px-6 py-3.5 text-center transition-all hover:from-gold-300/25 hover:to-gold-300/20 hover:shadow-glow group"
    >
      <span className="font-display text-lg text-gold-100 tracking-wide">生成日复盘</span>
      <span className="ml-2 text-[10px] font-mono text-gold-300/70 tracking-widest uppercase group-hover:text-gold-200">
        Generare
      </span>
    </button>
  );
}

function Footer() {
  return (
    <footer className="mt-16 text-center">
      <span className="h-px w-24 bg-gradient-to-r from-transparent to-gold-300/40 inline-block align-middle" />
      <span className="mx-3 font-mono text-[9px] tracking-[0.3em] text-muted/60 uppercase">
        Tempus Fugit · Memento Mori
      </span>
      <span className="h-px w-24 bg-gradient-to-l from-transparent to-gold-300/40 inline-block align-middle" />
    </footer>
  );
}

function Starfield() {
  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
      {STARS.map((s, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-gold-100"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.r,
            height: s.r,
            opacity: s.o,
            animation: `twinkle ${s.d}s ease-in-out infinite`,
            animationDelay: `${s.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

const STARS = Array.from({ length: 60 }, () => ({
  x: Math.random() * 100,
  y: Math.random() * 100,
  r: Math.random() * 1.8 + 0.4,
  o: Math.random() * 0.5 + 0.2,
  d: Math.random() * 4 + 2,
  delay: Math.random() * 4,
}));
