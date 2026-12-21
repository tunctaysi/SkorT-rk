import express from 'express';
import type { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type SportKey = 'soccer' | 'basketball' | 'football' | 'hockey' | 'baseball';
type DangerLevel = 'none' | 'pressure' | 'goal_position' | 'goal';

interface LeagueConfig {
  sport: SportKey;
  slug: string;
  name: string;
  country: string;
  countryCode: string;
  region: string;
  isCup?: boolean;
  priority: number;
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

interface BettingOdds {
  ms1: number | null;
  msX: number | null;
  ms2: number | null;
  totalLine: number | null;
  over: number | null;
  under: number | null;
  bttsYes: number | null;
  bttsNo: number | null;
  hasLiveMarket: boolean;
}

interface WinProbabilities {
  homePct: number;
  drawPct: number;
  awayPct: number;
}

interface QuickStats {
  homeCorners: number;
  awayCorners: number;
  homeYellow: number;
  awayYellow: number;
  homeRed: number;
  awayRed: number;
  homeShotsOnTarget: number;
  awayShotsOnTarget: number;
  homeTotalShots: number;
  awayTotalShots: number;
  homePossession: number;
  awayPossession: number;
}

interface BettingTip {
  id: string;
  market: string;
  pick: string;
  confidence: number;
  reasonTr: string;
  reasonEn: string;
}

interface CommentaryItem {
  id: string;
  minute: string;
  text: string;
  type: 'goal' | 'card' | 'shot' | 'corner' | 'sub' | 'info' | 'danger';
  teamSide: 'home' | 'away' | 'neutral';
}

interface BallSimulationState {
  zone: 'safe' | 'midfield' | 'attack' | 'dangerous' | 'goal_position' | 'goal';
  attackingSide: 'home' | 'away' | 'neutral';
  ballX: number;
  ballY: number;
  labelTr: string;
  labelEn: string;
  detailTr: string;
  detailEn: string;
  possessionHome: number;
}

const LEAGUES: Record<SportKey, LeagueConfig[]> = {
  soccer: [
    // Türkiye
    { sport: 'soccer', slug: 'tur.1', name: 'Süper Lig', country: 'Türkiye', countryCode: 'TR', region: 'Türkiye', priority: 1 },
    { sport: 'soccer', slug: 'tur.2', name: 'TFF 1. Lig', country: 'Türkiye', countryCode: 'TR', region: 'Türkiye', priority: 2 },

    // Avrupa & Uluslararası Kupalar
    { sport: 'soccer', slug: 'uefa.champions', name: 'Şampiyonlar Ligi', country: 'Avrupa', countryCode: 'EU', region: 'Kupalar', isCup: true, priority: 3 },
    { sport: 'soccer', slug: 'uefa.europa', name: 'Avrupa Ligi', country: 'Avrupa', countryCode: 'EU', region: 'Kupalar', isCup: true, priority: 4 },
    { sport: 'soccer', slug: 'uefa.europa.conf', name: 'Konferans Ligi', country: 'Avrupa', countryCode: 'EU', region: 'Kupalar', isCup: true, priority: 5 },
    { sport: 'soccer', slug: 'uefa.super_cup', name: 'UEFA Süper Kupa', country: 'Avrupa', countryCode: 'EU', region: 'Kupalar', isCup: true, priority: 6 },
    { sport: 'soccer', slug: 'uefa.nations', name: 'Uluslar Ligi', country: 'Avrupa', countryCode: 'EU', region: 'Kupalar', isCup: true, priority: 7 },
    { sport: 'soccer', slug: 'uefa.euro', name: 'Avrupa Şampiyonası', country: 'Avrupa', countryCode: 'EU', region: 'Kupalar', isCup: true, priority: 8 },
    { sport: 'soccer', slug: 'uefa.wchampions', name: 'Kadınlar Şampiyonlar Ligi', country: 'Avrupa', countryCode: 'EU', region: 'Kupalar', isCup: true, priority: 9 },
    { sport: 'soccer', slug: 'uefa.weuro', name: 'Kadınlar Avrupa Şamp.', country: 'Avrupa', countryCode: 'EU', region: 'Kupalar', isCup: true, priority: 10 },
    { sport: 'soccer', slug: 'fifa.world', name: 'Dünya Kupası', country: 'Dünya', countryCode: 'WW', region: 'Kupalar', isCup: true, priority: 11 },
    { sport: 'soccer', slug: 'fifa.wwc', name: 'Kadınlar Dünya Kupası', country: 'Dünya', countryCode: 'WW', region: 'Kupalar', isCup: true, priority: 12 },
    { sport: 'soccer', slug: 'fifa.cwc', name: 'Kulüpler Dünya Kupası', country: 'Dünya', countryCode: 'WW', region: 'Kupalar', isCup: true, priority: 13 },
    { sport: 'soccer', slug: 'fifa.friendly', name: 'Milli Hazırlık', country: 'Dünya', countryCode: 'WW', region: 'Kupalar', isCup: true, priority: 14 },
    { sport: 'soccer', slug: 'club.friendly', name: 'Kulüp Hazırlık', country: 'Dünya', countryCode: 'WW', region: 'Kupalar', isCup: true, priority: 15 },
    { sport: 'soccer', slug: 'fifa.worldq.uefa', name: 'DK Elemeleri (Avrupa)', country: 'Dünya', countryCode: 'WW', region: 'Kupalar', isCup: true, priority: 16 },
    { sport: 'soccer', slug: 'fifa.worldq.conmebol', name: 'DK Elemeleri (G. Amerika)', country: 'Dünya', countryCode: 'WW', region: 'Kupalar', isCup: true, priority: 17 },
    { sport: 'soccer', slug: 'fifa.worldq.concacaf', name: 'DK Elemeleri (K. Amerika)', country: 'Dünya', countryCode: 'WW', region: 'Kupalar', isCup: true, priority: 18 },
    { sport: 'soccer', slug: 'fifa.worldq.caf', name: 'DK Elemeleri (Afrika)', country: 'Dünya', countryCode: 'WW', region: 'Kupalar', isCup: true, priority: 19 },
    { sport: 'soccer', slug: 'fifa.worldq.afc', name: 'DK Elemeleri (Asya)', country: 'Dünya', countryCode: 'WW', region: 'Kupalar', isCup: true, priority: 20 },

    // Almanya
    { sport: 'soccer', slug: 'ger.1', name: 'Bundesliga', country: 'Almanya', countryCode: 'DE', region: 'Avrupa', priority: 21 },
    { sport: 'soccer', slug: 'ger.2', name: '2. Bundesliga', country: 'Almanya', countryCode: 'DE', region: 'Avrupa', priority: 22 },
    { sport: 'soccer', slug: 'ger.dfb_pokal', name: 'DFB-Pokal', country: 'Almanya', countryCode: 'DE', region: 'Kupalar', isCup: true, priority: 23 },
    { sport: 'soccer', slug: 'ger.super_cup', name: 'Almanya Süper Kupa', country: 'Almanya', countryCode: 'DE', region: 'Kupalar', isCup: true, priority: 24 },

    // ABD
    { sport: 'soccer', slug: 'usa.1', name: 'MLS', country: 'ABD', countryCode: 'US', region: 'Amerika', priority: 25 },
    { sport: 'soccer', slug: 'usa.usl.1', name: 'USL Şampiyonası', country: 'ABD', countryCode: 'US', region: 'Amerika', priority: 26 },
    { sport: 'soccer', slug: 'usa.nwsl', name: 'NWSL (Kadınlar)', country: 'ABD', countryCode: 'US', region: 'Amerika', priority: 27 },
    { sport: 'soccer', slug: 'usa.open', name: 'ABD Açık Kupası', country: 'ABD', countryCode: 'US', region: 'Kupalar', isCup: true, priority: 28 },

    // Afrika (CAF)
    { sport: 'soccer', slug: 'caf.champions', name: 'CAF Şampiyonlar Ligi', country: 'Afrika', countryCode: 'AF', region: 'Kupalar', isCup: true, priority: 29 },
    { sport: 'soccer', slug: 'caf.nations', name: 'Afrika Uluslar Kupası', country: 'Afrika', countryCode: 'AF', region: 'Kupalar', isCup: true, priority: 30 },

    // Arjantin
    { sport: 'soccer', slug: 'arg.1', name: 'Liga Profesional', country: 'Arjantin', countryCode: 'AR', region: 'Amerika', priority: 31 },
    { sport: 'soccer', slug: 'arg.2', name: 'Primera Nacional', country: 'Arjantin', countryCode: 'AR', region: 'Amerika', priority: 32 },
    { sport: 'soccer', slug: 'arg.copa', name: 'Arjantin Kupası', country: 'Arjantin', countryCode: 'AR', region: 'Kupalar', isCup: true, priority: 33 },
    { sport: 'soccer', slug: 'arg.supercopa', name: 'Arjantin Süper Kupası', country: 'Arjantin', countryCode: 'AR', region: 'Kupalar', isCup: true, priority: 34 },

    // Asya (AFC)
    { sport: 'soccer', slug: 'afc.champions', name: 'AFC Şampiyonlar Ligi Elit', country: 'Asya', countryCode: 'AS', region: 'Kupalar', isCup: true, priority: 35 },
    { sport: 'soccer', slug: 'afc.cup', name: 'AFC Şampiyonlar Ligi 2', country: 'Asya', countryCode: 'AS', region: 'Kupalar', isCup: true, priority: 36 },

    // Avustralya
    { sport: 'soccer', slug: 'aus.1', name: 'A-League', country: 'Avustralya', countryCode: 'AU', region: 'Dünya', priority: 37 },

    // Avusturya
    { sport: 'soccer', slug: 'aut.1', name: 'Bundesliga', country: 'Avusturya', countryCode: 'AT', region: 'Avrupa', priority: 38 },
    { sport: 'soccer', slug: 'aut.2', name: '2. Liga', country: 'Avusturya', countryCode: 'AT', region: 'Avrupa', priority: 39 },

    // Belçika
    { sport: 'soccer', slug: 'bel.1', name: 'Pro League', country: 'Belçika', countryCode: 'BE', region: 'Avrupa', priority: 40 },

    // Bolivya
    { sport: 'soccer', slug: 'bol.1', name: 'Liga Profesional', country: 'Bolivya', countryCode: 'BO', region: 'Amerika', priority: 41 },

    // Brezilya
    { sport: 'soccer', slug: 'bra.1', name: 'Serie A', country: 'Brezilya', countryCode: 'BR', region: 'Amerika', priority: 42 },
    { sport: 'soccer', slug: 'bra.2', name: 'Serie B', country: 'Brezilya', countryCode: 'BR', region: 'Amerika', priority: 43 },

    // Çekya
    { sport: 'soccer', slug: 'cze.1', name: '1. Liga', country: 'Çekya', countryCode: 'CZ', region: 'Avrupa', priority: 44 },

    // Çin
    { sport: 'soccer', slug: 'chn.1', name: 'Süper Lig', country: 'Çin', countryCode: 'CN', region: 'Dünya', priority: 45 },

    // Danimarka
    { sport: 'soccer', slug: 'den.1', name: 'Superliga', country: 'Danimarka', countryCode: 'DK', region: 'Avrupa', priority: 46 },
    { sport: 'soccer', slug: 'den.2', name: '1. Division', country: 'Danimarka', countryCode: 'DK', region: 'Avrupa', priority: 47 },

    // Ekvador
    { sport: 'soccer', slug: 'ecu.1', name: 'LigaPro', country: 'Ekvador', countryCode: 'EC', region: 'Amerika', priority: 48 },

    // El Salvador
    { sport: 'soccer', slug: 'slv.1', name: 'Primera División', country: 'El Salvador', countryCode: 'SV', region: 'Amerika', priority: 49 },

    // Endonezya
    { sport: 'soccer', slug: 'idn.1', name: 'Liga 1', country: 'Endonezya', countryCode: 'ID', region: 'Dünya', priority: 50 },

    // Finlandiya
    { sport: 'soccer', slug: 'fin.1', name: 'Veikkausliiga', country: 'Finlandiya', countryCode: 'FI', region: 'Avrupa', priority: 51 },

    // Fransa
    { sport: 'soccer', slug: 'fra.1', name: 'Ligue 1', country: 'Fransa', countryCode: 'FR', region: 'Avrupa', priority: 52 },
    { sport: 'soccer', slug: 'fra.2', name: 'Ligue 2', country: 'Fransa', countryCode: 'FR', region: 'Avrupa', priority: 53 },
    { sport: 'soccer', slug: 'fra.w.1', name: 'Première Ligue (Kadınlar)', country: 'Fransa', countryCode: 'FR', region: 'Avrupa', priority: 54 },
    { sport: 'soccer', slug: 'fra.coupe_de_france', name: 'Fransa Kupası', country: 'Fransa', countryCode: 'FR', region: 'Kupalar', isCup: true, priority: 55 },
    { sport: 'soccer', slug: 'fra.super_cup', name: 'Fransa Süper Kupa', country: 'Fransa', countryCode: 'FR', region: 'Kupalar', isCup: true, priority: 56 },

    // Galler
    { sport: 'soccer', slug: 'wal.1', name: 'Cymru Premier', country: 'Galler', countryCode: 'WL', region: 'Avrupa', priority: 57 },

    // Gana
    { sport: 'soccer', slug: 'gha.1', name: 'Premier League', country: 'Gana', countryCode: 'GH', region: 'Dünya', priority: 58 },

    // Guatemala
    { sport: 'soccer', slug: 'gua.1', name: 'Liga Nacional', country: 'Guatemala', countryCode: 'GT', region: 'Amerika', priority: 59 },

    // Güney Afrika
    { sport: 'soccer', slug: 'rsa.1', name: 'Premiership', country: 'Güney Afrika', countryCode: 'ZA', region: 'Dünya', priority: 60 },

    // Güney Amerika (CONMEBOL)
    { sport: 'soccer', slug: 'conmebol.libertadores', name: 'Copa Libertadores', country: 'Güney Amerika', countryCode: 'CONMEBOL', region: 'Kupalar', isCup: true, priority: 61 },
    { sport: 'soccer', slug: 'conmebol.sudamericana', name: 'Copa Sudamericana', country: 'Güney Amerika', countryCode: 'CONMEBOL', region: 'Kupalar', isCup: true, priority: 62 },
    { sport: 'soccer', slug: 'conmebol.america', name: 'Copa América', country: 'Güney Amerika', countryCode: 'CONMEBOL', region: 'Kupalar', isCup: true, priority: 63 },

    // Hindistan
    { sport: 'soccer', slug: 'ind.1', name: 'Hindistan Süper Ligi', country: 'Hindistan', countryCode: 'IN', region: 'Dünya', priority: 64 },

    // Hollanda
    { sport: 'soccer', slug: 'ned.1', name: 'Eredivisie', country: 'Hollanda', countryCode: 'NL', region: 'Avrupa', priority: 65 },
    { sport: 'soccer', slug: 'ned.2', name: 'Eerste Divisie', country: 'Hollanda', countryCode: 'NL', region: 'Avrupa', priority: 66 },
    { sport: 'soccer', slug: 'ned.cup', name: 'Hollanda Kupası', country: 'Hollanda', countryCode: 'NL', region: 'Kupalar', isCup: true, priority: 67 },

    // Honduras
    { sport: 'soccer', slug: 'hon.1', name: 'Liga Nacional', country: 'Honduras', countryCode: 'HN', region: 'Amerika', priority: 68 },

    // İngiltere
    { sport: 'soccer', slug: 'eng.1', name: 'Premier League', country: 'İngiltere', countryCode: 'EN', region: 'Avrupa', priority: 69 },
    { sport: 'soccer', slug: 'eng.2', name: 'Championship', country: 'İngiltere', countryCode: 'EN', region: 'Avrupa', priority: 70 },
    { sport: 'soccer', slug: 'eng.3', name: 'League One', country: 'İngiltere', countryCode: 'EN', region: 'Avrupa', priority: 71 },
    { sport: 'soccer', slug: 'eng.4', name: 'League Two', country: 'İngiltere', countryCode: 'EN', region: 'Avrupa', priority: 72 },
    { sport: 'soccer', slug: 'eng.5', name: 'Ulusal Lig', country: 'İngiltere', countryCode: 'EN', region: 'Avrupa', priority: 73 },
    { sport: 'soccer', slug: 'eng.w.1', name: 'Kadınlar Süper Ligi', country: 'İngiltere', countryCode: 'EN', region: 'Avrupa', priority: 74 },
    { sport: 'soccer', slug: 'eng.fa', name: 'FA Kupası', country: 'İngiltere', countryCode: 'EN', region: 'Kupalar', isCup: true, priority: 75 },
    { sport: 'soccer', slug: 'eng.league_cup', name: 'EFL Lig Kupası', country: 'İngiltere', countryCode: 'EN', region: 'Kupalar', isCup: true, priority: 76 },
    { sport: 'soccer', slug: 'eng.charity', name: 'İngiltere Süper Kupası', country: 'İngiltere', countryCode: 'EN', region: 'Kupalar', isCup: true, priority: 77 },

    // İrlanda
    { sport: 'soccer', slug: 'irl.1', name: 'Premier Division', country: 'İrlanda', countryCode: 'IE', region: 'Avrupa', priority: 78 },

    // İskoçya
    { sport: 'soccer', slug: 'sco.1', name: 'Premiership', country: 'İskoçya', countryCode: 'SC', region: 'Avrupa', priority: 79 },
    { sport: 'soccer', slug: 'sco.2', name: 'Championship', country: 'İskoçya', countryCode: 'SC', region: 'Avrupa', priority: 80 },
    { sport: 'soccer', slug: 'sco.3', name: 'League One', country: 'İskoçya', countryCode: 'SC', region: 'Avrupa', priority: 81 },
    { sport: 'soccer', slug: 'sco.4', name: 'League Two', country: 'İskoçya', countryCode: 'SC', region: 'Avrupa', priority: 82 },
    { sport: 'soccer', slug: 'sco.tennents', name: 'İskoçya Kupası', country: 'İskoçya', countryCode: 'SC', region: 'Kupalar', isCup: true, priority: 83 },
    { sport: 'soccer', slug: 'sco.cis', name: 'İskoçya Lig Kupası', country: 'İskoçya', countryCode: 'SC', region: 'Kupalar', isCup: true, priority: 84 },

    // İspanya
    { sport: 'soccer', slug: 'esp.1', name: 'LaLiga', country: 'İspanya', countryCode: 'ES', region: 'Avrupa', priority: 85 },
    { sport: 'soccer', slug: 'esp.2', name: 'LaLiga 2', country: 'İspanya', countryCode: 'ES', region: 'Avrupa', priority: 86 },
    { sport: 'soccer', slug: 'esp.w.1', name: 'Liga F (Kadınlar)', country: 'İspanya', countryCode: 'ES', region: 'Avrupa', priority: 87 },
    { sport: 'soccer', slug: 'esp.copa_del_rey', name: 'Copa del Rey', country: 'İspanya', countryCode: 'ES', region: 'Kupalar', isCup: true, priority: 88 },
    { sport: 'soccer', slug: 'esp.super_cup', name: 'İspanya Süper Kupa', country: 'İspanya', countryCode: 'ES', region: 'Kupalar', isCup: true, priority: 89 },

    // İsrail
    { sport: 'soccer', slug: 'isr.1', name: 'Premier Lig', country: 'İsrail', countryCode: 'IL', region: 'Avrupa', priority: 90 },

    // İsveç
    { sport: 'soccer', slug: 'swe.1', name: 'Allsvenskan', country: 'İsveç', countryCode: 'SE', region: 'Avrupa', priority: 91 },
    { sport: 'soccer', slug: 'swe.2', name: 'Superettan', country: 'İsveç', countryCode: 'SE', region: 'Avrupa', priority: 92 },

    // İsviçre
    { sport: 'soccer', slug: 'sui.1', name: 'Süper Lig', country: 'İsviçre', countryCode: 'CH', region: 'Avrupa', priority: 93 },
    { sport: 'soccer', slug: 'sui.2', name: 'Challenge League', country: 'İsviçre', countryCode: 'CH', region: 'Avrupa', priority: 94 },

    // İtalya
    { sport: 'soccer', slug: 'ita.1', name: 'Serie A', country: 'İtalya', countryCode: 'IT', region: 'Avrupa', priority: 95 },
    { sport: 'soccer', slug: 'ita.2', name: 'Serie B', country: 'İtalya', countryCode: 'IT', region: 'Avrupa', priority: 96 },
    { sport: 'soccer', slug: 'ita.coppa_italia', name: 'Coppa Italia', country: 'İtalya', countryCode: 'IT', region: 'Kupalar', isCup: true, priority: 97 },
    { sport: 'soccer', slug: 'ita.super_cup', name: 'İtalya Süper Kupası', country: 'İtalya', countryCode: 'IT', region: 'Kupalar', isCup: true, priority: 98 },

    // Japonya
    { sport: 'soccer', slug: 'jpn.1', name: 'J1 League', country: 'Japonya', countryCode: 'JP', region: 'Dünya', priority: 99 },

    // Kıbrıs
    { sport: 'soccer', slug: 'cyp.1', name: '1. Lig', country: 'Kıbrıs', countryCode: 'CY', region: 'Avrupa', priority: 100 },

    // Kolombiya
    { sport: 'soccer', slug: 'col.1', name: 'Primera A', country: 'Kolombiya', countryCode: 'CO', region: 'Amerika', priority: 101 },

    // Kosta Rika
    { sport: 'soccer', slug: 'crc.1', name: 'Primera División', country: 'Kosta Rika', countryCode: 'CR', region: 'Amerika', priority: 102 },

    // Kuzey Amerika (CONCACAF)
    { sport: 'soccer', slug: 'concacaf.champions', name: 'CONCACAF Şampiyonlar', country: 'Kuzey Amerika', countryCode: 'CONCACAF', region: 'Kupalar', isCup: true, priority: 103 },
    { sport: 'soccer', slug: 'concacaf.gold', name: 'Altın Kupa', country: 'Kuzey Amerika', countryCode: 'CONCACAF', region: 'Kupalar', isCup: true, priority: 104 },

    // Kuzey İrlanda
    { sport: 'soccer', slug: 'nir.1', name: 'Premiership', country: 'Kuzey İrlanda', countryCode: 'NI', region: 'Avrupa', priority: 105 },

    // Malezya
    { sport: 'soccer', slug: 'mys.1', name: 'Süper Lig', country: 'Malezya', countryCode: 'MY', region: 'Dünya', priority: 106 },

    // Meksika
    { sport: 'soccer', slug: 'mex.1', name: 'Liga MX', country: 'Meksika', countryCode: 'MX', region: 'Amerika', priority: 107 },
    { sport: 'soccer', slug: 'mex.2', name: 'Liga de Expansión', country: 'Meksika', countryCode: 'MX', region: 'Amerika', priority: 108 },
    { sport: 'soccer', slug: 'mex.w.1', name: 'Liga MX Femenil', country: 'Meksika', countryCode: 'MX', region: 'Amerika', priority: 109 },

    // Nijerya
    { sport: 'soccer', slug: 'nga.1', name: 'NPFL', country: 'Nijerya', countryCode: 'NG', region: 'Dünya', priority: 110 },

    // Norveç
    { sport: 'soccer', slug: 'nor.1', name: 'Eliteserien', country: 'Norveç', countryCode: 'NO', region: 'Avrupa', priority: 111 },
    { sport: 'soccer', slug: 'nor.2', name: '1. Division', country: 'Norveç', countryCode: 'NO', region: 'Avrupa', priority: 112 },

    // Paraguay
    { sport: 'soccer', slug: 'par.1', name: 'Primera División', country: 'Paraguay', countryCode: 'PY', region: 'Amerika', priority: 113 },

    // Peru
    { sport: 'soccer', slug: 'per.1', name: 'Liga 1', country: 'Peru', countryCode: 'PE', region: 'Amerika', priority: 114 },

    // Portekiz
    { sport: 'soccer', slug: 'por.1', name: 'Primeira Liga', country: 'Portekiz', countryCode: 'PT', region: 'Avrupa', priority: 115 },
    { sport: 'soccer', slug: 'por.taca.portugal', name: 'Portekiz Kupası', country: 'Portekiz', countryCode: 'PT', region: 'Kupalar', isCup: true, priority: 116 },

    // Romanya
    { sport: 'soccer', slug: 'rou.1', name: 'Liga I', country: 'Romanya', countryCode: 'RO', region: 'Avrupa', priority: 117 },

    // Rusya
    { sport: 'soccer', slug: 'rus.1', name: 'Premier Lig', country: 'Rusya', countryCode: 'RU', region: 'Avrupa', priority: 118 },

    // Singapur
    { sport: 'soccer', slug: 'sgp.1', name: 'Premier League', country: 'Singapur', countryCode: 'SG', region: 'Dünya', priority: 119 },

    // Suudi Arabistan
    { sport: 'soccer', slug: 'ksa.1', name: 'Pro Lig', country: 'Suudi Arabistan', countryCode: 'SA', region: 'Dünya', priority: 120 },

    // Şili
    { sport: 'soccer', slug: 'chi.1', name: 'Primera División', country: 'Şili', countryCode: 'CL', region: 'Amerika', priority: 121 },

    // Tayland
    { sport: 'soccer', slug: 'tha.1', name: 'Tayland 1. Ligi', country: 'Tayland', countryCode: 'TH', region: 'Dünya', priority: 122 },

    // Uruguay
    { sport: 'soccer', slug: 'uru.1', name: 'Primera División', country: 'Uruguay', countryCode: 'UY', region: 'Amerika', priority: 123 },

    // Venezuela
    { sport: 'soccer', slug: 'ven.1', name: 'Primera División', country: 'Venezuela', countryCode: 'VE', region: 'Amerika', priority: 124 },

    // Yunanistan
    { sport: 'soccer', slug: 'gre.1', name: 'Süper Lig', country: 'Yunanistan', countryCode: 'GR', region: 'Avrupa', priority: 125 },
  ],
  basketball: [
    { sport: 'basketball', slug: 'nba', name: 'NBA', country: 'ABD', countryCode: 'US', region: 'Amerika', priority: 1 },
    { sport: 'basketball', slug: 'wnba', name: 'WNBA', country: 'ABD', countryCode: 'US', region: 'Amerika', priority: 2 },
    { sport: 'basketball', slug: 'mens-college-basketball', name: 'NCAA Basketbol', country: 'ABD', countryCode: 'US', region: 'Amerika', priority: 3 },
  ],
  football: [
    { sport: 'football', slug: 'nfl', name: 'NFL', country: 'ABD', countryCode: 'US', region: 'Amerika', priority: 1 },
    { sport: 'football', slug: 'college-football', name: 'NCAA Futbol', country: 'ABD', countryCode: 'US', region: 'Amerika', priority: 2 },
  ],
  hockey: [
    { sport: 'hockey', slug: 'nhl', name: 'NHL', country: 'Kuzey Amerika', countryCode: 'CA', region: 'Amerika', priority: 1 },
  ],
  baseball: [
    { sport: 'baseball', slug: 'mlb', name: 'MLB', country: 'ABD', countryCode: 'US', region: 'Amerika', priority: 1 },
  ],
};

const VALID_SPORTS = new Set<string>(Object.keys(LEAGUES));
const LEAGUE_LOOKUP = new Map<string, LeagueConfig>();
for (const sport of Object.keys(LEAGUES) as SportKey[]) {
  for (const cfg of LEAGUES[sport]) {
    LEAGUE_LOOKUP.set(`${sport}:${cfg.slug}`, cfg);
  }
}

const scoreboardCache = new Map<string, CacheEntry<unknown>>();
const summaryCache = new Map<string, CacheEntry<unknown>>();
const playerCache = new Map<string, CacheEntry<unknown>>();
const SCOREBOARD_TTL_MS = 30_000;
const SUMMARY_TTL_MS = 18_000;
const PLAYER_TTL_MS = 60_000;

function sanitizeHex(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[^0-9a-fA-F]/g, '');
  if (cleaned.length === 6) return `#${cleaned.toUpperCase()}`;
  if (cleaned.length === 3) {
    return `#${cleaned[0]}${cleaned[0]}${cleaned[1]}${cleaned[1]}${cleaned[2]}${cleaned[2]}`.toUpperCase();
  }
  return fallback;
}

function hashColorsFromName(name: string): { primary: string; secondary: string } {
  const palettes: Array<[string, string]> = [
    ['#C8102E', '#F5F5F5'],
    ['#004D98', '#A50044'],
    ['#1D4ED8', '#FACC15'],
    ['#0F766E', '#E2E8F0'],
    ['#7C2D12', '#FDE68A'],
    ['#312E81', '#93C5FD'],
    ['#111827', '#F9FAFB'],
    ['#991B1B', '#FCD34D'],
    ['#14532D', '#FFFFFF'],
    ['#581C87', '#F3E8FF'],
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  const pair = palettes[hash % palettes.length];
  return { primary: pair[0], secondary: pair[1] };
}

function buildAbbreviation(name: string, rawAbbr: unknown): string {
  if (typeof rawAbbr === 'string' && rawAbbr.trim().length >= 2 && rawAbbr.trim().length <= 4) {
    return rawAbbr.trim().toUpperCase();
  }
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}${words[2]?.[0] ?? ''}`.toUpperCase();
  }
  return name.slice(0, 3).toUpperCase();
}

function americanToDecimal(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const num = typeof raw === 'number' ? raw : parseFloat(String(raw).replace(/[^0-9.\-+]/g, ''));
  if (!Number.isFinite(num) || num === 0) return null;
  if (Math.abs(num) < 100) {
    // Already decimal or invalid
    return num > 1.01 && num < 100 ? Math.round(num * 100) / 100 : null;
  }
  const dec = num > 0 ? 1 + num / 100 : 1 + 100 / Math.abs(num);
  return Math.round(dec * 100) / 100;
}

function extractBettingOdds(compOddsArr: unknown, sport: SportKey): BettingOdds | null {
  if (!Array.isArray(compOddsArr) || compOddsArr.length === 0) return null;
  const firstValid = compOddsArr.find((item) => item !== null && typeof item === 'object');
  if (!firstValid) return null;
  const o = firstValid as Record<string, unknown>;
  const ml = (o.moneyline && typeof o.moneyline === 'object' ? o.moneyline : {}) as Record<string, Record<string, Record<string, unknown>>>;
  const homeTeamOdds = (o.homeTeamOdds && typeof o.homeTeamOdds === 'object' ? o.homeTeamOdds : {}) as Record<string, unknown>;
  const awayTeamOdds = (o.awayTeamOdds && typeof o.awayTeamOdds === 'object' ? o.awayTeamOdds : {}) as Record<string, unknown>;
  const drawOddsObj = (o.drawOdds && typeof o.drawOdds === 'object' ? o.drawOdds : {}) as Record<string, unknown>;

  const ms1 =
    americanToDecimal(ml.home?.current?.odds) ??
    americanToDecimal(ml.home?.close?.odds) ??
    americanToDecimal(homeTeamOdds.moneyLine);
  const ms2 =
    americanToDecimal(ml.away?.current?.odds) ??
    americanToDecimal(ml.away?.close?.odds) ??
    americanToDecimal(awayTeamOdds.moneyLine);
  const msX =
    sport === 'soccer'
      ? americanToDecimal(ml.draw?.current?.odds) ??
        americanToDecimal(ml.draw?.close?.odds) ??
        americanToDecimal(drawOddsObj.moneyLine)
      : null;

  const totalObj = (o.total && typeof o.total === 'object' ? o.total : {}) as Record<string, Record<string, Record<string, unknown>>>;
  const overLineRaw = totalObj.over?.current?.line ?? totalObj.over?.close?.line ?? o.overUnder;
  const parsedLine =
    typeof overLineRaw === 'number'
      ? overLineRaw
      : typeof overLineRaw === 'string'
        ? parseFloat(overLineRaw.replace(/[^0-9.]/g, ''))
        : null;
  const totalLine = parsedLine && Number.isFinite(parsedLine) ? parsedLine : null;

  const over =
    americanToDecimal(totalObj.over?.current?.odds) ??
    americanToDecimal(totalObj.over?.close?.odds) ??
    americanToDecimal(o.overOdds);
  const under =
    americanToDecimal(totalObj.under?.current?.odds) ??
    americanToDecimal(totalObj.under?.close?.odds) ??
    americanToDecimal(o.underOdds);

  // Derive realistic BTTS (KG Var / Yok) odds from total line & odds when soccer
  let bttsYes: number | null = null;
  let bttsNo: number | null = null;
  if (sport === 'soccer' && over !== null && under !== null && totalLine !== null) {
    const overImp = 1 / over / (1 / over + 1 / under);
    const lineShift = totalLine <= 1.5 ? -0.18 : totalLine >= 3.5 ? 0.12 : 0;
    const yesProb = Math.min(0.76, Math.max(0.28, overImp * 0.92 + lineShift));
    const margin = 1.07;
    bttsYes = Math.round((margin / yesProb) * 100) / 100;
    bttsNo = Math.round((margin / (1 - yesProb)) * 100) / 100;
  }

  if (ms1 === null && ms2 === null && over === null) return null;

  return {
    ms1,
    msX,
    ms2,
    totalLine,
    over,
    under,
    bttsYes,
    bttsNo,
    hasLiveMarket: true,
  };
}

function parseRecordWinRate(recordStr: string | undefined): number {
  if (!recordStr) return 0.5;
  const parts = recordStr.split('-').map((p) => parseInt(p, 10));
  if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) return 0.5;
  const wins = parts[0];
  const draws = parts.length === 3 ? parts[1] : 0;
  const losses = parts.length === 3 ? parts[2] : parts[1];
  const total = wins + draws + losses;
  if (total === 0) return 0.5;
  return (wins + draws * 0.45) / total;
}

function computeWinProbabilities(params: {
  sport: SportKey;
  state: 'pre' | 'in' | 'post';
  homeScore: number | null;
  awayScore: number | null;
  rawClockSeconds: number;
  odds: BettingOdds | null;
  homeRecord?: string;
  awayRecord?: string;
}): WinProbabilities {
  const { sport, state, homeScore, awayScore, rawClockSeconds, odds, homeRecord, awayRecord } = params;

  if (state === 'post' && homeScore !== null && awayScore !== null) {
    if (homeScore > awayScore) return { homePct: 100, drawPct: 0, awayPct: 0 };
    if (awayScore > homeScore) return { homePct: 0, drawPct: 0, awayPct: 100 };
    return { homePct: 0, drawPct: 100, awayPct: 0 };
  }

  // Prefer real market implied probabilities when available
  if (odds && odds.ms1 && odds.ms2) {
    const i1 = 1 / odds.ms1;
    const iX = sport === 'soccer' && odds.msX ? 1 / odds.msX : 0;
    const i2 = 1 / odds.ms2;
    const sum = i1 + iX + i2;
    if (sum > 0) {
      const homePct = Math.round((i1 / sum) * 100);
      const drawPct = sport === 'soccer' && odds.msX ? Math.round((iX / sum) * 100) : 0;
      const awayPct = Math.max(0, 100 - homePct - drawPct);
      return { homePct, drawPct, awayPct };
    }
  }

  // Fallback derived from actual team records + live score + elapsed time
  const hr = parseRecordWinRate(homeRecord);
  const ar = parseRecordWinRate(awayRecord);
  let homeStrength = hr + 0.08; // mild home-field advantage
  let awayStrength = ar;

  if (state === 'in' && homeScore !== null && awayScore !== null) {
    const diff = homeScore - awayScore;
    const minElapsed = Math.min(90, rawClockSeconds / 60);
    const weight = sport === 'soccer' ? 0.25 + (minElapsed / 90) * 0.45 : 0.08;
    homeStrength += diff * weight;
    awayStrength -= diff * weight;
  }

  homeStrength = Math.max(0.1, homeStrength);
  awayStrength = Math.max(0.1, awayStrength);

  if (sport === 'soccer') {
    const totalS = homeStrength + awayStrength;
    const balance = 1 - Math.min(0.85, Math.abs(homeStrength - awayStrength) / totalS);
    const drawBase = state === 'in' && homeScore !== null && homeScore === awayScore ? 30 : 24;
    const drawPct = Math.round(drawBase * (0.65 + 0.35 * balance));
    const rem = 100 - drawPct;
    const homePct = Math.round((homeStrength / totalS) * rem);
    const awayPct = Math.max(0, 100 - drawPct - homePct);
    return { homePct, drawPct, awayPct };
  }

  const totalS = homeStrength + awayStrength;
  const homePct = Math.round((homeStrength / totalS) * 100);
  return { homePct, drawPct: 0, awayPct: 100 - homePct };
}

function estimateFallbackOdds(winProb: WinProbabilities, sport: SportKey): BettingOdds {
  const margin = 1.07;
  const toOdd = (pct: number) =>
    pct > 1 ? Math.round((margin / (pct / 100)) * 100) / 100 : null;
  if (sport === 'soccer') {
    return {
      ms1: toOdd(winProb.homePct),
      msX: toOdd(winProb.drawPct),
      ms2: toOdd(winProb.awayPct),
      totalLine: 2.5,
      over: 1.88,
      under: 1.92,
      bttsYes: 1.84,
      bttsNo: 1.96,
      hasLiveMarket: false,
    };
  }
  return {
    ms1: toOdd(winProb.homePct),
    msX: null,
    ms2: toOdd(winProb.awayPct),
    totalLine: null,
    over: null,
    under: null,
    bttsYes: null,
    bttsNo: null,
    hasLiveMarket: false,
  };
}

function translatePosition(raw: string): string {
  const low = raw.toLowerCase();
  if (low.includes('goalkeeper') || low.includes('goalie') || low === 'g' || low === 'gk') return 'KL';
  if (low.includes('defender') || low === 'd' || low.includes('back') || low.includes('cb') || low.includes('lb') || low.includes('rb')) return 'DF';
  if (low.includes('midfield') || low === 'm' || low.includes('cm') || low.includes('dm') || low.includes('am')) return 'OS';
  if (low.includes('forward') || low.includes('striker') || low.includes('winger') || low === 'f' || low === 'st' || low === 'lw' || low === 'rw') return 'FV';
  if (low.includes('point guard')) return 'OK';
  if (low.includes('shooting guard')) return 'ŞG';
  if (low.includes('small forward')) return 'KF';
  if (low.includes('power forward')) return 'UF';
  if (low.includes('guard')) return 'GRD';
  if (low.includes('center')) return 'PVT';
  if (low.includes('quarterback')) return 'OK';
  if (low.includes('wide receiver')) return 'YK';
  if (low.includes('running back')) return 'KŞ';
  if (low.includes('tight end')) return 'TE';
  if (low.includes('pitcher')) return 'ATC';
  if (low.includes('catcher')) return 'YTK';
  if (low.includes('infield')) return 'İÇ';
  if (low.includes('outfield')) return 'DIŞ';
  return '-';
}

const COUNTRY_TR_MAP: Record<string, string> = {
  turkey: 'Türkiye',
  türkiye: 'Türkiye',
  england: 'İngiltere',
  'united kingdom': 'Birleşik Krallık',
  scotland: 'İskoçya',
  wales: 'Galler',
  'northern ireland': 'Kuzey İrlanda',
  ireland: 'İrlanda',
  germany: 'Almanya',
  france: 'Fransa',
  spain: 'İspanya',
  italy: 'İtalya',
  portugal: 'Portekiz',
  netherlands: 'Hollanda',
  belgium: 'Belçika',
  brazil: 'Brezilya',
  argentina: 'Arjantin',
  uruguay: 'Uruguay',
  colombia: 'Kolombiya',
  chile: 'Şili',
  ecuador: 'Ekvador',
  peru: 'Peru',
  paraguay: 'Paraguay',
  venezuela: 'Venezuela',
  bolivia: 'Bolivya',
  mexico: 'Meksika',
  'united states': 'ABD',
  usa: 'ABD',
  canada: 'Kanada',
  'costa rica': 'Kosta Rika',
  honduras: 'Honduras',
  guatemala: 'Guatemala',
  'el salvador': 'El Salvador',
  panama: 'Panama',
  nigeria: 'Nijerya',
  ghana: 'Gana',
  senegal: 'Senegal',
  egypt: 'Mısır',
  morocco: 'Fas',
  algeria: 'Cezayir',
  tunisia: 'Tunus',
  cameroon: 'Kamerun',
  'ivory coast': 'Fildişi Sahili',
  "côte d'ivoire": 'Fildişi Sahili',
  'south africa': 'Güney Afrika',
  japan: 'Japonya',
  'south korea': 'Güney Kore',
  'korea republic': 'Güney Kore',
  china: 'Çin',
  australia: 'Avustralya',
  india: 'Hindistan',
  thailand: 'Tayland',
  indonesia: 'Endonezya',
  malaysia: 'Malezya',
  singapore: 'Singapur',
  'saudi arabia': 'Suudi Arabistan',
  qatar: 'Katar',
  'united arab emirates': 'BAE',
  iran: 'İran',
  iraq: 'Irak',
  israel: 'İsrail',
  russia: 'Rusya',
  ukraine: 'Ukrayna',
  poland: 'Polonya',
  'czech republic': 'Çekya',
  czechia: 'Çekya',
  croatia: 'Hırvatistan',
  serbia: 'Sırbistan',
  bosnia: 'Bosna-Hersek',
  'bosnia and herzegovina': 'Bosna-Hersek',
  slovenia: 'Slovenya',
  slovakia: 'Slovakya',
  hungary: 'Macaristan',
  romania: 'Romanya',
  bulgaria: 'Bulgaristan',
  greece: 'Yunanistan',
  cyprus: 'Kıbrıs',
  austria: 'Avusturya',
  switzerland: 'İsviçre',
  denmark: 'Danimarka',
  norway: 'Norveç',
  sweden: 'İsveç',
  finland: 'Finlandiya',
  iceland: 'İzlanda',
  georgia: 'Gürcistan',
  azerbaijan: 'Azerbaycan',
  kazakhstan: 'Kazakistan',
  uzbekistan: 'Özbekistan',
  albania: 'Arnavutluk',
  kosovo: 'Kosova',
  'north macedonia': 'Kuzey Makedonya',
  montenegro: 'Karadağ',
  gabon: 'Gabon',
  mali: 'Mali',
  guinea: 'Gine',
  angola: 'Angola',
  congo: 'Kongo',
  'dr congo': 'Kongo DC',
  jamaica: 'Jamaika',
  curacao: 'Curaçao',
  dominican: 'Dominik Cumh.',
  'dominican republic': 'Dominik Cumhuriyeti',
  'puerto rico': 'Porto Riko',
};

function translateCountryName(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return '';
  return COUNTRY_TR_MAP[cleaned.toLowerCase()] ?? cleaned;
}

function translateLeagueDisplayName(raw: string, slug: string): string {
  const s = slug.toLowerCase();
  for (const sp of ['soccer', 'basketball', 'football', 'hockey', 'baseball'] as SportKey[]) {
    const found = LEAGUE_LOOKUP.get(`${sp}:${s}`);
    if (found) return found.name;
  }
  const low = raw.toLowerCase();
  if (low.includes('english premier')) return 'İngiltere Premier Ligi';
  if (low.includes('turkish super')) return 'Süper Lig';
  if (low.includes('spanish laliga') || low.includes('la liga')) return 'LaLiga';
  if (low.includes('italian serie a')) return 'Serie A';
  if (low.includes('german bundesliga')) return 'Bundesliga';
  if (low.includes('french ligue 1')) return 'Ligue 1';
  if (low.includes('dutch eredivisie')) return 'Eredivisie';
  if (low.includes('portuguese')) return 'Primeira Liga';
  if (low.includes('saudi pro')) return 'Suudi Arabistan Pro Lig';
  if (low.includes('champions league')) return 'Şampiyonlar Ligi';
  if (low.includes('europa league')) return 'Avrupa Ligi';
  if (low.includes('conference league')) return 'Konferans Ligi';
  if (low.includes('world cup')) return 'Dünya Kupası';
  if (low.includes('mens college basketball')) return 'NCAA Basketbol';
  if (low.includes('college football')) return 'NCAA Amerikan Futbolu';
  return raw;
}

function extractEventClockSeconds(ev: Record<string, unknown>): number | null {
  const clockObj = (ev.clock ?? {}) as Record<string, unknown>;
  if (typeof clockObj.value === 'number' && Number.isFinite(clockObj.value) && clockObj.value >= 0) {
    return Math.floor(clockObj.value);
  }
  const display = String(clockObj.displayValue ?? '').trim();
  const match = display.match(/(\d+)(?::(\d+))?/);
  if (match) {
    const mins = parseInt(match[1], 10);
    const secs = match[2] ? parseInt(match[2], 10) : 0;
    return mins * 60 + secs;
  }
  return null;
}

function parseDangerFromEvent(
  sport: SportKey,
  state: string,
  details: Record<string, unknown>[],
  situation: Record<string, unknown> | undefined,
  opts?: { isHalftime?: boolean; rawClockSeconds?: number }
): { dangerLevel: DangerLevel; dangerReason?: string } {
  if (state !== 'in' || opts?.isHalftime === true) {
    return { dangerLevel: 'none' };
  }

  if (sport === 'football' && situation) {
    const isRedZone = situation.isRedZone === true;
    const yardLine = typeof situation.yardLine === 'number' ? situation.yardLine : null;
    if (isRedZone || (yardLine !== null && yardLine <= 20)) {
      return { dangerLevel: 'goal_position', dangerReason: 'Kırmızı Bölge (Sayı Pozisyonu)' };
    }
    const down = typeof situation.down === 'number' ? situation.down : null;
    if (down === 4) {
      return { dangerLevel: 'pressure', dangerReason: 'Kritik 4. Hak' };
    }
  }

  if (sport === 'baseball' && situation) {
    const onSecond = situation.onSecond === true;
    const onThird = situation.onThird === true;
    const onFirst = situation.onFirst === true;
    if (onFirst && onSecond && onThird) {
      return { dangerLevel: 'goal_position', dangerReason: 'Üsler Dolu!' };
    }
    if (onThird || onSecond) {
      return { dangerLevel: 'pressure', dangerReason: 'Skor Pozisyonu' };
    }
  }

  if (details.length > 0) {
    const latest = details[details.length - 1];
    const typeObj = (latest.type ?? {}) as Record<string, unknown>;
    const rawText = `${String(typeObj.text ?? '')} ${String(latest.shortText ?? '')} ${String(latest.text ?? '')}`.toLowerCase();

    // Ignore stale events older than ~2 minutes relative to live match clock
    const nowClock = opts?.rawClockSeconds ?? 0;
    const evClock = extractEventClockSeconds(latest);
    if (sport === 'soccer' && nowClock > 0 && evClock !== null) {
      const diff = nowClock - evClock;
      if (diff > 120 || diff < -180) {
        return { dangerLevel: 'none' };
      }
    }

    // Ignore finished, negated, routine or non-danger events so alerts never get stuck
    const isNegatedOrRoutine =
      rawText.includes('missed') ||
      rawText.includes('high and wide') ||
      rawText.includes('wide of') ||
      rawText.includes('over the bar') ||
      rawText.includes('attempt blocked') ||
      rawText.includes('shot blocked') ||
      rawText.includes('offside') ||
      rawText.includes('goal kick') ||
      rawText.includes('cleared') ||
      rawText.includes('substitution') ||
      rawText.includes('yellow card') ||
      rawText.includes('half time') ||
      rawText.includes('halftime') ||
      rawText.includes('first half ends') ||
      rawText.includes('second half ends') ||
      rawText.includes('full time') ||
      rawText.includes('match ends') ||
      rawText.includes('kick off') ||
      rawText.includes('kickoff') ||
      rawText.includes('injury') ||
      rawText.includes('delay') ||
      rawText.includes('throw-in') ||
      rawText.includes('foul') ||
      rawText.includes('handball');

    if (isNegatedOrRoutine) {
      return { dangerLevel: 'none' };
    }

    if (rawText.includes('penalty') && !rawText.includes('goal') && !rawText.includes('scored') && !rawText.includes('saved')) {
      return { dangerLevel: 'goal_position', dangerReason: 'Penaltı Pozisyonu!' };
    }
    if (rawText.includes('var') || rawText.includes('video assistant') || rawText.includes('goal review')) {
      return { dangerLevel: 'goal_position', dangerReason: 'VAR İncelemesi' };
    }
    if (rawText.includes('woodwork') || rawText.includes('hits the post') || rawText.includes('hits the bar') || rawText.includes('crossbar')) {
      return { dangerLevel: 'goal_position', dangerReason: 'Direkten Döndü!' };
    }
    if (rawText.includes('big chance') || rawText.includes('on target') || rawText.includes('attempt saved')) {
      return { dangerLevel: 'goal_position', dangerReason: 'Tehlikeli Şut!' };
    }
    if (rawText.includes('red card')) {
      return { dangerLevel: 'pressure', dangerReason: 'Kırmızı Kart' };
    }
    if (rawText.includes('corner')) {
      return { dangerLevel: 'pressure', dangerReason: 'Korner Baskısı' };
    }
  }

  if (sport === 'basketball' && situation) {
    const lastPlay = (situation.lastPlay ?? {}) as Record<string, unknown>;
    const playText = String(lastPlay.text ?? '').toLowerCase();
    if (playText.includes('free throw')) {
      return { dangerLevel: 'pressure', dangerReason: 'Serbest Atış' };
    }
  }

  return { dangerLevel: 'none' };
}

function translateCommentaryText(raw: string, fallbackLabel?: string): string {
  const text = raw.replace(/\s+/g, ' ').trim();
  if (!text) return fallbackLabel ?? 'Maçta oyun sürüyor.';
  const low = text.toLowerCase();

  // Extract trailing player name if pattern "Event by Player" or "Player (Team)" exists
  const byMatch = text.match(/\bby\s+([A-ZÇĞİÖŞÜ][^.,(]+)/i);
  const actor = byMatch ? byMatch[1].trim() : '';

  if (low.includes('own goal')) return actor ? `Kendi kalesine gol! (${actor})` : 'Kendi kalesine gol!';
  if (low.includes('penalty') && (low.includes('goal') || low.includes('converts') || low.includes('scored'))) {
    return actor ? `Penaltıdan gol! ${actor}` : 'Penaltıdan gol geldi!';
  }
  if (low.includes('penalty') && low.includes('saved')) {
    return actor ? `Penaltı kurtarıldı! (${actor})` : 'Kaleci penaltıyı kurtardı!';
  }
  if (low.includes('penalty') && (low.includes('missed') || low.includes('wide') || low.includes('over'))) {
    return actor ? `Penaltı kaçtı! (${actor})` : 'Penaltı vuruşu kaçtı!';
  }
  if (low.includes('penalty') && (low.includes('awarded') || low.includes('conceded') || low.includes('foul'))) {
    return 'Penaltı kararı verildi!';
  }
  if (low.startsWith('goal') || low.includes('goal!')) {
    return actor ? `GOL! ${actor}` : 'GOL! Top ağlarda!';
  }
  if (low.includes('second yellow') || low.includes('two yellow')) {
    return actor ? `İkinci sarı karttan kırmızı kart! ${actor}` : 'İkinci sarı karttan kırmızı kart!';
  }
  if (low.includes('red card') || low.includes('sent off')) {
    return actor ? `Kırmızı kart! ${actor} oyun dışında.` : 'Kırmızı kart gösterildi!';
  }
  if (low.includes('yellow card') || low.includes('shown the yellow')) {
    return actor ? `Sarı kart: ${actor}` : 'Hakem sarı kart gösterdi.';
  }
  if (low.includes('substitution')) {
    const subMatch = text.match(/substitution[^.]*\.\s*(.+?)\s+replaces\s+([^.,]+)/i);
    if (subMatch) {
      return `Oyuncu değişikliği: ${subMatch[1].trim()} oyuna girdi, ${subMatch[2].trim()} çıktı.`;
    }
    return 'Oyuncu değişikliği yapıldı.';
  }
  if (low.includes('var') || low.includes('video assistant') || low.includes('review')) {
    return 'Pozisyon VAR tarafından inceleniyor.';
  }
  if (low.includes('woodwork') || low.includes('hits the post') || low.includes('hits the bar') || low.includes('crossbar')) {
    return actor ? `Top direkten döndü! (${actor})` : 'Şut direkten geri döndü!';
  }
  if (low.includes('attempt saved') || (low.includes('shot') && low.includes('saved'))) {
    return actor ? `Tehlikeli şut kalecide kaldı (${actor}).` : 'Tehlikeli şutu kaleci kurtardı.';
  }
  if (low.includes('attempt blocked') || low.includes('shot blocked')) {
    return actor ? `Şut savunmadan döndü (${actor}).` : 'Şut savunma tarafından engellendi.';
  }
  if (low.includes('attempt missed') || low.includes('missed') || low.includes('high and wide') || low.includes('wide of')) {
    return actor ? `Şut auta çıktı (${actor}).` : 'Şut kale dışına gitti.';
  }
  if (low.includes('corner')) {
    return 'Köşe vuruşu kullanılacak.';
  }
  if (low.includes('offside')) {
    return actor ? `Ofsayt bayrağı kalktı (${actor}).` : 'Ofsayt kararı verildi.';
  }
  if (low.includes('handball') || low.includes('hand ball')) {
    return actor ? `Elle oynama kararı (${actor}).` : 'Hakem elle oynama tespit etti.';
  }
  if (low.includes('free kick')) {
    return 'Serbest vuruş kazanıldı.';
  }
  if (low.includes('foul')) {
    return actor ? `Faul yapıldı (${actor}).` : 'Hakem faul düdüğünü çaldı.';
  }
  if (low.includes('first half ends') || low.includes('halftime') || low.includes('half time')) {
    return 'İlk yarı sona erdi.';
  }
  if (low.includes('second half begins') || low.includes('second half starts')) {
    return 'İkinci yarı başladı.';
  }
  if (low.includes('first half begins') || low.includes('kick off') || low.includes('kickoff')) {
    return 'Karşılaşma başladı.';
  }
  if (low.includes('match ends') || low.includes('full time') || low.includes('second half ends')) {
    return 'Maç sona erdi.';
  }
  if (low.includes('injury') || low.includes('delay')) {
    return 'Sakatlık nedeniyle oyun kısa süreli durdu.';
  }
  if (low.includes('delay over') || low.includes('ready to continue')) {
    return 'Oyun yeniden başladı.';
  }
  if (low.includes('lineups are announced') || low.includes('lineup')) {
    return 'İlk 11 kadroları açıklandı.';
  }
  if (low.includes('goal kick')) return 'Kale vuruşu kullanılacak.';
  if (low.includes('throw-in') || low.includes('throw in')) return 'Taç atışı kullanılacak.';
  if (low.includes('attempt') || low.includes('shot')) return actor ? `Şut denemesi (${actor}).` : 'Kaleye şut denemesi.';

  // If the text already looks Turkish (contains Turkish chars or no common English verbs), keep it; else clean fallback
  const hasEnglishCue = /\b(the|with|from|into|area|box|left|right|foot|header|half|ends|begins|ball|passes|wins|concedes|scored|saves|block)\b/i.test(text);
  if (hasEnglishCue) {
    return fallbackLabel ?? 'Oyunda gelişme yaşandı.';
  }
  return text;
}

function translateEventType(rawType: string, rawText: string): {
  type:
    | 'goal'
    | 'penalty'
    | 'own_goal'
    | 'yellow_card'
    | 'red_card'
    | 'substitution'
    | 'shot'
    | 'var'
    | 'info';
  label: string;
} {
  const combined = `${rawType} ${rawText}`.toLowerCase();
  if (combined.includes('own goal')) return { type: 'own_goal', label: 'Kendi Kalesine Gol' };
  if (combined.includes('penalty') && (combined.includes('goal') || combined.includes('scored'))) {
    return { type: 'penalty', label: 'Penaltı Golü' };
  }
  if (combined.includes('penalty')) return { type: 'penalty', label: 'Penaltı' };
  if (combined.includes('goal') || combined.includes('touchdown') || combined.includes('home run')) {
    return { type: 'goal', label: 'Gol' };
  }
  if (combined.includes('red card')) return { type: 'red_card', label: 'Kırmızı Kart' };
  if (combined.includes('yellow card')) return { type: 'yellow_card', label: 'Sarı Kart' };
  if (combined.includes('substitution')) return { type: 'substitution', label: 'Oyuncu Değişikliği' };
  if (combined.includes('var')) return { type: 'var', label: 'VAR İncelemesi' };
  if (combined.includes('shot') || combined.includes('save') || combined.includes('post') || combined.includes('crossbar')) {
    return { type: 'shot', label: 'Tehlikeli Pozisyon' };
  }
  return { type: 'info', label: 'Maç Olayı' };
}

const STAT_LABELS_TR: Record<string, string> = {
  possessionPct: 'Topla Oynama (%)',
  totalShots: 'Toplam Şut',
  shotsOnTarget: 'İsabetli Şut',
  shotsOffTarget: 'İsabetsiz Şut',
  wonCorners: 'Korner',
  foulsCommitted: 'Faul',
  yellowCards: 'Sarı Kart',
  redCards: 'Kırmızı Kart',
  offsides: 'Ofsayt',
  saves: 'Kurtarış',
  totalPasses: 'Toplam Pas',
  accuratePasses: 'İsabetli Pas',
  passPct: 'Pas İsabeti (%)',
  crossPct: 'Orta İsabeti (%)',
  totalCrosses: 'Toplam Orta',
  accurateCrosses: 'İsabetli Orta',
  longballPct: 'Uzun Pas İsabeti (%)',
  totalLongBalls: 'Uzun Pas',
  accurateLongBalls: 'İsabetli Uzun Pas',
  blockedShots: 'Engellenen Şut',
  effectiveTackles: 'Başarılı Müdahale',
  totalTackles: 'Toplam Müdahale',
  tacklePct: 'Müdahale Başarısı (%)',
  effectiveClearance: 'Top Uzaklaştırma',
  totalClearance: 'Uzaklaştırma',
  interceptions: 'Top Kesme',
  goalKicks: 'Kale Vuruşu',
  throwIns: 'Taç Atışı',
  freeKicks: 'Serbest Vuruş',
  penaltyKickGoals: 'Penaltı Golü',
  penaltyKickShots: 'Penaltı Şutu',
  expectedGoals: 'Gol Beklentisi (xG)',
  bigChances: 'Net Gol Pozisyonu',
  bigChancesMissed: 'Kaçan Net Pozisyon',
  woodwork: 'Direkten Dönen',
  aerialsWon: 'Kazanılan Hava Topu',
  duelsWon: 'Kazanılan İkili Mücadele',
  fieldGoalsMade: 'Saha İçi İsabet',
  fieldGoalPct: 'Saha İçi İsabet (%)',
  threePointFieldGoalsMade: '3 Sayılık İsabet',
  threePointPct: '3 Sayı İsabeti (%)',
  freeThrowsMade: 'Serbest Atış İsabet',
  freeThrowPct: 'Serbest Atış (%)',
  totalRebounds: 'Toplam Ribaund',
  offensiveRebounds: 'Hücum Ribaundu',
  defensiveRebounds: 'Savunma Ribaundu',
  assists: 'Asist',
  turnovers: 'Top Kaybı',
  steals: 'Top Çalma',
  blocks: 'Blok',
  pointsInPaint: 'Boyalı Alan Sayısı',
  fastBreakPoints: 'Hızlı Hücum Sayısı',
  largestLead: 'En Büyük Fark',
  totalYards: 'Toplam Yard',
  passingYards: 'Pas Yardı',
  rushingYards: 'Koşu Yardı',
  firstDowns: 'İlk Hak',
  shots: 'Şut',
  hits: 'Vuruş',
  powerPlayGoals: 'Güç Oyunu Golü',
  faceoffPct: 'Yüzleşme (%)',
  penaltyMinutes: 'Ceza Dakikası',
  errors: 'Hata',
};

function computeXgFromStats(
  homeStatList: Record<string, unknown>[],
  awayStatList: Record<string, unknown>[]
): { homeXg: number; awayXg: number; homePercent: number; awayPercent: number; isEstimated: boolean } | null {
  const getVal = (list: Record<string, unknown>[], name: string): number => {
    const found = list.find((s) => String(s.name ?? '').toLowerCase() === name.toLowerCase());
    if (!found) return 0;
    const v = typeof found.value === 'number' ? found.value : parseFloat(String(found.displayValue ?? '0'));
    return Number.isFinite(v) ? v : 0;
  };

  // Use native expectedGoals if present
  const nativeHomeXg = getVal(homeStatList, 'expectedGoals');
  const nativeAwayXg = getVal(awayStatList, 'expectedGoals');
  if (nativeHomeXg > 0 || nativeAwayXg > 0) {
    const sum = nativeHomeXg + nativeAwayXg;
    return {
      homeXg: Math.round(nativeHomeXg * 100) / 100,
      awayXg: Math.round(nativeAwayXg * 100) / 100,
      homePercent: sum > 0 ? Math.round((nativeHomeXg / sum) * 100) : 50,
      awayPercent: sum > 0 ? Math.round((nativeAwayXg / sum) * 100) : 50,
      isEstimated: false,
    };
  }

  // Otherwise derive transparently from real match shot metrics
  const hShots = getVal(homeStatList, 'totalShots');
  const aShots = getVal(awayStatList, 'totalShots');
  const hOn = getVal(homeStatList, 'shotsOnTarget');
  const aOn = getVal(awayStatList, 'shotsOnTarget');
  const hPen = getVal(homeStatList, 'penaltyKickShots');
  const aPen = getVal(awayStatList, 'penaltyKickShots');
  const hCor = getVal(homeStatList, 'wonCorners');
  const aCor = getVal(awayStatList, 'wonCorners');
  const hBlk = getVal(homeStatList, 'blockedShots');
  const aBlk = getVal(awayStatList, 'blockedShots');

  if (hShots === 0 && aShots === 0 && hOn === 0 && aOn === 0) return null;

  const calc = (shots: number, onT: number, pen: number, cor: number, blk: number) => {
    const offTarget = Math.max(0, shots - onT - blk);
    const val = onT * 0.22 + offTarget * 0.045 + blk * 0.03 + pen * 0.56 + cor * 0.025;
    return Math.round(val * 100) / 100;
  };

  const homeXg = calc(hShots, hOn, hPen, hCor, hBlk);
  const awayXg = calc(aShots, aOn, aPen, aCor, aBlk);
  const sum = homeXg + awayXg;
  return {
    homeXg,
    awayXg,
    homePercent: sum > 0 ? Math.round((homeXg / sum) * 100) : 50,
    awayPercent: sum > 0 ? Math.round((awayXg / sum) * 100) : 50,
    isEstimated: true,
  };
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 6000): Promise<Record<string, unknown>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Skorturk/2.0 (+live-sports-scoreboard)',
        Accept: 'application/json',
      },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return (await response.json()) as Record<string, unknown>;
  } finally {
    clearTimeout(timer);
  }
}

async function runWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>
): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = new Array(items.length);
  let cursor = 0;

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      try {
        const value = await fn(items[idx]);
        results[idx] = { status: 'fulfilled', value };
      } catch (reason) {
        results[idx] = { status: 'rejected', reason };
      }
    }
  });

  await Promise.all(workers);
  return results;
}

function normalizeDateParam(raw: unknown): string {
  if (typeof raw === 'string' && /^\d{8}$/.test(raw)) {
    return raw;
  }
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function parseClockSeconds(rawClock: unknown, displayClock: string): number {
  const numeric =
    typeof rawClock === 'number' && Number.isFinite(rawClock) && rawClock >= 0
      ? Math.floor(rawClock)
      : null;

  // Handle stoppage-time display clocks such as "90+2'", "90'+2'", "90+2:15", "45+1'"
  const plusMatch = displayClock.match(/(\d+)'?\s*\+\s*(\d+)(?::(\d+))?/);
  if (plusMatch) {
    const regMin = parseInt(plusMatch[1], 10);
    const addedMin = parseInt(plusMatch[2], 10);
    const addedSec = plusMatch[3] ? parseInt(plusMatch[3], 10) : 0;
    const fromDisplay = (regMin + addedMin) * 60 + addedSec;
    return numeric !== null ? Math.max(numeric, fromDisplay) : fromDisplay;
  }

  if (numeric !== null) {
    return numeric;
  }

  const match = displayClock.match(/(\d+)(?::(\d+))?/);
  if (match) {
    const mins = parseInt(match[1], 10);
    const secs = match[2] ? parseInt(match[2], 10) : 0;
    return mins * 60 + secs;
  }
  return 0;
}

function cleanTeamDisplayName(raw: unknown, fallback: string): string {
  const cleaned = String(raw ?? fallback).replace(/^[@\s]+/, '').trim();
  return cleaned || fallback;
}

function mapCompetitor(comp: Record<string, unknown> | undefined) {
  const team = ((comp?.team ?? {}) as Record<string, unknown>);
  const name = cleanTeamDisplayName(team.displayName ?? team.name, 'Takım');
  const shortName = cleanTeamDisplayName(team.shortDisplayName ?? team.name, name);
  const fallbackPalette = hashColorsFromName(name);
  const primaryColor = sanitizeHex(team.color, fallbackPalette.primary);
  let secondaryColor = sanitizeHex(team.alternateColor, fallbackPalette.secondary);
  if (secondaryColor.toLowerCase() === primaryColor.toLowerCase()) {
    secondaryColor = '#F8FAFC';
  }
  const rawScore = comp?.score !== undefined && comp?.score !== null ? String(comp.score) : '';
  const scoreNum = rawScore !== '' && !Number.isNaN(Number(rawScore)) ? Number(rawScore) : null;
  const records = Array.isArray(comp?.records) ? (comp.records as Record<string, unknown>[]) : [];
  const record = records[0]?.summary ? String(records[0].summary) : undefined;

  return {
    id: String(team.id ?? name),
    name,
    shortName,
    abbreviation: buildAbbreviation(shortName, team.abbreviation),
    primaryColor,
    secondaryColor,
    score: rawScore,
    scoreNum,
    winner: comp?.winner === true,
    record,
    redCards: 0,
  };
}

function readStatNum(list: Record<string, unknown>[] | undefined, name: string): number {
  if (!Array.isArray(list)) return 0;
  const item = list.find((s) => String(s.name ?? '').toLowerCase() === name.toLowerCase());
  if (!item) return 0;
  const raw = item.value !== undefined ? item.value : item.displayValue;
  const n = typeof raw === 'number' ? raw : parseFloat(String(raw ?? '0'));
  return Number.isFinite(n) ? n : 0;
}

function extractQuickStats(
  homeStatList: Record<string, unknown>[] | undefined,
  awayStatList: Record<string, unknown>[] | undefined
): QuickStats | null {
  const hasAny = (Array.isArray(homeStatList) && homeStatList.length > 0) || (Array.isArray(awayStatList) && awayStatList.length > 0);
  if (!hasAny) return null;
  const hp = Math.round(readStatNum(homeStatList, 'possessionPct'));
  const ap = Math.round(readStatNum(awayStatList, 'possessionPct'));
  return {
    homeCorners: Math.round(readStatNum(homeStatList, 'wonCorners')),
    awayCorners: Math.round(readStatNum(awayStatList, 'wonCorners')),
    homeYellow: Math.round(readStatNum(homeStatList, 'yellowCards')),
    awayYellow: Math.round(readStatNum(awayStatList, 'yellowCards')),
    homeRed: Math.round(readStatNum(homeStatList, 'redCards')),
    awayRed: Math.round(readStatNum(awayStatList, 'redCards')),
    homeShotsOnTarget: Math.round(readStatNum(homeStatList, 'shotsOnTarget')),
    awayShotsOnTarget: Math.round(readStatNum(awayStatList, 'shotsOnTarget')),
    homeTotalShots: Math.round(readStatNum(homeStatList, 'totalShots')),
    awayTotalShots: Math.round(readStatNum(awayStatList, 'totalShots')),
    homePossession: hp > 0 ? hp : ap > 0 ? Math.max(0, 100 - ap) : 50,
    awayPossession: ap > 0 ? ap : hp > 0 ? Math.max(0, 100 - hp) : 50,
  };
}

function generateBettingTips(params: {
  sport: SportKey;
  winProb: WinProbabilities;
  odds: BettingOdds | null;
  homeName: string;
  awayName: string;
  quickStats: QuickStats | null;
  xg: { homeXg: number; awayXg: number } | null;
  state: 'pre' | 'in' | 'post';
}): BettingTip[] {
  const { sport, winProb, odds, homeName, awayName, quickStats, xg, state } = params;
  const tips: BettingTip[] = [];

  // Primary winner tip
  if (winProb.homePct >= winProb.awayPct && winProb.homePct >= 44) {
    tips.push({
      id: 'tip-ms1',
      market: 'MS',
      pick: winProb.homePct >= 56 ? 'MS 1' : '1X ÇŞ',
      confidence: Math.min(86, Math.max(52, winProb.homePct + (winProb.homePct < 56 ? winProb.drawPct - 10 : 6))),
      reasonTr: `${homeName} kazanma eğiliminde (%${winProb.homePct}).`,
      reasonEn: `${homeName} holds the edge (${winProb.homePct}% win chance).`,
    });
  } else if (winProb.awayPct > winProb.homePct && winProb.awayPct >= 44) {
    tips.push({
      id: 'tip-ms2',
      market: 'MS',
      pick: winProb.awayPct >= 56 ? 'MS 2' : 'X2 ÇŞ',
      confidence: Math.min(85, Math.max(52, winProb.awayPct + (winProb.awayPct < 56 ? winProb.drawPct - 10 : 6))),
      reasonTr: `${awayName} deplasmanda avantajlı (%${winProb.awayPct}).`,
      reasonEn: `${awayName} favored away (${winProb.awayPct}% win chance).`,
    });
  } else if (sport === 'soccer') {
    tips.push({
      id: 'tip-msx',
      market: 'MS',
      pick: 'İlk Yarı X',
      confidence: 58,
      reasonTr: 'İki takımın güç dengesi birbirine çok yakın.',
      reasonEn: 'Closely matched win probabilities point to a tight first half.',
    });
  }

  // Soccer goals / BTTS / corners tips
  if (sport === 'soccer') {
    const totalXg = xg ? xg.homeXg + xg.awayXg : null;
    if (odds?.totalLine && odds.over && odds.under) {
      if (totalXg !== null && totalXg >= 1.8) {
        tips.push({
          id: 'tip-ou',
          market: 'Alt / Üst',
          pick: `${odds.totalLine} Üst`,
          confidence: 68,
          reasonTr: `Maçtaki toplam xG (${totalXg.toFixed(2)}) gol temposunun yüksek olduğunu gösteriyor.`,
          reasonEn: `Combined xG (${totalXg.toFixed(2)}) signals strong goal pace.`,
        });
      } else if (odds.over < odds.under) {
        tips.push({
          id: 'tip-ou',
          market: 'Alt / Üst',
          pick: `${odds.totalLine} Üst`,
          confidence: 63,
          reasonTr: `Piyasa beklentisi ${odds.totalLine} üst seçeneğini destekliyor.`,
          reasonEn: `Odds lean toward Over ${odds.totalLine} goals.`,
        });
      } else {
        tips.push({
          id: 'tip-ou',
          market: 'Alt / Üst',
          pick: `${odds.totalLine} Alt`,
          confidence: 62,
          reasonTr: `Düşük riskli kontrollü oyun temposu öne çıkıyor.`,
          reasonEn: `Controlled tempo favors Under ${odds.totalLine} goals.`,
        });
      }
    }

    if (odds?.bttsYes && odds.bttsNo) {
      const pickYes = odds.bttsYes <= odds.bttsNo || (xg !== null && xg.homeXg >= 0.65 && xg.awayXg >= 0.65);
      tips.push({
        id: 'tip-kg',
        market: 'KG',
        pick: pickYes ? 'KG Var' : 'KG Yok',
        confidence: pickYes ? 61 : 60,
        reasonTr: pickYes
          ? 'İki takım da hücum üretkenliği gösteriyor.'
          : 'Savunma disiplinleri karşılıklı gol ihtimalini düşürüyor.',
        reasonEn: pickYes
          ? 'Both sides show offensive threat.'
          : 'Defensive profiles reduce both-teams-to-score chance.',
      });
    }

    if (quickStats && state === 'in' && quickStats.homeCorners + quickStats.awayCorners >= 4) {
      const totCor = quickStats.homeCorners + quickStats.awayCorners;
      tips.push({
        id: 'tip-cor',
        market: 'Korner',
        pick: totCor >= 7 ? '10.5 Korner Üst' : '8.5 Korner Üst',
        confidence: 64,
        reasonTr: `Şu ana kadar ${totCor} korner kullanıldı, kanat baskısı yüksek.`,
        reasonEn: `${totCor} corners already recorded with active wing pressure.`,
      });
    }
  }

  return tips.slice(0, 4);
}

function buildBallSimulation(params: {
  id: string;
  state: 'pre' | 'in' | 'post';
  dangerLevel: DangerLevel;
  dangerReason?: string;
  recentEvents: Array<{ type: string; teamSide: 'home' | 'away' | 'neutral'; text: string }>;
  quickStats: QuickStats | null;
  rawClockSeconds: number;
  homeName: string;
  awayName: string;
}): BallSimulationState {
  const { id, state, dangerLevel, dangerReason, recentEvents, quickStats, rawClockSeconds, homeName, awayName } = params;
  const possHome = quickStats?.homePossession ?? 50;

  if (state === 'pre') {
    return {
      zone: 'midfield',
      attackingSide: 'neutral',
      ballX: 50,
      ballY: 50,
      labelTr: 'Santra Bekleniyor',
      labelEn: 'Awaiting Kick-Off',
      detailTr: 'Maç başlamadan önce top orta noktada.',
      detailEn: 'Ball is on the center spot before kick-off.',
      possessionHome: 50,
    };
  }

  if (state === 'post') {
    return {
      zone: 'safe',
      attackingSide: 'neutral',
      ballX: 50,
      ballY: 50,
      labelTr: 'Maç Sona Erdi',
      labelEn: 'Full Time',
      detailTr: 'Karşılaşma tamamlandı.',
      detailEn: 'The match has concluded.',
      possessionHome: possHome,
    };
  }

  const latest = recentEvents[recentEvents.length - 1];
  const side: 'home' | 'away' =
    latest?.teamSide === 'away'
      ? 'away'
      : latest?.teamSide === 'home'
        ? 'home'
        : possHome >= 50
          ? 'home'
          : 'away';
  const sideName = side === 'home' ? homeName : awayName;

  // Deterministic slight jitter based on event + minute so ball feels alive without random jumps
  let hash = 0;
  const seed = `${id}:${Math.floor(rawClockSeconds / 15)}`;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const yOffset = 28 + (hash % 44);

  if (latest?.type === 'goal' || latest?.type === 'penalty' && dangerLevel === 'goal') {
    return {
      zone: 'goal',
      attackingSide: side,
      ballX: side === 'home' ? 96 : 4,
      ballY: 50,
      labelTr: 'GOL !',
      labelEn: 'GOAL !',
      detailTr: `${sideName} ağları havalandırdı!`,
      detailEn: `${sideName} scored!`,
      possessionHome: possHome,
    };
  }

  if (dangerLevel === 'goal_position') {
    return {
      zone: 'goal_position',
      attackingSide: side,
      ballX: side === 'home' ? 89 : 11,
      ballY: 42 + (hash % 16),
      labelTr: 'GOL POZİSYONU !',
      labelEn: 'GOAL CHANCE !',
      detailTr: dangerReason ? `${sideName} — ${dangerReason}` : `${sideName} ceza sahası içinde çok tehlikeli!`,
      detailEn: `${sideName} has a major chance inside the box!`,
      possessionHome: possHome,
    };
  }

  if (dangerLevel === 'pressure' || latest?.type === 'shot') {
    return {
      zone: 'dangerous',
      attackingSide: side,
      ballX: side === 'home' ? 78 : 22,
      ballY: yOffset,
      labelTr: 'Tehlikeli Atak',
      labelEn: 'Dangerous Attack',
      detailTr: `${sideName} rakip yarı sahada baskı kuruyor.`,
      detailEn: `${sideName} is pressing high near the penalty area.`,
      possessionHome: possHome,
    };
  }

  // Derive realistic zone from possession / clock phase
  const phase = hash % 10;
  if (phase >= 6) {
    return {
      zone: 'attack',
      attackingSide: side,
      ballX: side === 'home' ? 67 : 33,
      ballY: yOffset,
      labelTr: 'Atak Başladı',
      labelEn: 'Attack Building',
      detailTr: `${sideName} hücum hazırlığında.`,
      detailEn: `${sideName} is building an attack forward.`,
      possessionHome: possHome,
    };
  }
  if (phase >= 2) {
    return {
      zone: 'midfield',
      attackingSide: side,
      ballX: 44 + (hash % 13),
      ballY: yOffset,
      labelTr: 'Orta Saha Mücadelesi',
      labelEn: 'Midfield Battle',
      detailTr: 'Top orta alanda, iki takım kontrol arıyor.',
      detailEn: 'Ball is contested in midfield.',
      possessionHome: possHome,
    };
  }
  return {
    zone: 'safe',
    attackingSide: side,
    ballX: side === 'home' ? 24 : 76,
    ballY: yOffset,
    labelTr: 'Güvenli Bölge',
    labelEn: 'Safe Zone',
    detailTr: `${sideName} savunmadan pasla çıkıyor.`,
    detailEn: `${sideName} is circulating safely in their own half.`,
    possessionHome: possHome,
  };
}

function parseCommentary(
  rawCommentary: unknown,
  events: Array<{ id: string; minute: string; text: string; type: string; teamSide: 'home' | 'away' | 'neutral' }>,
  simulation: BallSimulationState,
  eventId: string,
  state: 'pre' | 'in' | 'post',
  displayClock: string
): CommentaryItem[] {
  const out: CommentaryItem[] = [];

  if (Array.isArray(rawCommentary) && rawCommentary.length > 0) {
    for (let i = 0; i < Math.min(35, rawCommentary.length); i += 1) {
      const c = rawCommentary[i] as Record<string, unknown>;
      const text = String(c.text ?? '').trim();
      if (!text) continue;
      const clockObj = (c.clock ?? {}) as Record<string, unknown>;
      const timeObj = (c.time ?? {}) as Record<string, unknown>;
      const minute = String(timeObj.displayValue ?? clockObj.displayValue ?? '');
      const low = text.toLowerCase();
      let type: CommentaryItem['type'] = 'info';
      if (low.includes('goal')) type = 'goal';
      else if (low.includes('yellow card') || low.includes('red card')) type = 'card';
      else if (low.includes('corner')) type = 'corner';
      else if (low.includes('shot') || low.includes('save') || low.includes('attempt')) type = 'shot';
      else if (low.includes('substitution')) type = 'sub';
      else if (low.includes('penalty') || low.includes('danger') || low.includes('post')) type = 'danger';
      out.push({
        id: `${eventId}-cm-${i}`,
        minute,
        text: translateCommentaryText(text),
        type,
        teamSide: 'neutral',
      });
    }
    if (out.length > 0) return out.reverse();
  }

  // Live fallback narration synthesized from actual match phase + real events
  if (state === 'in') {
    out.push({
      id: `${eventId}-live-now`,
      minute: displayClock || 'CANLI',
      text: `${simulation.labelTr} — ${simulation.detailTr}`,
      type: simulation.zone === 'goal_position' ? 'danger' : 'info',
      teamSide: simulation.attackingSide,
    });
  }
  for (const ev of events) {
    const mappedType: CommentaryItem['type'] =
      ev.type === 'goal' || ev.type === 'penalty' || ev.type === 'own_goal'
        ? 'goal'
        : ev.type === 'yellow_card' || ev.type === 'red_card'
          ? 'card'
          : ev.type === 'shot'
            ? 'shot'
            : ev.type === 'substitution'
              ? 'sub'
              : ev.type === 'var'
                ? 'danger'
                : 'info';
    out.push({
      id: `${eventId}-cmev-${ev.id}`,
      minute: ev.minute,
      text: ev.text,
      type: mappedType,
      teamSide: ev.teamSide,
    });
  }
  if (out.length === 0) {
    out.push({
      id: `${eventId}-pre`,
      minute: state === 'pre' ? 'ÖNCESİ' : 'MS',
      text: state === 'pre' ? 'Karşılaşma başladığında canlı anlatım akışı burada yer alacak.' : 'Karşılaşma tamamlandı.',
      type: 'info',
      teamSide: 'neutral',
    });
  }
  return out;
}

function mapEspnEvent(event: Record<string, unknown>, leagueCfg: LeagueConfig, fetchedAt: number) {
  const competitions = Array.isArray(event.competitions)
    ? (event.competitions as Record<string, unknown>[])
    : [];
  const comp = competitions[0] ?? {};
  const competitors = Array.isArray(comp.competitors)
    ? (comp.competitors as Record<string, unknown>[])
    : [];

  const homeComp = competitors.find((c) => c.homeAway === 'home') ?? competitors[0];
  const awayComp = competitors.find((c) => c.homeAway === 'away') ?? competitors[1];

  const home = mapCompetitor(homeComp);
  const away = mapCompetitor(awayComp);

  const status = (event.status ?? comp.status ?? {}) as Record<string, unknown>;
  const statusType = (status.type ?? {}) as Record<string, unknown>;
  const rawState = String(statusType.state ?? 'pre');
  const state: 'pre' | 'in' | 'post' =
    rawState === 'in' || rawState === 'post' ? rawState : 'pre';

  const rawShortDetail = String(statusType.shortDetail ?? statusType.detail ?? '');
  const rawStatusDetail = String(statusType.detail ?? rawShortDetail);
  const rawDisplayClock = String(status.displayClock ?? rawShortDetail ?? '');
  const rawClockSeconds = parseClockSeconds(status.clock, rawDisplayClock);
  const period = typeof status.period === 'number' ? status.period : 0;
  const sLow = rawShortDetail.trim().toLowerCase();
  const dLow = rawStatusDetail.trim().toLowerCase();
  const isHalftime =
    sLow === 'ht' ||
    sLow === 'iy' ||
    dLow.includes('halftime') ||
    dLow.includes('half-time') ||
    dLow.includes('half time') ||
    (dLow.includes('end of 1st') && leagueCfg.sport === 'soccer');
  const translateStatusText = (raw: string): string => {
    const low = raw.trim().toLowerCase();
    if (!low) return '';
    if (low === 'ft' || low === 'final' || low === 'full time' || low === 'full-time') return 'MS';
    if (low.includes('final/ot') || low === 'aet') return 'UZT MS';
    if (low.includes('pen')) return 'PEN MS';
    if (low === 'ht' || low.includes('halftime') || low.includes('half-time') || low.includes('half time')) return 'İY';
    if (low.includes('postponed') || low === 'ppd') return 'Ertelendi';
    if (low.includes('canceled') || low.includes('cancelled')) return 'İptal';
    if (low.includes('delayed')) return 'Gecikti';
    if (low.includes('suspended')) return 'Askıda';
    if (low.includes('abandoned')) return 'Yarıda Kaldı';
    if (low.includes('scheduled') || low.includes('tbd')) return 'Planlandı';
    if (low.includes('1st half') || low === '1h') return '1. Yarı';
    if (low.includes('2nd half') || low === '2h') return '2. Yarı';
    if (low.includes('extra time') || low === 'et') return 'Uzatma';
    if (low.includes('1st quarter') || low === '1st') return '1. Çeyrek';
    if (low.includes('2nd quarter') || low === '2nd') return '2. Çeyrek';
    if (low.includes('3rd quarter') || low === '3rd') return '3. Çeyrek';
    if (low.includes('4th quarter') || low === '4th') return '4. Çeyrek';
    if (low.includes('overtime') || low === 'ot') return 'Uzatma';
    if (/\b(est|edt|cst|cdt|pst|pdt|utc|gmt|january|february|march|april|may|june|july|august|september|october|november|december|mon|tue|wed|thu|fri|sat|sun)\b/i.test(low)) {
      return state === 'post' ? 'MS' : 'Planlandı';
    }
    return raw;
  };
  const shortDetail = state === 'pre' && !['Ertelendi', 'İptal', 'Gecikti', 'Askıda'].includes(translateStatusText(rawShortDetail))
    ? 'Planlandı'
    : translateStatusText(rawShortDetail);
  const statusDetail = state === 'pre' && !['Ertelendi', 'İptal', 'Gecikti', 'Askıda'].includes(translateStatusText(rawStatusDetail))
    ? 'Planlandı'
    : translateStatusText(rawStatusDetail);
  const displayClock = rawDisplayClock.match(/^\d/) ? rawDisplayClock : translateStatusText(rawDisplayClock);
  const isStoppage =
    rawDisplayClock.includes('+') ||
    (leagueCfg.sport === 'soccer' &&
      ((period === 1 && rawClockSeconds >= 45 * 60) ||
        (period === 2 && rawClockSeconds >= 90 * 60) ||
        (period === 3 && rawClockSeconds >= 105 * 60) ||
        (period === 4 && rawClockSeconds >= 120 * 60) ||
        (period < 3 && rawClockSeconds >= 90 * 60)));

  const venueObj = (comp.venue ?? {}) as Record<string, unknown>;
  const venueAddr = (venueObj.address ?? {}) as Record<string, unknown>;
  const broadcasts = Array.isArray(comp.broadcasts)
    ? (comp.broadcasts as Array<Record<string, unknown> | null>).filter((b): b is Record<string, unknown> => Boolean(b))
    : [];
  const broadcastNames = Array.isArray(broadcasts[0]?.names)
    ? (broadcasts[0].names as string[])
    : [];

  const details = Array.isArray(comp.details)
    ? (comp.details as Array<Record<string, unknown> | null>).filter((d): d is Record<string, unknown> => Boolean(d))
    : [];

  const recentEvents = details.slice(-6).map((d, idx) => {
    const typeObj = (d.type ?? {}) as Record<string, unknown>;
    const rawTypeText = String(typeObj.text ?? '');
    const athletes = Array.isArray(d.athletesInvolved)
      ? (d.athletesInvolved as Record<string, unknown>[])
      : [];
    const playerName = athletes[0]?.displayName ? String(athletes[0].displayName) : undefined;
    const teamRef = (d.team ?? {}) as Record<string, unknown>;
    const teamId = String(teamRef.id ?? '');
    const teamSide: 'home' | 'away' | 'neutral' =
      teamId && teamId === home.id ? 'home' : teamId && teamId === away.id ? 'away' : 'neutral';
    const clockObj = (d.clock ?? {}) as Record<string, unknown>;
    const minute = String(clockObj.displayValue ?? '');
    const translated = translateEventType(rawTypeText, String(d.text ?? ''));

    if (translated.type === 'red_card') {
      if (teamSide === 'home') home.redCards += 1;
      if (teamSide === 'away') away.redCards += 1;
    }

    return {
      id: `${String(event.id ?? 'ev')}-d-${idx}`,
      minute,
      text: playerName ? `${translated.label} — ${playerName}` : translated.label,
      type: translated.type,
      teamSide,
      player: playerName,
    };
  });

  const situation = comp.situation as Record<string, unknown> | undefined;
  const { dangerLevel, dangerReason } = parseDangerFromEvent(
    leagueCfg.sport,
    state,
    details,
    situation,
    { isHalftime, rawClockSeconds }
  );

  const homeSbStats = Array.isArray(homeComp?.statistics)
    ? (homeComp.statistics as Record<string, unknown>[])
    : [];
  const awaySbStats = Array.isArray(awayComp?.statistics)
    ? (awayComp.statistics as Record<string, unknown>[])
    : [];
  const quickStats = extractQuickStats(homeSbStats, awaySbStats);

  const realOdds = extractBettingOdds(comp.odds, leagueCfg.sport);
  const winProb = computeWinProbabilities({
    sport: leagueCfg.sport,
    state,
    homeScore: home.scoreNum,
    awayScore: away.scoreNum,
    rawClockSeconds,
    odds: realOdds,
    homeRecord: home.record,
    awayRecord: away.record,
  });
  const odds = realOdds ?? estimateFallbackOdds(winProb, leagueCfg.sport);
  const tips = generateBettingTips({
    sport: leagueCfg.sport,
    winProb,
    odds,
    homeName: home.shortName,
    awayName: away.shortName,
    quickStats,
    xg: null,
    state,
  });
  const simulation = buildBallSimulation({
    id: String(event.id ?? ''),
    state,
    dangerLevel,
    dangerReason,
    recentEvents,
    quickStats,
    rawClockSeconds,
    homeName: home.shortName,
    awayName: away.shortName,
  });

  return {
    id: String(event.id ?? ''),
    sport: leagueCfg.sport,
    leagueSlug: leagueCfg.slug,
    leagueName: leagueCfg.name,
    country: leagueCfg.country,
    countryCode: leagueCfg.countryCode,
    isCup: leagueCfg.isCup === true,
    startTime: String(event.date ?? new Date().toISOString()),
    state,
    statusDetail,
    shortDetail,
    period,
    rawClockSeconds,
    displayClock,
    clockFetchedAt: fetchedAt,
    isHalftime,
    isStoppage,
    venue: venueObj.fullName ? String(venueObj.fullName) : undefined,
    city: venueAddr.city ? String(venueAddr.city) : undefined,
    broadcast: broadcastNames[0] ? String(broadcastNames[0]) : undefined,
    home,
    away,
    dangerLevel,
    dangerReason,
    recentEvents,
    odds,
    winProb,
    quickStats,
    tips,
    simulation,
  };
}

function parseRosterArray(rosterEntry: Record<string, unknown> | undefined) {
  const rawList = Array.isArray(rosterEntry?.roster)
    ? (rosterEntry.roster as Record<string, unknown>[])
    : [];
  return rawList.map((p, idx) => {
    const athlete = (p.athlete ?? {}) as Record<string, unknown>;
    const pos = (p.position ?? {}) as Record<string, unknown>;
    const stats = Array.isArray(p.stats) ? (p.stats as Record<string, unknown>[]) : [];
    const getStat = (name: string) => {
      const s = stats.find((x) => String(x.name ?? '') === name);
      const val = typeof s?.value === 'number' ? s.value : 0;
      return val;
    };
    return {
      id: String(athlete.id ?? idx),
      name: String(athlete.displayName ?? athlete.fullName ?? 'Oyuncu'),
      shortName: String(athlete.shortName ?? athlete.displayName ?? 'Oyuncu'),
      jersey: String(p.jersey ?? '-'),
      position: translatePosition(String(pos.displayName ?? pos.name ?? pos.abbreviation ?? '')),
      starter: p.starter === true,
      subbedIn: p.subbedIn === true,
      subbedOut: p.subbedOut === true,
      goals: getStat('totalGoals') + getStat('points'),
      assists: getStat('goalAssists') + getStat('assists'),
      yellowCards: getStat('yellowCards'),
      redCards: getStat('redCards'),
    };
  });
}

function extractStanding(standingsObj: Record<string, unknown> | undefined, teamId: string) {
  const groups = Array.isArray(standingsObj?.groups)
    ? (standingsObj.groups as Record<string, unknown>[])
    : [];
  for (const g of groups) {
    const st = (g.standings ?? {}) as Record<string, unknown>;
    const entries = Array.isArray(st.entries) ? (st.entries as Record<string, unknown>[]) : [];
    const found = entries.find((e) => String(e.id ?? '') === teamId);
    if (found) {
      const stats = Array.isArray(found.stats) ? (found.stats as Record<string, unknown>[]) : [];
      const getS = (name: string) => {
        const item = stats.find((x) => String(x.name ?? '') === name);
        return typeof item?.value === 'number' ? item.value : parseInt(String(item?.displayValue ?? '0'), 10) || 0;
      };
      return {
        teamId,
        teamName: String(found.team ?? ''),
        rank: getS('rank') || null,
        played: getS('gamesPlayed'),
        wins: getS('wins'),
        draws: getS('ties'),
        losses: getS('losses'),
        goalDiff: getS('pointDifferential'),
        points: getS('points'),
      };
    }
  }
  return null;
}

function extractLastFive(lastFiveArr: unknown, teamId: string) {
  if (!Array.isArray(lastFiveArr)) return [];
  const entry = (lastFiveArr as Record<string, unknown>[]).find(
    (x) => String(((x.team ?? {}) as Record<string, unknown>).id ?? '') === teamId
  );
  const events = Array.isArray(entry?.events) ? (entry.events as Record<string, unknown>[]) : [];
  return events.slice(0, 5).map((ev, idx) => {
    const opp = (ev.opponent ?? {}) as Record<string, unknown>;
    const resRaw = String(ev.gameResult ?? 'D').toUpperCase();
    const result: 'W' | 'D' | 'L' = resRaw === 'W' || resRaw === 'L' ? resRaw : 'D';
    return {
      id: String(ev.id ?? `l5-${idx}`),
      date: String(ev.gameDate ?? ''),
      opponent: cleanTeamDisplayName(opp.displayName ?? opp.name, 'Rakip'),
      score: String(ev.score ?? '-'),
      result,
      homeAway: (ev.atVs === '@' ? 'A' : 'H') as 'H' | 'A',
      league: String(ev.leagueAbbreviation ?? ev.leagueName ?? ''),
    };
  });
}

function extractLeagueSlugFromEvent(event: Record<string, unknown>): string | null {
  const links = Array.isArray(event.links) ? (event.links as Record<string, unknown>[]) : [];
  for (const link of links) {
    const href = String(link.href ?? '');
    const m = href.match(/\/league\/([a-z0-9._-]+)/i);
    if (m && m[1]) {
      return m[1].toLowerCase();
    }
  }
  const season = (event.season ?? {}) as Record<string, unknown>;
  const sSlug = String(season.slug ?? '').toLowerCase();
  if (sSlug.includes('turkish-super-lig')) return 'tur.1';
  if (sSlug.includes('english-premier-league')) return 'eng.1';
  if (sSlug.includes('laliga-2') || sSlug.includes('segunda')) return 'esp.2';
  if (sSlug.includes('laliga')) return 'esp.1';
  if (sSlug.includes('serie-a') && sSlug.includes('brazil')) return 'bra.1';
  if (sSlug.includes('serie-a')) return 'ita.1';
  if (sSlug.includes('bundesliga')) return 'ger.1';
  if (sSlug.includes('ligue-1')) return 'fra.1';
  if (sSlug.includes('eredivisie')) return 'ned.1';
  if (sSlug.includes('primeira-liga')) return 'por.1';
  if (sSlug.includes('champions-league')) return 'uefa.champions';
  if (sSlug.includes('europa-league')) return 'uefa.europa';
  if (sSlug.includes('conference-league')) return 'uefa.europa.conf';
  if (sSlug.includes('saudi-pro-league')) return 'ksa.1';
  if (sSlug.includes('mls')) return 'usa.1';
  if (sSlug.includes('liga-mx')) return 'mex.1';
  if (sSlug.includes('fa-cup')) return 'eng.fa';
  if (sSlug.includes('efl-cup') || sSlug.includes('carabao')) return 'eng.league_cup';
  if (sSlug.includes('copa-del-rey')) return 'esp.copa_del_rey';
  if (sSlug.includes('coppa-italia')) return 'ita.coppa_italia';
  if (sSlug.includes('dfb-pokal')) return 'ger.dfb_pokal';
  return null;
}

function resolveLeagueConfigFromEvent(
  event: Record<string, unknown>,
  sport: SportKey
): LeagueConfig {
  const rawSlug = extractLeagueSlugFromEvent(event) ?? `${sport}.all`;
  const exact = LEAGUE_LOOKUP.get(`${sport}:${rawSlug}`);
  if (exact) return exact;

  // Match base league prefix (e.g. nor.1.promotion.relegation -> nor.1)
  const baseParts = rawSlug.split('.');
  if (baseParts.length >= 2) {
    const baseSlug = `${baseParts[0]}.${baseParts[1]}`;
    const baseMatch = LEAGUE_LOOKUP.get(`${sport}:${baseSlug}`);
    if (baseMatch) {
      return {
        ...baseMatch,
        slug: rawSlug,
        name: rawSlug.includes('relegation') || rawSlug.includes('promotion')
          ? `${baseMatch.name} Play-Off`
          : baseMatch.name,
        priority: baseMatch.priority + 0.5,
      };
    }
  }

  const season = (event.season ?? {}) as Record<string, unknown>;
  const friendlySlug = String(season.slug ?? rawSlug)
    .replace(/^\d{4}(-\d{2})?-/, '')
    .replace(/[-_.]+/g, ' ')
    .trim();
  const titleName = friendlySlug
    ? friendlySlug.replace(/\b\w/g, (ch) => ch.toUpperCase()).slice(0, 32)
    : 'Dünya Futbolu';

  return {
    sport,
    slug: rawSlug,
    name: titleName,
    country: 'Dünya',
    countryCode: 'WW',
    region: 'Dünya',
    priority: 85,
  };
}

const liveCache: { data: unknown; expiresAt: number } = { data: null, expiresAt: 0 };
const LIVE_TTL_MS = 10_000;

async function enrichLiveSoccerQuickStats(matches: ReturnType<typeof mapEspnEvent>[]) {
  const liveMatchesToEnrich = matches
    .filter((m) => m.state === 'in' && m.sport === 'soccer')
    .slice(0, 16);
  if (liveMatchesToEnrich.length === 0) return;

  await runWithConcurrency(liveMatchesToEnrich, 5, async (m) => {
    try {
      const sKey = `${m.sport}:${m.leagueSlug}:${m.id}`;
      const existingSum = summaryCache.get(sKey)?.data as { quickStats?: QuickStats | null } | undefined;
      if (existingSum?.quickStats) {
        m.quickStats = existingSum.quickStats;
        m.home.redCards = Math.max(m.home.redCards ?? 0, existingSum.quickStats.homeRed);
        m.away.redCards = Math.max(m.away.redCards ?? 0, existingSum.quickStats.awayRed);
        m.simulation.possessionHome = existingSum.quickStats.homePossession;
        return;
      }
      const sumUrl = `https://site.api.espn.com/apis/site/v2/sports/${m.sport}/${m.leagueSlug}/summary?event=${m.id}`;
      const sJson = await fetchJsonWithTimeout(sumUrl, 4000);
      const bs = (sJson.boxscore ?? {}) as Record<string, unknown>;
      const ts = Array.isArray(bs.teams) ? (bs.teams as Record<string, unknown>[]) : [];
      const hTeam = ts.find((t) => String(((t.team ?? {}) as Record<string, unknown>).id ?? '') === m.home.id) ?? ts[0];
      const aTeam = ts.find((t) => String(((t.team ?? {}) as Record<string, unknown>).id ?? '') === m.away.id) ?? ts[1];
      const qs = extractQuickStats(
        Array.isArray(hTeam?.statistics) ? (hTeam.statistics as Record<string, unknown>[]) : undefined,
        Array.isArray(aTeam?.statistics) ? (aTeam.statistics as Record<string, unknown>[]) : undefined
      );
      if (qs) {
        m.quickStats = qs;
        m.home.redCards = Math.max(m.home.redCards ?? 0, qs.homeRed);
        m.away.redCards = Math.max(m.away.redCards ?? 0, qs.awayRed);
        m.simulation.possessionHome = qs.homePossession;
      }
    } catch {
      // keep scoreboard stats gracefully
    }
  });
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, time: Date.now() });
  });

  app.get('/api/leagues', (_req: Request, res: Response) => {
    res.json({ leagues: LEAGUES });
  });

  // Dedicated global LIVE endpoint across all major soccer leagues & other sports
  app.get('/api/live', async (_req: Request, res: Response) => {
    const now = Date.now();
    if (liveCache.data && liveCache.expiresAt > now) {
      res.json(liveCache.data);
      return;
    }

    const byId = new Map<string, ReturnType<typeof mapEspnEvent>>();

    // 1) Fast single request catching all live soccer matches globally
    const soccerAllPromise = fetchJsonWithTimeout(
      'https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard',
      6500
    )
      .then((json) => {
        const events = Array.isArray(json.events) ? (json.events as Record<string, unknown>[]) : [];
        for (const ev of events) {
          const cfg = resolveLeagueConfigFromEvent(ev, 'soccer');
          const mapped = mapEspnEvent(ev, cfg, now);
          if (mapped.id && mapped.state === 'in') {
            byId.set(mapped.id, mapped);
          }
        }
      })
      .catch(() => {
        // fallback to major leagues below
      });

    // 2) Also poll top major leagues directly so nothing is ever missed
    const majorSoccerSlugs = new Set([
      'tur.1', 'tur.2', 'uefa.champions', 'uefa.europa', 'uefa.europa.conf',
      'eng.1', 'eng.2', 'eng.fa', 'eng.league_cup',
      'esp.1', 'esp.2', 'esp.copa_del_rey',
      'ita.1', 'ita.coppa_italia',
      'ger.1', 'ger.dfb_pokal',
      'fra.1', 'fra.coupe_de_france',
      'ned.1', 'por.1', 'bel.1', 'sco.1', 'gre.1', 'ksa.1', 'bra.1', 'arg.1', 'usa.1', 'mex.1',
    ]);
    const majorSoccer = LEAGUES.soccer.filter((l) => majorSoccerSlugs.has(l.slug));
    const otherLeagues = [
      ...LEAGUES.basketball,
      ...LEAGUES.football,
      ...LEAGUES.hockey,
      ...LEAGUES.baseball,
    ];

    const majorPromise = runWithConcurrency([...majorSoccer, ...otherLeagues], 7, async (cfg) => {
      const url = `https://site.api.espn.com/apis/site/v2/sports/${cfg.sport}/${cfg.slug}/scoreboard`;
      const json = await fetchJsonWithTimeout(url, 6000);
      const events = Array.isArray(json.events) ? (json.events as Record<string, unknown>[]) : [];
      for (const ev of events) {
        const mapped = mapEspnEvent(ev, cfg, now);
        if (mapped.id && mapped.state === 'in') {
          byId.set(mapped.id, mapped);
        }
      }
    });

    await Promise.all([soccerAllPromise, majorPromise]);

    const matches = Array.from(byId.values());
    const priorityMap = new Map<string, number>();
    for (const sp of Object.keys(LEAGUES) as SportKey[]) {
      for (const l of LEAGUES[sp]) priorityMap.set(`${sp}:${l.slug}`, l.priority);
    }
    matches.sort((a, b) => {
      if (a.sport === 'soccer' && b.sport !== 'soccer') return -1;
      if (b.sport === 'soccer' && a.sport !== 'soccer') return 1;
      const pA = priorityMap.get(`${a.sport}:${a.leagueSlug}`) ?? 90;
      const pB = priorityMap.get(`${b.sport}:${b.leagueSlug}`) ?? 90;
      if (pA !== pB) return pA - pB;
      return b.rawClockSeconds - a.rawClockSeconds;
    });

    await enrichLiveSoccerQuickStats(matches);

    const payload = {
      fetchedAt: now,
      totalLive: matches.length,
      soccerLive: matches.filter((m) => m.sport === 'soccer').length,
      matches,
    };

    liveCache.data = payload;
    liveCache.expiresAt = now + LIVE_TTL_MS;
    res.json(payload);
  });

  // Live Scoreboard proxy (63 soccer leagues & cups worldwide + soccer/all live catch-all + NBA/NFL/NHL/MLB)
  app.get('/api/scoreboard', async (req: Request, res: Response) => {
    const sportRaw = String(req.query.sport ?? 'soccer');
    if (!VALID_SPORTS.has(sportRaw)) {
      res.status(400).json({ error: 'Geçersiz spor türü.' });
      return;
    }
    const sport = sportRaw as SportKey;
    const date = normalizeDateParam(req.query.date);
    const cacheKey = `${sport}:${date}`;
    const now = Date.now();

    const cached = scoreboardCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      res.json(cached.data);
      return;
    }

    const leagues = LEAGUES[sport];
    const failedLeagues: string[] = [];
    const byId = new Map<string, ReturnType<typeof mapEspnEvent>>();

    // For soccer, query the unified soccer/all/scoreboard (covers all 125+ world leagues/cups in 1 request!)
    // plus a small set of flagship leagues so Akamai/ESPN is never overloaded with 125 parallel bursts.
    const FLAGSHIP_SOCCER_SLUGS = new Set([
      'tur.1',
      'tur.2',
      'uefa.champions',
      'uefa.europa',
      'uefa.europa.conf',
      'eng.1',
      'esp.1',
      'ita.1',
      'ger.1',
      'fra.1',
    ]);

    const leaguesToFetch =
      sport === 'soccer'
        ? leagues.filter((l) => FLAGSHIP_SOCCER_SLUGS.has(l.slug))
        : leagues;

    let allSoccerOk = false;
    const allSoccerPromise =
      sport === 'soccer'
        ? fetchJsonWithTimeout(
            `https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=${date}`,
            6500
          )
            .then((json) => {
              allSoccerOk = true;
              const events = Array.isArray(json.events)
                ? (json.events as Record<string, unknown>[])
                : [];
              for (const ev of events) {
                const cfg = resolveLeagueConfigFromEvent(ev, 'soccer');
                const mapped = mapEspnEvent(ev, cfg, now);
                if (mapped.id) byId.set(mapped.id, mapped);
              }
            })
            .catch(() => {
              // continue with flagship leagues or stale fallback
            })
        : Promise.resolve();

    const settled = await Promise.all([
      allSoccerPromise,
      runWithConcurrency(leaguesToFetch, 4, async (leagueCfg) => {
        const url = `https://site.api.espn.com/apis/site/v2/sports/${leagueCfg.sport}/${leagueCfg.slug}/scoreboard?dates=${date}`;
        const json = await fetchJsonWithTimeout(url, 6000);
        const events = Array.isArray(json.events)
          ? (json.events as Record<string, unknown>[])
          : [];
        return events
          .map((ev) => mapEspnEvent(ev, leagueCfg, now))
          .filter((m) => m.id.length > 0);
      }),
    ]).then(([, list]) => list);
    for (let i = 0; i < settled.length; i += 1) {
      const result = settled[i];
      if (result.status === 'fulfilled') {
        for (const m of result.value) {
          byId.set(m.id, m); // curated league config overrides catch-all
        }
      } else {
        failedLeagues.push(leaguesToFetch[i].slug);
      }
    }

    // Serve last cached payload if upstream temporarily blocked all requests
    if (byId.size === 0 && !allSoccerOk && failedLeagues.length === leaguesToFetch.length && cached) {
      res.json(cached.data);
      return;
    }

    const matches = Array.from(byId.values());

    const stateRank = { in: 0, pre: 1, post: 2 };
    const priorityMap = new Map(leagues.map((l) => [l.slug, l.priority]));
    matches.sort((a, b) => {
      if (stateRank[a.state] !== stateRank[b.state]) {
        return stateRank[a.state] - stateRank[b.state];
      }
      const pA = priorityMap.get(a.leagueSlug) ?? 999;
      const pB = priorityMap.get(b.leagueSlug) ?? 999;
      if (pA !== pB) return pA - pB;
      return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
    });

    await enrichLiveSoccerQuickStats(matches);

    const payload = {
      sport,
      date,
      fetchedAt: now,
      leagues,
      matches,
      failedLeagues,
    };

    if (matches.length > 0 || allSoccerOk || failedLeagues.length < leaguesToFetch.length) {
      scoreboardCache.set(cacheKey, {
        data: payload,
        expiresAt: now + SCOREBOARD_TTL_MS,
      });
    }

    res.json(payload);
  });

  // Player Search Endpoint (zero logo URLs, club color emblems only)
  app.get('/api/players', async (req: Request, res: Response) => {
    const queryRaw = String(req.query.q ?? '').trim();
    if (queryRaw.length < 2 || queryRaw.length > 60) {
      res.json({ players: [] });
      return;
    }

    const cacheKey = queryRaw.toLowerCase();
    const now = Date.now();
    const cached = playerCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      res.json(cached.data);
      return;
    }

    try {
      const url = `https://site.web.api.espn.com/apis/common/v3/search?query=${encodeURIComponent(queryRaw)}&limit=24&type=player`;
      const json = await fetchJsonWithTimeout(url, 7000);
      const items = Array.isArray(json.items) ? (json.items as Record<string, unknown>[]) : [];

      const players = items.map((it) => {
        const teamRels = Array.isArray(it.teamRelationships)
          ? (it.teamRelationships as Record<string, unknown>[])
          : [];
        const coreTeam = (teamRels[0]?.core ?? {}) as Record<string, unknown>;
        const clubName = String(coreTeam.displayName ?? coreTeam.name ?? 'Kulüp Yok');
        const fallback = hashColorsFromName(clubName);
        const primaryColor = sanitizeHex(coreTeam.color, fallback.primary);
        let secondaryColor = sanitizeHex(coreTeam.alternateColor, fallback.secondary);
        if (secondaryColor.toLowerCase() === primaryColor.toLowerCase()) {
          secondaryColor = '#F8FAFC';
        }
        const leagueRels = Array.isArray(it.leagueRelationships)
          ? (it.leagueRelationships as Record<string, unknown>[])
          : [];
        const pos = (it.position ?? {}) as Record<string, unknown>;
        const cit = (it.citizenshipCountry ?? {}) as Record<string, unknown>;

        return {
          id: String(it.id ?? ''),
          name: String(it.displayName ?? 'Oyuncu'),
          shortName: String(it.shortName ?? it.displayName ?? 'Oyuncu'),
          sport: String(it.sport ?? 'soccer'),
          league: String(it.league ?? ''),
          leagueName: translateLeagueDisplayName(
            String(leagueRels[0]?.displayName ?? it.league ?? ''),
            String(it.league ?? '')
          ),
          position: translatePosition(String(pos.displayName ?? pos.name ?? pos.abbreviation ?? '')),
          jersey: String(it.jersey ?? '-'),
          clubName,
          clubAbbr: buildAbbreviation(clubName, coreTeam.abbreviation),
          clubPrimaryColor: primaryColor,
          clubSecondaryColor: secondaryColor,
          country: translateCountryName(String(cit.alternateName ?? cit.country ?? '')),
          active: it.isActive !== false && it.isRetired !== true,
        };
      });

      const payload = { players };
      playerCache.set(cacheKey, {
        data: payload,
        expiresAt: now + PLAYER_TTL_MS,
      });
      res.json(payload);
    } catch {
      res.status(502).json({ error: 'Oyuncu araması şu anda yapılamıyor.', players: [] });
    }
  });

  // Detailed Match Summary: events, stats, xG, rosters, standings, lastFiveGames, odds
  app.get('/api/match/:sport/:league/:eventId', async (req: Request, res: Response) => {
    const sport = String(req.params.sport);
    const league = String(req.params.league);
    const eventId = String(req.params.eventId);

    const isSafeSlug =
      sport === 'soccer' &&
      /^[a-z0-9._-]{2,45}$/i.test(league) &&
      !league.includes('..');
    const leagueCfg =
      LEAGUE_LOOKUP.get(`${sport}:${league}`) ??
      (isSafeSlug
        ? {
            sport: 'soccer' as SportKey,
            slug: league,
            name: league,
            country: 'Dünya',
            countryCode: 'WW',
            region: 'Dünya',
            priority: 90,
          }
        : undefined);
    if (!VALID_SPORTS.has(sport) || !leagueCfg || !/^\d{1,15}$/.test(eventId)) {
      res.status(400).json({ error: 'Geçersiz maç parametresi.' });
      return;
    }

    const cacheKey = `${sport}:${league}:${eventId}`;
    const now = Date.now();
    const cached = summaryCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      res.json(cached.data);
      return;
    }

    try {
      const url = `https://site.api.espn.com/apis/site/v2/sports/${leagueCfg.sport}/${leagueCfg.slug}/summary?event=${eventId}`;
      const json = await fetchJsonWithTimeout(url, 8000);

      const header = (json.header ?? {}) as Record<string, unknown>;
      const competitions = Array.isArray(header.competitions)
        ? (header.competitions as Record<string, unknown>[])
        : [];
      const headerComp = competitions[0] ?? {};
      const headerCompetitors = Array.isArray(headerComp.competitors)
        ? (headerComp.competitors as Record<string, unknown>[])
        : [];
      const homeHeader = headerCompetitors.find((c) => c.homeAway === 'home') ?? headerCompetitors[0];
      const awayHeader = headerCompetitors.find((c) => c.homeAway === 'away') ?? headerCompetitors[1];
      const homeId = String(homeHeader?.id ?? '');
      const awayId = String(awayHeader?.id ?? '');

      const gameInfo = (json.gameInfo ?? {}) as Record<string, unknown>;
      const venueObj = (gameInfo.venue ?? {}) as Record<string, unknown>;
      const venueAddr = (venueObj.address ?? {}) as Record<string, unknown>;
      const rawOfficials = Array.isArray(gameInfo.officials)
        ? (gameInfo.officials as Record<string, unknown>[])
        : [];
      const officials = rawOfficials
        .map((o) => String(o.displayName ?? ''))
        .filter(Boolean)
        .slice(0, 6);

      const rawKeyEvents = Array.isArray(json.keyEvents)
        ? (json.keyEvents as Record<string, unknown>[])
        : Array.isArray(json.plays)
          ? (json.plays as Record<string, unknown>[]).slice(-30)
          : [];

      const events = rawKeyEvents.map((ke, idx) => {
        const typeObj = (ke.type ?? {}) as Record<string, unknown>;
        const clockObj = (ke.clock ?? {}) as Record<string, unknown>;
        const teamObj = (ke.team ?? {}) as Record<string, unknown>;
        const participants = Array.isArray(ke.participants)
          ? (ke.participants as Record<string, unknown>[])
          : [];
        const athlete = (participants[0]?.athlete ?? {}) as Record<string, unknown>;
        const playerName = athlete.displayName ? String(athlete.displayName) : undefined;
        const tId = String(teamObj.id ?? '');
        const teamSide: 'home' | 'away' | 'neutral' =
          tId && tId === homeId ? 'home' : tId && tId === awayId ? 'away' : 'neutral';
        const rawText = String(ke.shortText ?? ke.text ?? typeObj.text ?? '');
        const translated = translateEventType(String(typeObj.text ?? ''), rawText);

        return {
          id: `${eventId}-ev-${idx}`,
          minute: String(clockObj.displayValue ?? ''),
          text: translateCommentaryText(rawText, playerName ? `${translated.label} — ${playerName}` : translated.label),
          type: translated.type,
          teamSide,
          player: playerName,
        };
      });

      const boxscore = (json.boxscore ?? {}) as Record<string, unknown>;
      const teamsStats = Array.isArray(boxscore.teams)
        ? (boxscore.teams as Record<string, unknown>[])
        : [];

      const homeStatsEntry =
        teamsStats.find((t) => String(((t.team ?? {}) as Record<string, unknown>).id ?? '') === homeId) ??
        teamsStats[0];
      const awayStatsEntry =
        teamsStats.find((t) => String(((t.team ?? {}) as Record<string, unknown>).id ?? '') === awayId) ??
        teamsStats[1];

      const homeStatList = Array.isArray(homeStatsEntry?.statistics)
        ? (homeStatsEntry.statistics as Record<string, unknown>[])
        : [];
      const awayStatList = Array.isArray(awayStatsEntry?.statistics)
        ? (awayStatsEntry.statistics as Record<string, unknown>[])
        : [];

      const awayByName = new Map<string, string>();
      for (const s of awayStatList) {
        awayByName.set(String(s.name ?? s.label ?? ''), String(s.displayValue ?? '0'));
      }

      const stats = homeStatList
        .map((s) => {
          const key = String(s.name ?? s.label ?? '');
          const label = STAT_LABELS_TR[key];
          if (!label) return null;
          const hv = String(s.displayValue ?? '0');
          const av = awayByName.get(key) ?? '0';
          const hn = parseFloat(hv.replace(/[^0-9.]/g, '')) || 0;
          const an = parseFloat(av.replace(/[^0-9.]/g, '')) || 0;
          const total = hn + an;
          return {
            label,
            homeValue: hv,
            awayValue: av,
            homePercent: total > 0 ? Math.round((hn / total) * 100) : 50,
            awayPercent: total > 0 ? Math.round((an / total) * 100) : 50,
          };
        })
        .filter((row): row is NonNullable<typeof row> => row !== null)
        .slice(0, 16);

      const xg = leagueCfg.sport === 'soccer' ? computeXgFromStats(homeStatList, awayStatList) : null;

      // Rosters (starting XI + bench)
      const rostersRaw = Array.isArray(json.rosters)
        ? (json.rosters as Record<string, unknown>[])
        : [];
      const homeRosterEntry =
        rostersRaw.find(
          (r) =>
            r.homeAway === 'home' ||
            String(((r.team ?? {}) as Record<string, unknown>).id ?? '') === homeId
        ) ?? rostersRaw[0];
      const awayRosterEntry =
        rostersRaw.find(
          (r) =>
            r.homeAway === 'away' ||
            String(((r.team ?? {}) as Record<string, unknown>).id ?? '') === awayId
        ) ?? rostersRaw[1];

      const homeRoster = parseRosterArray(homeRosterEntry);
      const awayRoster = parseRosterArray(awayRosterEntry);

      // Standings (points & league rank)
      const standingsObj = json.standings as Record<string, unknown> | undefined;
      const homeStanding = extractStanding(standingsObj, homeId);
      const awayStanding = extractStanding(standingsObj, awayId);

      // Last 5 games form
      const homeLastFive = extractLastFive(json.lastFiveGames, homeId);
      const awayLastFive = extractLastFive(json.lastFiveGames, awayId);

      // Odds & Win probabilities
      const realOdds = extractBettingOdds(json.odds ?? json.pickcenter, leagueCfg.sport);
      const headerStatus = ((headerComp.status ?? {}) as Record<string, unknown>);
      const headerStatusType = ((headerStatus.type ?? {}) as Record<string, unknown>);
      const stateRaw = String(headerStatusType.state ?? 'pre');
      const state: 'pre' | 'in' | 'post' =
        stateRaw === 'in' || stateRaw === 'post' ? stateRaw : 'pre';
      const hScore = homeHeader?.score !== undefined ? Number(homeHeader.score) : null;
      const aScore = awayHeader?.score !== undefined ? Number(awayHeader.score) : null;
      const winProb = computeWinProbabilities({
        sport: leagueCfg.sport,
        state,
        homeScore: Number.isFinite(hScore) ? hScore : null,
        awayScore: Number.isFinite(aScore) ? aScore : null,
        rawClockSeconds: parseClockSeconds(headerStatus.clock, String(headerStatus.displayClock ?? '')),
        odds: realOdds,
      });

      const headerDetailStr = String(headerStatusType.detail ?? headerStatusType.shortDetail ?? '').trim().toLowerCase();
      const headerIsHalftime =
        headerDetailStr === 'ht' ||
        headerDetailStr === 'iy' ||
        headerDetailStr.includes('halftime') ||
        headerDetailStr.includes('half-time') ||
        headerDetailStr.includes('half time');
      const headerClockSecs = parseClockSeconds(headerStatus.clock, String(headerStatus.displayClock ?? ''));
      const { dangerLevel, dangerReason } = parseDangerFromEvent(
        leagueCfg.sport,
        state,
        rawKeyEvents.slice(-1),
        undefined,
        { isHalftime: headerIsHalftime, rawClockSeconds: headerClockSecs }
      );

      const articles = Array.isArray(json.news)
        ? (json.news as Record<string, unknown>[])
        : [];
      const rawHeadline = articles[0]?.headline ? String(articles[0].headline).trim() : '';
      const headline =
        rawHeadline && !/\b(the|with|vs|over|after|wins|beats|draws|goals|score|match|manager|coach)\b/i.test(rawHeadline)
          ? rawHeadline
          : undefined;
      const quickStats = extractQuickStats(homeStatList, awayStatList);
      const odds = realOdds ?? estimateFallbackOdds(winProb, leagueCfg.sport);
      const reversedEvents = events.reverse().slice(0, 25);
      const simulation = buildBallSimulation({
        id: eventId,
        state,
        dangerLevel,
        dangerReason,
        recentEvents: reversedEvents.slice(0, 1).reverse(),
        quickStats,
        rawClockSeconds: parseClockSeconds(headerStatus.clock, String(headerStatus.displayClock ?? '')),
        homeName: String(((homeHeader?.team ?? {}) as Record<string, unknown>).shortDisplayName ?? 'Ev Sahibi'),
        awayName: String(((awayHeader?.team ?? {}) as Record<string, unknown>).shortDisplayName ?? 'Deplasman'),
      });
      const commentary = parseCommentary(
        json.commentary,
        reversedEvents,
        simulation,
        eventId,
        state,
        String(headerStatus.displayClock ?? '')
      );
      const tips = generateBettingTips({
        sport: leagueCfg.sport,
        winProb,
        odds,
        homeName: String(((homeHeader?.team ?? {}) as Record<string, unknown>).shortDisplayName ?? 'Ev Sahibi'),
        awayName: String(((awayHeader?.team ?? {}) as Record<string, unknown>).shortDisplayName ?? 'Deplasman'),
        quickStats,
        xg,
        state,
      });

      const payload = {
        id: eventId,
        sport: leagueCfg.sport,
        leagueSlug: leagueCfg.slug,
        venue: venueObj.fullName ? String(venueObj.fullName) : undefined,
        city: venueAddr.city ? String(venueAddr.city) : undefined,
        attendance: typeof gameInfo.attendance === 'number' ? gameInfo.attendance : undefined,
        officials,
        headline,
        events: reversedEvents,
        commentary,
        stats,
        quickStats,
        xg,
        homeRoster,
        awayRoster,
        homeStanding,
        awayStanding,
        homeLastFive,
        awayLastFive,
        odds,
        winProb,
        tips,
        simulation,
        dangerLevel,
        dangerReason,
        fetchedAt: now,
      };

      summaryCache.set(cacheKey, {
        data: payload,
        expiresAt: now + SUMMARY_TTL_MS,
      });

      res.json(payload);
    } catch {
      res.status(502).json({ error: 'Maç detayları şu anda alınamadı.' });
    }
  });

  const standingsCache = new Map<string, CacheEntry<unknown>>();
  const STANDINGS_TTL_MS = 120_000;

  function translateStandingNote(raw: string | undefined): string | undefined {
    if (!raw) return undefined;
    const s = raw.toLowerCase();
    if (s.includes('champions league') && s.includes('qual')) return 'Şampiyonlar Ligi Elemeleri';
    if (s.includes('champions league')) return 'Şampiyonlar Ligi';
    if (s.includes('europa league') && s.includes('qual')) return 'Avrupa Ligi Elemeleri';
    if (s.includes('europa league')) return 'Avrupa Ligi';
    if (s.includes('conference league') && s.includes('qual')) return 'Konferans Ligi Elemeleri';
    if (s.includes('conference league')) return 'Konferans Ligi';
    if (s.includes('relegation') && s.includes('playoff')) return 'Küme Düşme Play-Off';
    if (s.includes('relegation')) return 'Küme Düşme';
    if (s.includes('promotion') && s.includes('playoff')) return 'Yükselme Play-Off';
    if (s.includes('promotion')) return 'Üst Lige Yükselme';
    if (s.includes('playoff') || s.includes('play-off')) return 'Play-Off';
    if (s.includes('libertadores')) return 'Copa Libertadores';
    if (s.includes('sudamericana')) return 'Copa Sudamericana';
    if (s.includes('afc champions')) return 'AFC Şampiyonlar Ligi';
    if (s.includes('qualif')) return 'Eleme Hattı';
    if (s.includes('round of 16')) return 'Son 16 Turu';
    if (s.includes('quarter')) return 'Çeyrek Final';
    if (s.includes('semi')) return 'Yarı Final';
    if (s.includes('final')) return 'Final';
    if (s.includes('knockout')) return 'Eleme Turu';
    return undefined;
  }

  app.get('/api/standings/:sport/:league', async (req: Request, res: Response) => {
    const sportRaw = String(req.params.sport ?? '').toLowerCase();
    const league = String(req.params.league ?? '').toLowerCase();

    if (
      !VALID_SPORTS.has(sportRaw) ||
      !/^[a-z0-9._-]{2,45}$/i.test(league) ||
      league.includes('..')
    ) {
      res.status(400).json({ error: 'Geçersiz lig veya branş parametresi.' });
      return;
    }

    const sport = sportRaw as SportKey;
    const cacheKey = `${sport}:${league}`;
    const now = Date.now();
    const cached = standingsCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      res.json(cached.data);
      return;
    }

    const leagueCfg = LEAGUE_LOOKUP.get(`${sport}:${league}`) ?? {
      sport,
      slug: league,
      name: league.toUpperCase(),
      country: 'Dünya',
      countryCode: 'WW',
      region: 'Dünya',
      priority: 99,
    };

    try {
      const url = `https://site.api.espn.com/apis/v2/sports/${sport}/${league}/standings`;
      const json = await fetchJsonWithTimeout(url, 8000);
      const children = Array.isArray(json.children)
        ? (json.children as Record<string, unknown>[])
        : [];
      const rawGroups = children.length > 0 ? children : [json];

      const groups = rawGroups
        .map((g, gi) => {
          const standingsObj = (g.standings ?? {}) as Record<string, unknown>;
          const entriesRaw = Array.isArray(standingsObj.entries)
            ? (standingsObj.entries as Record<string, unknown>[])
            : [];
          const entries = entriesRaw.map((entry, idx) => {
            const team = (entry.team ?? {}) as Record<string, unknown>;
            const teamName = cleanTeamDisplayName(
              team.displayName ?? team.name,
              `Takım ${idx + 1}`
            );
            const fallback = hashColorsFromName(teamName);
            const primaryColor = sanitizeHex(team.color, fallback.primary);
            let secondaryColor = sanitizeHex(team.alternateColor, fallback.secondary);
            if (secondaryColor.toLowerCase() === primaryColor.toLowerCase()) {
              secondaryColor = '#F8FAFC';
            }

            const statsArr = Array.isArray(entry.stats)
              ? (entry.stats as Record<string, unknown>[])
              : [];
            const getNum = (statName: string, def = 0): number => {
              const found = statsArr.find(
                (st) => String(st.name ?? '').toLowerCase() === statName.toLowerCase()
              );
              if (!found) return def;
              const v = typeof found.value === 'number' ? found.value : parseFloat(String(found.value ?? def));
              return Number.isFinite(v) ? v : def;
            };

            const wins = Math.round(getNum('wins'));
            const draws = Math.round(getNum('ties'));
            const losses = Math.round(getNum('losses'));
            const played = Math.round(getNum('gamesPlayed', wins + draws + losses));
            const goalsFor = Math.round(getNum('pointsFor'));
            const goalsAgainst = Math.round(getNum('pointsAgainst'));
            const goalDiff = Math.round(getNum('pointDifferential', goalsFor - goalsAgainst));
            const points = Math.round(getNum('points', wins * 3 + draws));
            const rawRank = getNum('rank', getNum('playoffSeed', idx + 1));
            const winPctRaw = getNum('winPercent', -1);

            const note = (entry.note ?? {}) as Record<string, unknown>;
            const noteColor = note.color ? sanitizeHex(note.color, '#64748B') : undefined;
            const noteLabel = note.description
              ? translateStandingNote(String(note.description))
              : undefined;

            return {
              rank: rawRank > 0 ? Math.round(rawRank) : idx + 1,
              teamId: String(team.id ?? teamName),
              teamName,
              abbreviation: buildAbbreviation(String(team.shortDisplayName ?? teamName), team.abbreviation),
              primaryColor,
              secondaryColor,
              played,
              wins,
              draws,
              losses,
              goalsFor,
              goalsAgainst,
              goalDiff,
              points,
              winPct: winPctRaw >= 0 ? Math.round(winPctRaw * 1000) / 10 : undefined,
              noteColor,
              noteLabel,
            };
          });

          entries.sort((a, b) => {
            if (sport === 'soccer') {
              if (a.rank !== b.rank) return a.rank - b.rank;
              if (b.points !== a.points) return b.points - a.points;
              return b.goalDiff - a.goalDiff;
            }
            if (a.rank !== b.rank) return a.rank - b.rank;
            return (b.winPct ?? 0) - (a.winPct ?? 0);
          });

          const gNameRaw = String(
            g.name ??
              standingsObj.name ??
              (rawGroups.length > 1 ? `Grup ${gi + 1}` : leagueCfg.name)
          );
          const gName =
            gNameRaw === 'Eastern Conference'
              ? 'Doğu Konferansı'
              : gNameRaw === 'Western Conference'
                ? 'Batı Konferansı'
                : gNameRaw;

          return { name: gName, entries };
        })
        .filter((g) => g.entries.length > 0);

      const firstStandings = ((rawGroups[0]?.standings ?? {}) as Record<string, unknown>);
      const seasonObj = (json.season ?? {}) as Record<string, unknown>;
      const seasonLabel = String(
        firstStandings.seasonDisplayName ?? seasonObj.displayName ?? ''
      );

      const payload = {
        sport,
        leagueSlug: leagueCfg.slug,
        leagueName: leagueCfg.name,
        country: leagueCfg.country,
        countryCode: leagueCfg.countryCode,
        seasonLabel,
        groups,
        fetchedAt: now,
      };

      standingsCache.set(cacheKey, {
        data: payload,
        expiresAt: now + STANDINGS_TTL_MS,
      });

      res.json(payload);
    } catch {
      res.status(502).json({ error: 'Bu lig için puan durumu şu anda alınamadı.' });
    }
  });


  // Advertiser contact inquiry endpoint (validated, memory-bounded)
  const adInquiries: Array<{ id: string; name: string; email: string; placement: string; message: string; createdAt: string }> = [];
  app.post('/api/ad-inquiry', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = String(body.name ?? '').trim().slice(0, 100);
    const email = String(body.email ?? '').trim().slice(0, 140);
    const placement = String(body.placement ?? 'sidebar').trim().slice(0, 60);
    const message = String(body.message ?? '').trim().slice(0, 1000);

    if (name.length < 2) {
      res.status(400).json({ error: 'Lütfen adınızı veya firma adınızı girin.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Lütfen geçerli bir e-posta adresi girin.' });
      return;
    }
    if (message.length < 5) {
      res.status(400).json({ error: 'Lütfen kısa bir mesaj yazın.' });
      return;
    }

    if (adInquiries.length >= 200) {
      adInquiries.shift();
    }
    adInquiries.push({
      id: `ad_${Date.now()}`,
      name,
      email,
      placement,
      message,
      createdAt: new Date().toISOString(),
    });

    res.status(201).json({ ok: true });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd || !fs.existsSync(distPath)) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`SkorTürk server running on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start SkorTürk server:', err);
  process.exit(1);
});
