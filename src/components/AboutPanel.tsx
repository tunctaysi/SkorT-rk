import {
  ShieldCheck,
  Radio,
  Palette,
  Star,
  Clock,
  Users,
  TrendingUp,
  Trophy,
  Flag,
  Smartphone,
  Globe,
  Megaphone,
  Ticket,
} from 'lucide-react';
import type { Lang } from '../types/match';
import { SkorTurkEmblem } from './SkorTurkEmblem';

interface AboutPanelProps {
  lang?: Lang;
  onBack: () => void;
  onOpenAdContact?: (placement: string) => void;
}

export function AboutPanel({ lang = 'tr', onBack, onOpenAdContact }: AboutPanelProps) {
  const isEn = lang === 'en';

  const features = isEn
    ? [
        {
          Icon: Trophy,
          title: 'Separate Leagues & Cups Tabs',
          desc: 'Browse domestic leagues and international or national cups in two clean, dedicated tabs without clutter.',
        },
        {
          Icon: Radio,
          title: 'Global Live Matches Hub',
          desc: 'Follow live matches currently underway across major leagues worldwide from a single dedicated Live tab.',
        },
        {
          Icon: Clock,
          title: 'Live Clock & Background Updates',
          desc: 'Match clocks tick smoothly second by second while scores and stats silently stay up to date in the background.',
        },
        {
          Icon: Flag,
          title: 'Corners, Cards, Shots & Red Card Counter',
          desc: 'Track icon-labeled corners, cards, shots on target, total shots, and exact red card counts directly beside team names.',
        },
        {
          Icon: TrendingUp,
          title: 'Odds, Tips, xG & Live Simulation',
          desc: 'Inspect key betting markets, win probabilities, analytical tips, xG values, live commentary, and the 2D pitch simulation.',
        },
        {
          Icon: Ticket,
          title: 'Play Coupon For Me (Statistical)',
          desc: 'Automatically build daily sample coupons from high-probability matches based on stats and odds. Not investment advice.',
        },
        {
          Icon: Users,
          title: 'Lineups, Form & Player Search',
          desc: 'Explore starting XIs, substitutes, league points, last 5 match results, and search players worldwide.',
        },
        {
          Icon: Star,
          title: 'Unified Favorites',
          desc: 'Star matches, leagues, or cups and manage every single favorite together in one dedicated Favorites tab.',
        },
        {
          Icon: ShieldCheck,
          title: 'Copyright-Free Team Color Emblems',
          desc: 'Geometric emblems generated from each club’s primary and secondary colors replace copyrighted logos.',
        },
        {
          Icon: Smartphone,
          title: 'Built for Phone & Desktop',
          desc: 'Responsive bottom navigation, slide-over league drawer, and full-screen match views make mobile tracking effortless.',
        },
        {
          Icon: Palette,
          title: '4 Screen Themes & TR / EN Language',
          desc: 'Switch instantly between Light, Dark, OLED Black, and Ocean Blue themes as well as Turkish and English.',
        },
      ]
    : [
        {
          Icon: Trophy,
          title: 'Ayrı Ligler ve Kupalar Sekmeleri',
          desc: 'Ulusal ligler ile yerel ve uluslararası kupalar birbirinden ayrı sekmelerde düzenli biçimde sunulur; aradığınız turnuvaya saniyeler içinde ulaşırsınız.',
        },
        {
          Icon: Radio,
          title: 'Tüm Büyük Liglerden Canlı Maçlar',
          desc: 'Türkiye, Avrupa, Amerika, Asya ve Afrika’dan o an oynanan karşılaşmalar tek bir Canlı sekmesinde kırmızı maç sayısı rozetleriyle toplanır.',
        },
        {
          Icon: Clock,
          title: 'Kesintisiz Sayaç ve Sessiz Güncelleme',
          desc: 'Maç süreleri geri atlamadan saniyesi saniyesine akar; skorlar ve istatistikler ekranınızı rahatsız etmeden arka planda sessizce güncellenir.',
        },
        {
          Icon: Flag,
          title: 'Simgeli Korner, Kart, Şut ve Kırmızı Kart Sayacı',
          desc: 'Her maç kartında korner, kart, isabetli şut ve toplam şut sayıları simgeleriyle öne çıkar; kırmızı kart gören takımın yanında toplam kart sayısı kırmızı kart içinde gösterilir.',
        },
        {
          Icon: TrendingUp,
          title: 'Oranlar, Tüyolar, xG ve 2D Saha Simülasyonu',
          desc: 'Temel bahis tercihleri (MS 1/X/2, Alt/Üst, KG Var/Yok), kazanma yüzdeleri, bahis tüyoları, xG gol beklentisi, canlı anlatım ve topun sahadaki yerini gösteren simülasyon bir aradadır.',
        },
        {
          Icon: Ticket,
          title: 'Benim İçin İddia Oyna (İstatistiksel Kupon)',
          desc: 'Günün istatistik ve oran verilerine göre gerçekleşme ihtimali yüksek tahmini maçlarından tek dokunuşla örnek kupon oluşturun. Yatırım tavsiyesi değildir.',
        },
        {
          Icon: Users,
          title: 'Kadrolar, Puan Durumu ve Oyuncu Arama',
          desc: 'İlk 11 ve yedek oyuncu adlarını, takımların lig puanlarını ve önceki 5 maç formunu görüntüleyin; Oyuncular sekmesinden dünya genelinde arama yapın.',
        },
        {
          Icon: Star,
          title: 'Tek Merkezde Favoriler',
          desc: 'Yıldızladığınız tüm maçlar, ligler ve kupalar dağınıklık olmadan yalnızca tek bir Favoriler sekmesinde listelenir.',
        },
        {
          Icon: ShieldCheck,
          title: 'Telifsiz Takım Renk Amblemleri',
          desc: 'Telif riski oluşturabilecek kulüp logoları yerine her takımın kendi birincil ve ikincil renklerinden üretilen özgün geometrik amblemler kullanılır.',
        },
        {
          Icon: Smartphone,
          title: 'Telefon ve Masaüstü Tam Uyum',
          desc: 'Telefonda alt gezinme çubuğu, açılır lig çekmecesi ve tam ekran maç detay görünümüyle uygulama hissinde hızlı kullanım sunar.',
        },
        {
          Icon: Palette,
          title: '4 Ekran Teması ve TR / EN Desteği',
          desc: 'Aydınlık, Koyu, OLED Siyah ve Gece Mavisi temaları ile Türkçe / İngilizce dil seçenekleri arasında tek dokunuşla geçiş yapabilirsiniz.',
        },
      ];

  const stats = isEn
    ? [
        { value: '2026', label: 'Founded' },
        { value: '125+', label: 'Leagues & Cups' },
        { value: '5', label: 'Sports' },
        { value: '24/7', label: 'Fast Live Tracking' },
      ]
    : [
        { value: '2026', label: 'Kuruluş Yılı' },
        { value: '125+', label: 'Lig ve Kupa' },
        { value: '5', label: 'Spor Branşı' },
        { value: '7/24', label: 'Hızlı Canlı Takip' },
      ];

  return (
    <section className="max-w-5xl mx-auto space-y-5">
      <div
        className="rounded-2xl border p-5 sm:p-8 space-y-6"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        {/* Brand story */}
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--accent-brand)' }}>
            <Globe className="w-4 h-4" aria-hidden="true" />
            <span>{isEn ? 'Founded in 2026' : '2026 Yılında Kuruldu'}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h1
              className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              {isEn ? 'About SkorTürk' : 'SkorTürk Hakkında'}
            </h1>
            <SkorTurkEmblem className="w-14 h-8 shrink-0" />
          </div>
          <p
            className="text-sm sm:text-base leading-relaxed max-w-3xl"
            style={{ color: 'var(--text-secondary)' }}
          >
            {isEn
              ? 'Founded in 2026, SkorTürk is a fast, clean, and reliable live score platform built for sports fans who want accurate match scores, key statistics, lineups, odds, and live match simulation in one effortless experience on both phone and desktop.'
              : '2026 yılında kurulan SkorTürk, sporseverlerin dünya genelindeki lig ve kupaları en hızlı, sade ve güvenilir şekilde takip edebilmesi için geliştirilen yeni nesil bir canlı skor platformudur. Hem telefonda hem bilgisayarda gereksiz karmaşadan uzak, anlık istatistiklere ve temiz tasarıma odaklanır.'}
          </p>
        </div>

        {/* Highlight numbers */}
        <div
          className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-y"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <div
                className="font-display text-2xl sm:text-3xl font-extrabold tabular-nums"
                style={{ color: 'var(--accent-brand)' }}
              >
                {s.value}
              </div>
              <div className="text-xs font-semibold mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>

        {/* Feature grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {features.map(({ Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-xl border p-4 space-y-2"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-brand)' }} aria-hidden="true" />
                <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  {title}
                </h2>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {desc}
              </p>
            </div>
          ))}
        </div>

        {/* App Store Privacy Policy & Terms of Use */}
        <div
          className="rounded-xl border p-4 sm:p-5 space-y-3"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-brand)' }} aria-hidden="true" />
            <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              {isEn ? 'Privacy Policy & Terms of Use' : 'Gizlilik Politikası ve Kullanım Koşulları'}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            <div className="space-y-1">
              <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
                {isEn ? 'Local Data Storage' : 'Cihaz İçi Veri Güvenliği'}
              </div>
              <p>
                {isEn
                  ? 'Your favorites, theme preferences, saved coupons, and local account profile are stored strictly on your device. No personal tracking or data selling is performed.'
                  : 'Favorileriniz, tema ve dil tercihleriniz, kayıtlı kuponlarınız ile yerel profil bilgileriniz yalnızca cihazınızda saklanır. Kişisel verileriniz üçüncü taraflarla paylaşılmaz veya satılmaz.'}
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
                {isEn ? 'Informational Only (18+)' : 'Bilgilendirme Amaçlı (18+)'}
              </div>
              <p>
                {isEn
                  ? 'SkorTürk does not offer real-money betting or financial services. Odds, tips, and sample coupons are strictly statistical estimates and not investment advice.'
                  : 'SkorTürk gerçek parayla bahis oynatan bir uygulama değildir. Sunulan oranlar, tüyolar ve örnek kuponlar tamamen istatistiksel tahminlere dayalı bilgilendirme amaçlıdır; yatırım tavsiyesi değildir.'}
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
                {isEn ? 'Responsible Use & Support' : 'Sorumlu Kullanım ve İletişim'}
              </div>
              <p>
                {isEn
                  ? 'For support, feedback, or advertising inquiries, use the Contact Us button below. SkorTürk is committed to fast, reliable, and safe sports tracking.'
                  : 'Destek, geri bildirim, veri kaldırma talepleri veya reklam iş birlikleri için aşağıdaki Bizimle İletişime Geçin düğmesini kullanabilirsiniz.'}
              </p>
            </div>
          </div>
        </div>

        {/* Mission & Advertising Callout */}
        <div
          className="rounded-xl border border-dashed p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
          style={{
            backgroundColor: 'var(--accent-brand-soft)',
            borderColor: 'var(--accent-brand)',
          }}
        >
          <div className="flex items-start gap-3 min-w-0">
            <Megaphone className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--accent-brand)' }} aria-hidden="true" />
            <div>
              <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                {isEn ? 'Advertising & Partnerships' : 'Reklam ve İş Birliği'}
              </div>
              <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {isEn
                  ? 'Want to showcase your brand on SkorTürk? Reach out to our team for available banner and sidebar spaces.'
                  : 'Markanızı SkorTürk üzerinde öne çıkarmak ister misiniz? Boş reklam alanlarımız için bizimle iletişime geçebilirsiniz.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            {onOpenAdContact && (
              <button
                type="button"
                onClick={() => onOpenAdContact(isEn ? 'About Page' : 'Hakkında Sayfası')}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-lg text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--accent-brand)' }}
              >
                {isEn ? 'Contact Us' : 'Bizimle İletişime Geçin'}
              </button>
            )}
            <button
              type="button"
              onClick={onBack}
              className="flex-1 sm:flex-initial px-4 py-2.5 rounded-lg text-xs font-bold border cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              {isEn ? 'Back to Scores' : 'Skorlara Dön'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
