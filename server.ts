import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import crypto from 'node:crypto';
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
    { sport: 'soccer', slug: 'tur.cup', name: 'Ziraat Türkiye Kupası', country: 'Türkiye', countryCode: 'TR', region: 'Kupalar', isCup: true, priority: 1.5 },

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

const ALLOWED_UPSTREAM_HOSTS = new Set([
  'site.api.espn.com',
  'site.web.api.espn.com',
  'sports.core.api.espn.com',
  'geocoding-api.open-meteo.com',
  'api.open-meteo.com',
]);

function isAllowedUpstreamUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && ALLOWED_UPSTREAM_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 6000): Promise<Record<string, unknown>> {
  if (!isAllowedUpstreamUrl(url)) {
    throw new Error('Blocked upstream URL');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'GoleBak/2.0 (+live-sports-scoreboard)',
        Accept: 'application/json',
      },
    });
    if (response.url && !isAllowedUpstreamUrl(response.url)) {
      throw new Error('Blocked upstream redirect');
    }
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

const TEAM_NAME_NORMALIZATION_RULES: Array<[RegExp, string]> = [
  [/\bGoztepe(\s+Izmir)?\b/gi, 'Göztepe'],
  [/\bBesiktas(\s+JK)?\b/gi, 'Beşiktaş'],
  [/\bFenerbahce(\s+SK)?\b/gi, 'Fenerbahçe'],
  [/\bGalatasaray(\s+SK)?\b/gi, 'Galatasaray'],
  [/\b(Istanbul\s+)?Basaksehir(\s+FK)?\b/gi, 'Başakşehir'],
  [/\bEyupspor\b/gi, 'Eyüpspor'],
  [/\bKasimpasa(\s+SK)?\b/gi, 'Kasımpaşa'],
  [/\bCaykur\s+Rizespor\b/gi, 'Çaykur Rizespor'],
  [/\bRizespor\b/gi, 'Çaykur Rizespor'],
  [/\b(MKE\s+)?Ankaragucu\b/gi, 'MKE Ankaragücü'],
  [/\bGenclerbirligi(\s+SK)?\b/gi, 'Gençlerbirliği'],
  [/\b(Fatih\s+)?Karagumruk(\s+SK)?\b/gi, 'Fatih Karagümrük'],
  [/\bUmraniyespor\b/gi, 'Ümraniyespor'],
  [/\bIstanbulspor\b/gi, 'İstanbulspor'],
  [/\bBandirmaspor\b/gi, 'Bandırmaspor'],
  [/\bCorum(\s+FK)?\b/gi, 'Çorum FK'],
  [/\bIgdir(\s+FK)?\b/gi, 'Iğdır FK'],
  [/\bKeciorengucu\b/gi, 'Keçiörengücü'],
  [/\bSanliurfaspor\b/gi, 'Şanlıurfaspor'],
  [/\bAltinordu\b/gi, 'Altınordu'],
  [/\bEskisehirspor\b/gi, 'Eskişehirspor'],
  [/\bBodrum(\s+FK)?\b/gi, 'Bodrum FK'],
  [/\bGaziantep(\s+FK)?\b/gi, 'Gaziantep FK'],
  [/\bErzurumspor(\s+FK)?\b/gi, 'Erzurumspor FK'],
  [/\bDemir\s+Grup\s+Sivasspor\b/gi, 'Sivasspor'],
  [/\bTümosan\s+Konyaspor\b/gi, 'Konyaspor'],
  [/\bAtakas\s+Hatayspor\b/gi, 'Hatayspor'],
  [/\bIstanbul\b/gi, 'İstanbul'],
  [/\bTurkiye\b/gi, 'Türkiye'],
  [/\bIzmir\b/gi, 'İzmir'],
  [/\bDiyarbakir\b/gi, 'Diyarbakır'],
  [/\bKirklareli\b/gi, 'Kırklareli'],
  [/\bBalikesir\b/gi, 'Balıkesir'],
  [/\bCankiri\b/gi, 'Çankırı'],
  [/\bCanakkale\b/gi, 'Çanakkale'],
  [/\bUsak\b/gi, 'Uşak'],
  [/\bMugla\b/gi, 'Muğla'],
  [/\bBayern\s+Munich\b/gi, 'Bayern Münih'],
  [/\bAtletico\s+Madrid\b/gi, 'Atlético Madrid'],
  [/\bAtletico\b/gi, 'Atlético'],
  [/\bTurkiye\s+Milli\b/gi, 'Türkiye Milli'],
  [/\bTurkey\b/gi, 'Türkiye'],
  [/\bAC\s+Milan\b/gi, 'Milan'],
  [/\bInter\s+Milan\b/gi, 'Inter'],
  [/\bParis\s+Saint-Germain\b/gi, 'PSG'],
  [/\bBorussia\s+Monchengladbach\b/gi, 'Borussia Mönchengladbach'],
  [/\bFC\s+Cologne\b/gi, 'Köln'],
  [/\b1\.\s*FC\s+Cologne\b/gi, 'Köln'],
  [/\bFC\s+Koln\b/gi, 'Köln'],
  [/\bFenerbahce\s+Beko\b/gi, 'Fenerbahçe Beko'],
  [/\bAnadolu\s+Efes\s+SK\b/gi, 'Anadolu Efes'],
  [/\bBesiktas\s+Fibabanka\b/gi, 'Beşiktaş'],
  [/\bGalatasaray\s+Ekmas\b/gi, 'Galatasaray'],
  [/\bPinar\s+Karsiyaka\b/gi, 'Pınar Karşıyaka'],
  [/\bKarsiyaka\b/gi, 'Karşıyaka'],
  [/\bTurk\s+Telekom\b/gi, 'Türk Telekom'],
  [/\bDarussafaka\b/gi, 'Darüşşafaka'],
  [/\bTofas\b/gi, 'Tofaş'],
  [/\bBursaspor\s+Info\b/gi, 'Bursaspor'],
];

function cleanTeamDisplayName(raw: unknown, fallback: string): string {
  let cleaned = String(raw ?? fallback).replace(/^[@\s]+/, '').trim();
  if (!cleaned) return fallback;
  for (const [pattern, replacement] of TEAM_NAME_NORMALIZATION_RULES) {
    cleaned = cleaned.replace(pattern, replacement);
  }
  // Avoid double prefixes like "Çaykur Çaykur Rizespor" or "MKE MKE Ankaragücü"
  cleaned = cleaned
    .replace(/\bÇaykur\s+Çaykur\s+Rizespor\b/gi, 'Çaykur Rizespor')
    .replace(/\bMKE\s+MKE\s+Ankaragücü\b/gi, 'MKE Ankaragücü')
    .replace(/\bFatih\s+Fatih\s+Karagümrük\b/gi, 'Fatih Karagümrük')
    .replace(/\bFK\s+FK\b/gi, 'FK')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return cleaned || fallback;
}

const ESPN_LOGO_SPORT_FOLDER: Partial<Record<SportKey, string>> = {
  soccer: 'soccer',
  basketball: 'nba',
  football: 'nfl',
  hockey: 'nhl',
  baseball: 'mlb',
};

function extractTeamLogo(
  team: Record<string, unknown> | undefined,
  sport?: SportKey,
  fallbackId?: string
): string | undefined {
  const check = (val: unknown): string | undefined => {
    if (typeof val !== 'string') return undefined;
    let trimmed = val.trim();
    if (/^http:\/\/[a-z0-9.-]*espncdn\.com\//i.test(trimmed)) {
      trimmed = trimmed.replace(/^http:\/\//i, 'https://');
    }
    if (/^https:\/\/[a-z0-9.-]*espncdn\.com\/[^\s"'<>]+$/i.test(trimmed)) return trimmed;
    if (/^https:\/\/[a-z0-9.-]+\/[^\s"'<>]+\.(png|webp|svg|jpg|jpeg)(\?[^\s"'<>]*)?$/i.test(trimmed)) return trimmed;
    return undefined;
  };
  if (team) {
    const direct = check(team.logo);
    if (direct) return direct;
    if (Array.isArray(team.logos) && team.logos.length > 0) {
      const logos = team.logos as Record<string, unknown>[];
      const preferred = logos.find(
        (item) => Array.isArray(item?.rel) && (item.rel as unknown[]).includes('default') && !(item.rel as unknown[]).includes('dark')
      );
      const preferredHref = check(preferred?.href);
      if (preferredHref) return preferredHref;
      for (const item of logos) {
        const href = check(item?.href);
        if (href) return href;
      }
    }
    if (Array.isArray(team.images)) {
      for (const item of team.images as Record<string, unknown>[]) {
        const href = check(item?.href ?? item?.url);
        if (href) return href;
      }
    }
  }
  const rawId = String(team?.id ?? fallbackId ?? '').trim();
  const folder = sport ? ESPN_LOGO_SPORT_FOLDER[sport] : undefined;
  if (folder && /^\d{1,8}$/.test(rawId)) {
    return `https://a.espncdn.com/i/teamlogos/${folder}/500/${rawId}.png`;
  }
  return undefined;
}

function mapCompetitor(comp: Record<string, unknown> | undefined, sport?: SportKey) {
  const team = ((comp?.team ?? {}) as Record<string, unknown>);
  const name = cleanTeamDisplayName(team.displayName ?? team.name, 'Takım');
  const shortName = cleanTeamDisplayName(team.shortDisplayName ?? team.name, name);
  const fallbackPalette = hashColorsFromName(name);
  const primaryColor = sanitizeHex(team.color, fallbackPalette.primary);
  let secondaryColor = sanitizeHex(team.alternateColor, fallbackPalette.secondary);
  if (secondaryColor.toLowerCase() === primaryColor.toLowerCase()) {
    secondaryColor = '#F8FAFC';
  }
  const logo = extractTeamLogo(team, sport);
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
    logo,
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

  const home = mapCompetitor(homeComp, leagueCfg.sport);
  const away = mapCompetitor(awayComp, leagueCfg.sport);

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
  if (sSlug.includes('turkish-cup') || sSlug.includes('turkey-cup') || sSlug.includes('ziraat') || sSlug.includes('turkiye')) return 'tur.cup';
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

interface VerifiedAuthUser {
  uid: string;
  email?: string;
}

interface AuthedRequest extends Request {
  authUser?: VerifiedAuthUser;
}

const UNSAFE_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isSafeObjectKey(key: string): boolean {
  return (
    typeof key === 'string' &&
    key.length >= 1 &&
    key.length <= 128 &&
    !UNSAFE_OBJECT_KEYS.has(key) &&
    /^[a-zA-Z0-9._-]+$/.test(key)
  );
}

function stripControlChars(raw: string): string {
  return raw.replace(/[\u0000-\u001F\u007F]/g, ' ');
}

function readFirebaseProjectId(): string {
  if (process.env.FIREBASE_PROJECT_ID) {
    return process.env.FIREBASE_PROJECT_ID.trim();
  }
  try {
    const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: unknown };
      if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
        return parsed.projectId.trim();
      }
    }
  } catch {
    // ignore read failure
  }
  return '';
}

const FIREBASE_PROJECT_ID = readFirebaseProjectId();
let googleCertsCache: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getGoogleSecureTokenCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (googleCertsCache && googleCertsCache.expiresAt > now) {
    return googleCertsCache.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
    { signal: AbortSignal.timeout(5000) }
  );
  if (!resp.ok) throw new Error('Unable to fetch Firebase public keys');
  const certs = (await resp.json()) as Record<string, string>;
  const cc = resp.headers.get('cache-control') ?? '';
  const maxAgeMatch = cc.match(/max-age=(\d+)/i);
  const ttlSec = maxAgeMatch ? Math.min(86400, Math.max(300, Number(maxAgeMatch[1]))) : 3600;
  googleCertsCache = { certs, expiresAt: now + ttlSec * 1000 };
  return certs;
}

function base64UrlDecode(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4;
  return Buffer.from(pad ? normalized + '='.repeat(4 - pad) : normalized, 'base64');
}

async function verifyFirebaseIdToken(token: string): Promise<VerifiedAuthUser | null> {
  if (!FIREBASE_PROJECT_ID || !token || token.length > 8192) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const header = JSON.parse(base64UrlDecode(parts[0]).toString('utf8')) as {
      alg?: unknown;
      kid?: unknown;
    };
    if (header.alg !== 'RS256' || typeof header.kid !== 'string') return null;

    const certs = await getGoogleSecureTokenCerts();
    const cert = Object.prototype.hasOwnProperty.call(certs, header.kid) ? certs[header.kid] : null;
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const signature = base64UrlDecode(parts[2]);
    if (!verifier.verify(cert, signature)) return null;

    const payload = JSON.parse(base64UrlDecode(parts[1]).toString('utf8')) as Record<string, unknown>;
    const nowSec = Math.floor(Date.now() / 1000);
    const iss = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
    if (payload.iss !== iss || payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
    if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;
    if (typeof payload.sub !== 'string' || !isSafeObjectKey(payload.sub)) return null;

    return {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : undefined,
    };
  } catch {
    return null;
  }
}

async function requireFirebaseAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = String(req.headers.authorization ?? '');
  const match = authHeader.match(/^Bearer\s+([^\s]+)$/i);
  if (!match) {
    res.status(401).json({ error: 'Bu işlem için giriş yapmanız gerekiyor.' });
    return;
  }
  const verified = await verifyFirebaseIdToken(match[1]);
  if (!verified) {
    res.status(401).json({ error: 'Oturumunuz doğrulanamadı. Lütfen tekrar giriş yapın.' });
    return;
  }
  req.authUser = verified;
  next();
}

function getClientIp(req: Request): string {
  const raw = req.ip || req.socket.remoteAddress || 'unknown';
  return String(raw).slice(0, 64);
}

function hashClientKey(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 20);
}

function createRateLimiter(options: {
  windowMs: number;
  max: number;
  message: string;
  keyFn?: (req: AuthedRequest) => string;
  skip?: (req: Request) => boolean;
}) {
  const buckets = new Map<string, number[]>();
  const MAX_KEYS = 5000;

  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (options.skip?.(req)) {
      next();
      return;
    }
    const now = Date.now();
    const key = options.keyFn ? options.keyFn(req) : getClientIp(req);
    const list = (buckets.get(key) ?? []).filter((ts) => now - ts < options.windowMs);
    if (list.length >= options.max) {
      res.setHeader('Retry-After', String(Math.max(1, Math.ceil(options.windowMs / 1000))));
      res.status(429).json({ error: options.message });
      return;
    }
    list.push(now);
    if (!buckets.has(key) && buckets.size >= MAX_KEYS) {
      const oldest = buckets.keys().next().value;
      if (oldest) buckets.delete(oldest);
    }
    buckets.set(key, list);
    next();
  };
}

function isAllowedCorsOrigin(origin: string): boolean {
  try {
    const u = new URL(origin);
    if (u.protocol === 'https:' && (u.hostname === 'golebak.com' || u.hostname === 'www.golebak.com')) {
      return true;
    }
    if (u.protocol === 'https:' && u.hostname.endsWith('.run.app')) {
      return true;
    }
    if (
      (u.protocol === 'http:' || u.protocol === 'https:') &&
      (u.hostname === 'localhost' || u.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Security headers across all responses (keeps AI Studio preview iframe working)
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    if (process.env.NODE_ENV === 'production' || req.secure) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    if (req.path.startsWith('/api/')) {
      const origin = String(req.headers.origin ?? '');
      if (origin && isAllowedCorsOrigin(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      }
      if (req.method === 'OPTIONS') {
        res.status(origin && isAllowedCorsOrigin(origin) ? 204 : 403).end();
        return;
      }
    }
    next();
  });

  // Global rate limit for API traffic (excludes health and logo cache)
  app.use(
    '/api',
    createRateLimiter({
      windowMs: 60_000,
      max: 180,
      message: 'Çok fazla istek gönderildi. Lütfen kısa bir süre sonra tekrar deneyin.',
      skip: (req) => req.path === '/health' || req.path === '/team-logo',
    })
  );

  // Scoped body limits: tighter default (100kb), avatar upload route gets 380kb
  app.use('/api/profile/avatar-check', express.json({ limit: '380kb' }));
  app.use(express.json({ limit: '100kb' }));

  const aiCouponLimiter = createRateLimiter({
    windowMs: 10 * 60_000,
    max: 8,
    message: 'Yapay zeka kupon limiti aşıldı. Lütfen birkaç dakika sonra tekrar deneyin.',
  });
  const avatarCheckLimiter = createRateLimiter({
    windowMs: 10 * 60_000,
    max: 6,
    message: 'Çok fazla profil fotoğrafı denemesi yapıldı. Lütfen biraz bekleyin.',
  });
  const adInquiryLimiter = createRateLimiter({
    windowMs: 10 * 60_000,
    max: 3,
    message: 'Çok fazla iletişim formu gönderildi. Lütfen daha sonra tekrar deneyin.',
  });
  const chatIpLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 12,
    message: 'Çok hızlı mesaj gönderiyorsunuz. Lütfen biraz bekleyin.',
  });
  const forumLimiter = createRateLimiter({
    windowMs: 5 * 60_000,
    max: 5,
    message: 'Çok sık yorum paylaşıyorsunuz. Lütfen birkaç dakika bekleyin.',
    keyFn: (req) => req.authUser?.uid || getClientIp(req),
  });
  const likeLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 30,
    message: 'Çok hızlı beğeni işlemi yapıldı. Lütfen bekleyin.',
  });
  const arenaCouponLimiter = createRateLimiter({
    windowMs: 10 * 60_000,
    max: 6,
    message: 'Çok fazla kupon paylaşıldı. Lütfen biraz sonra tekrar deneyin.',
    keyFn: (req) => req.authUser?.uid || getClientIp(req),
  });
  const arenaSettleLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 20,
    message: 'Çok sık sonuç kontrolü yapıldı. Lütfen bekleyin.',
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, time: Date.now() });
  });

  // Same-origin cached proxy for official ESPN team logos (works reliably in preview iframes & mobile networks)
  const logoProxyCache = new Map<string, { buf: Buffer; contentType: string; expiresAt: number }>();
  const logoMissCache = new Map<string, number>();
  const logoInFlight = new Map<string, Promise<{ buf: Buffer; contentType: string } | null>>();
  const LOGO_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
  const LOGO_MISS_TTL_MS = 6 * 60 * 60 * 1000;
  const LOGO_CACHE_MAX = 700;

  const isAllowedEspnLogoUrl = (raw: string): URL | null => {
    try {
      const normalized = raw.replace(/^http:\/\//i, 'https://');
      const parsed = new URL(normalized);
      if (parsed.protocol !== 'https:') return null;
      if (!/^([a-z0-9-]+\.)*espncdn\.com$/i.test(parsed.hostname)) return null;
      if (!/\/teamlogos\//i.test(parsed.pathname)) return null;
      return parsed;
    } catch {
      return null;
    }
  };

  const fetchEspnImage = async (targetUrl: string): Promise<{ buf: Buffer; contentType: string } | null> => {
    const now = Date.now();
    const cached = logoProxyCache.get(targetUrl);
    if (cached && cached.expiresAt > now) {
      return { buf: cached.buf, contentType: cached.contentType };
    }
    const missedUntil = logoMissCache.get(targetUrl);
    if (missedUntil && missedUntil > now) return null;

    const existing = logoInFlight.get(targetUrl);
    if (existing) return existing;

    const promise = (async () => {
      try {
        const res = await fetch(targetUrl, {
          redirect: 'follow',
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; GoleBak/1.0)',
            Accept: 'image/png,image/webp,image/svg+xml,image/*,*/*;q=0.8',
          },
          signal: AbortSignal.timeout(7000),
        });
        if (res.url) {
          const finalHost = new URL(res.url).hostname;
          if (!/^([a-z0-9-]+\.)*espncdn\.com$/i.test(finalHost)) return null;
        }
        if (!res.ok) {
          if (res.status === 404 || res.status === 403 || res.status === 410) {
            logoMissCache.set(targetUrl, Date.now() + LOGO_MISS_TTL_MS);
          }
          return null;
        }
        const ct = String(res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
        if (!ct.startsWith('image/')) {
          logoMissCache.set(targetUrl, Date.now() + LOGO_MISS_TTL_MS);
          return null;
        }
        const arr = await res.arrayBuffer();
        if (arr.byteLength === 0 || arr.byteLength > 2 * 1024 * 1024) return null;
        const entry = { buf: Buffer.from(arr), contentType: ct, expiresAt: Date.now() + LOGO_CACHE_TTL_MS };
        if (logoProxyCache.size >= LOGO_CACHE_MAX) {
          const oldestKey = logoProxyCache.keys().next().value;
          if (oldestKey) logoProxyCache.delete(oldestKey);
        }
        logoProxyCache.set(targetUrl, entry);
        return { buf: entry.buf, contentType: entry.contentType };
      } catch {
        return null;
      } finally {
        logoInFlight.delete(targetUrl);
      }
    })();

    logoInFlight.set(targetUrl, promise);
    return promise;
  };

  app.get('/api/team-logo', async (req: Request, res: Response) => {
    const rawUrl = String(req.query.url ?? '').trim();
    const sportRaw = String(req.query.sport ?? '').trim().toLowerCase();
    const idRaw = String(req.query.id ?? '').trim();
    const wantDark = String(req.query.theme ?? '').toLowerCase() === 'dark';

    let baseUrl: URL | null = null;
    if (rawUrl) {
      baseUrl = isAllowedEspnLogoUrl(rawUrl);
    } else if (idRaw && /^[a-z0-9_-]{1,12}$/i.test(idRaw)) {
      const folder = ESPN_LOGO_SPORT_FOLDER[sportRaw as SportKey] ?? 'soccer';
      baseUrl = isAllowedEspnLogoUrl(`https://a.espncdn.com/i/teamlogos/${folder}/500/${idRaw}.png`);
    }

    if (!baseUrl) {
      res.status(400).end();
      return;
    }

    const candidates: string[] = [];
    const baseHref = baseUrl.toString();

    if (wantDark && /\/500\//.test(baseHref)) {
      candidates.push(baseHref.replace('/500/', '/500-dark/'));
    }
    candidates.push(baseHref);
    if (/\/500-dark\//.test(baseHref)) {
      candidates.push(baseHref.replace('/500-dark/', '/500/'));
    }
    if (/\/500\/scoreboard\//.test(baseHref)) {
      candidates.push(baseHref.replace('/500/scoreboard/', '/500/'));
    }

    const seen = new Set<string>();
    for (const candidate of candidates) {
      if (seen.has(candidate)) continue;
      seen.add(candidate);
      const img = await fetchEspnImage(candidate);
      if (img) {
        res.setHeader('Content-Type', img.contentType);
        res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
        res.send(img.buf);
        return;
      }
    }

    res.status(404).end();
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
      'tur.1', 'tur.2', 'tur.cup', 'uefa.champions', 'uefa.europa', 'uefa.europa.conf',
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
      'tur.cup',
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
          clubLogo: extractTeamLogo(
            coreTeam,
            VALID_SPORTS.has(String(it.sport ?? 'soccer').toLowerCase())
              ? (String(it.sport ?? 'soccer').toLowerCase() as SportKey)
              : 'soccer'
          ),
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

  // Team Search & Schedule Endpoints (shows previous results and upcoming fixtures for ANY team)
  const teamSearchCache = new Map<string, CacheEntry<unknown>>();
  const teamScheduleCache = new Map<string, CacheEntry<unknown>>();
  const TEAM_CACHE_TTL_MS = 10 * 60 * 1000;

  app.get('/api/teams/search', async (req: Request, res: Response) => {
    const queryRaw = String(req.query.q ?? '').trim();
    if (queryRaw.length < 2 || queryRaw.length > 60) {
      res.json({ teams: [] });
      return;
    }

    const cacheKey = queryRaw.toLowerCase();
    const now = Date.now();
    const cached = teamSearchCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      res.json(cached.data);
      return;
    }

    try {
      const url = `https://site.web.api.espn.com/apis/common/v3/search?query=${encodeURIComponent(queryRaw)}&limit=20&type=team`;
      const json = await fetchJsonWithTimeout(url, 7000);
      const items = Array.isArray(json.items) ? (json.items as Record<string, unknown>[]) : [];

      const teams = items
        .map((it) => {
          const id = String(it.id ?? '').trim();
          const name = String(it.displayName ?? it.name ?? '').trim();
          if (!id || !name) return null;
          const sportRaw = String(it.sport ?? 'soccer').toLowerCase();
          const sport: SportKey = VALID_SPORTS.has(sportRaw) ? (sportRaw as SportKey) : 'soccer';
          const league = String(it.league ?? '').trim().toLowerCase() || (sport === 'soccer' ? 'tur.1' : '');
          if (!league) return null;
          const fallback = hashColorsFromName(name);
          const primaryColor = sanitizeHex(it.color, fallback.primary);
          let secondaryColor = sanitizeHex(it.alternateColor, fallback.secondary);
          if (secondaryColor.toLowerCase() === primaryColor.toLowerCase()) {
            secondaryColor = '#F8FAFC';
          }
          const leagueCfg = LEAGUE_LOOKUP.get(`${sport}:${league}`);
          const leagueName =
            leagueCfg?.name ??
            translateLeagueDisplayName(String(it.leagueDisplayName ?? league), league);

          return {
            id,
            name: cleanTeamDisplayName(name, name),
            shortName: cleanTeamDisplayName(it.shortDisplayName ?? name, name),
            abbreviation: buildAbbreviation(name, it.abbreviation),
            sport,
            league,
            leagueName,
            primaryColor,
            secondaryColor,
            logo: extractTeamLogo(it, sport, id),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .slice(0, 12);

      const payload = { teams };
      teamSearchCache.set(cacheKey, { data: payload, expiresAt: now + TEAM_CACHE_TTL_MS });
      res.json(payload);
    } catch {
      res.status(502).json({ error: 'Takım araması şu anda yapılamıyor.', teams: [] });
    }
  });

  app.get('/api/teams/:sport/:league/:teamId/schedule', async (req: Request, res: Response) => {
    const sportRaw = String(req.params.sport ?? 'soccer').toLowerCase();
    const league = String(req.params.league ?? '').toLowerCase();
    const teamId = String(req.params.teamId ?? '').replace(/[^a-zA-Z0-9._-]/g, '');

    if (
      !VALID_SPORTS.has(sportRaw) ||
      !/^[a-z0-9._-]{2,45}$/i.test(league) ||
      league.includes('..') ||
      !/^[0-9a-z_-]{1,24}$/i.test(teamId)
    ) {
      res.status(400).json({ error: 'Geçersiz takım parametresi.' });
      return;
    }

    const sport = sportRaw as SportKey;
    const cacheKey = `${sport}:${league}:${teamId}`;
    const now = Date.now();
    const cached = teamScheduleCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      res.json(cached.data);
      return;
    }

    try {
      const scheduleUrl = `https://site.api.espn.com/apis/site/v2/sports/${sport}/${league}/teams/${teamId}/schedule`;
      const rosterUrl = `https://site.api.espn.com/apis/site/v2/sports/${sport}/${league}/teams/${teamId}/roster`;
      const standingsUrl = `https://site.api.espn.com/apis/v2/sports/${sport}/${league}/standings`;
      const newsUrl = `https://site.api.espn.com/apis/site/v2/sports/${sport}/${league}/news?team=${encodeURIComponent(teamId)}&limit=8`;

      const [scheduleRes, rosterRes, standingsRes, newsRes] = await Promise.allSettled([
        fetchJsonWithTimeout(scheduleUrl, 8000),
        fetchJsonWithTimeout(rosterUrl, 6000),
        fetchJsonWithTimeout(standingsUrl, 6500),
        fetchJsonWithTimeout(newsUrl, 5500),
      ]);

      if (scheduleRes.status !== 'fulfilled') {
        throw scheduleRes.reason;
      }

      const json = scheduleRes.value;
      const teamObj = (json.team ?? {}) as Record<string, unknown>;
      const tName = cleanTeamDisplayName(teamObj.displayName ?? teamObj.name, 'Takım');
      const fallback = hashColorsFromName(tName);
      const primaryColor = sanitizeHex(teamObj.color, fallback.primary);
      let secondaryColor = sanitizeHex(teamObj.alternateColor, fallback.secondary);
      if (secondaryColor.toLowerCase() === primaryColor.toLowerCase()) {
        secondaryColor = '#F8FAFC';
      }

      const leagueCfg = LEAGUE_LOOKUP.get(`${sport}:${league}`);
      const leagueName =
        leagueCfg?.name ??
        translateLeagueDisplayName(String(((json.season ?? {}) as Record<string, unknown>).displayName ?? league), league);

      const eventsRaw = Array.isArray(json.events)
        ? (json.events as Record<string, unknown>[])
        : [];

      const previousMatches: Array<Record<string, unknown>> = [];
      const upcomingMatches: Array<Record<string, unknown>> = [];

      for (const ev of eventsRaw) {
        const comps = Array.isArray(ev.competitions)
          ? (ev.competitions as Record<string, unknown>[])
          : [];
        const comp = comps[0] ?? {};
        const competitors = Array.isArray(comp.competitors)
          ? (comp.competitors as Record<string, unknown>[])
          : [];
        const home = competitors.find((c) => c.homeAway === 'home') ?? competitors[0];
        const away = competitors.find((c) => c.homeAway === 'away') ?? competitors[1];
        if (!home || !away) continue;

        const homeTeam = (home.team ?? {}) as Record<string, unknown>;
        const awayTeam = (away.team ?? {}) as Record<string, unknown>;
        const hName = cleanTeamDisplayName(homeTeam.displayName ?? homeTeam.name, 'Ev Sahibi');
        const aName = cleanTeamDisplayName(awayTeam.displayName ?? awayTeam.name, 'Deplasman');
        const hColor = sanitizeHex(homeTeam.color, hashColorsFromName(hName).primary);
        const aColor = sanitizeHex(awayTeam.color, hashColorsFromName(aName).primary);

        const statusObj = ((comp.status ?? {}) as Record<string, unknown>);
        const statusType = ((statusObj.type ?? {}) as Record<string, unknown>);
        const stateRaw = String(statusType.state ?? 'pre');
        const state: 'pre' | 'in' | 'post' =
          stateRaw === 'in' || stateRaw === 'post' ? stateRaw : 'pre';

        const parseScore = (val: unknown): string | null => {
          if (val === undefined || val === null) return null;
          if (typeof val === 'object') {
            const obj = val as Record<string, unknown>;
            const s = obj.displayValue ?? obj.value;
            return s !== undefined && s !== null ? String(s) : null;
          }
          return String(val);
        };

        const hScore = parseScore(home.score);
        const aScore = parseScore(away.score);
        const isHome = String(homeTeam.id ?? '') === teamId;

        let result: 'W' | 'D' | 'L' | undefined;
        if (state === 'post' && hScore !== null && aScore !== null) {
          const hn = parseFloat(hScore);
          const an = parseFloat(aScore);
          if (Number.isFinite(hn) && Number.isFinite(an)) {
            if (hn === an) result = 'D';
            else if ((isHome && hn > an) || (!isHome && an > hn)) result = 'W';
            else result = 'L';
          }
        }

        const evSeason = (ev.league ?? {}) as Record<string, unknown>;
        const matchLeagueName = translateLeagueDisplayName(
          String(evSeason.name ?? leagueName),
          String(evSeason.slug ?? league)
        );

        const row = {
          id: String(ev.id ?? ''),
          date: String(ev.date ?? ''),
          leagueName: matchLeagueName,
          homeName: hName,
          awayName: aName,
          homeAbbr: buildAbbreviation(hName, homeTeam.abbreviation),
          awayAbbr: buildAbbreviation(aName, awayTeam.abbreviation),
          homeColor: hColor,
          awayColor: aColor,
          homeLogo: extractTeamLogo(homeTeam, sport),
          awayLogo: extractTeamLogo(awayTeam, sport),
          homeScore: state === 'pre' ? null : hScore,
          awayScore: state === 'pre' ? null : aScore,
          state,
          statusText: state === 'post' ? 'MS' : state === 'in' ? 'Canlı' : 'Planlı',
          isHome,
          result,
        };

        if (state === 'post') previousMatches.push(row);
        else upcomingMatches.push(row);
      }

      previousMatches.sort((a, b) => String(b.date).localeCompare(String(a.date)));
      upcomingMatches.sort((a, b) => String(a.date).localeCompare(String(b.date)));

      // Extract squad, coach, and formation if available
      let coachName: string | undefined;
      let formation: string | undefined;
      const squad: Array<{ id: string; name: string; jersey: string; position: string; age?: number }> = [];

      if (rosterRes.status === 'fulfilled') {
        const rJson = rosterRes.value;
        const coaches = Array.isArray(rJson.coach) ? (rJson.coach as Record<string, unknown>[]) : [];
        if (coaches.length > 0) {
          const c = coaches[0];
          const cName = String(c.displayName ?? `${c.firstName ?? ''} ${c.lastName ?? ''}`).trim();
          if (cName) coachName = cName;
        }
        const rTeam = (rJson.team ?? {}) as Record<string, unknown>;
        if (typeof rTeam.formation === 'string' && rTeam.formation.trim()) {
          formation = rTeam.formation.trim();
        }
        const posTranslate = (p: string): string => {
          const low = p.toLowerCase();
          if (low.includes('goalkeeper') || low === 'gk' || low === 'g') return 'Kaleci';
          if (low.includes('defender') || low === 'df' || low === 'd') return 'Defans';
          if (low.includes('midfield') || low === 'mf' || low === 'm') return 'Orta Saha';
          if (low.includes('forward') || low.includes('striker') || low === 'fw' || low === 'f') return 'Forvet';
          if (low.includes('guard')) return 'Guard';
          if (low.includes('center')) return 'Pivot';
          return p || 'Oyuncu';
        };
        const athletesRaw = Array.isArray(rJson.athletes) ? (rJson.athletes as Record<string, unknown>[]) : [];
        for (const item of athletesRaw) {
          const nested = Array.isArray(item.items) ? (item.items as Record<string, unknown>[]) : null;
          const groupPos = String(item.position ?? '');
          const list = nested ?? [item];
          for (const a of list) {
            const pName = String(a.displayName ?? a.fullName ?? a.shortName ?? '').trim();
            if (!pName) continue;
            const posObj = (a.position ?? {}) as Record<string, unknown>;
            const rawPos = String(posObj.displayName ?? posObj.name ?? posObj.abbreviation ?? groupPos);
            const ageVal = typeof a.age === 'number' && Number.isFinite(a.age) ? Math.round(a.age) : undefined;
            squad.push({
              id: String(a.id ?? pName),
              name: pName,
              jersey: a.jersey !== undefined ? String(a.jersey) : '-',
              position: posTranslate(rawPos),
              age: ageVal,
            });
          }
        }
      }

      if (!coachName && Array.isArray(teamObj.coaches) && teamObj.coaches.length > 0) {
        const c = teamObj.coaches[0] as Record<string, unknown>;
        const cName = String(c.displayName ?? `${c.firstName ?? ''} ${c.lastName ?? ''}`).trim();
        if (cName) coachName = cName;
      }

      // Extract standings table, team rank, and points per game (PPG)
      let standings: Array<Record<string, unknown>> = [];
      let leagueRank: number | undefined;
      let pointsPerGame: number | undefined;

      if (standingsRes.status === 'fulfilled') {
        const sJson = standingsRes.value;
        const children = Array.isArray(sJson.children) ? (sJson.children as Record<string, unknown>[]) : [];
        const rawGroups = children.length > 0 ? children : [sJson];
        for (const g of rawGroups) {
          const stObj = (g.standings ?? {}) as Record<string, unknown>;
          const entriesRaw = Array.isArray(stObj.entries) ? (stObj.entries as Record<string, unknown>[]) : [];
          const mapped = entriesRaw.map((entry, idx) => {
            const tm = (entry.team ?? {}) as Record<string, unknown>;
            const tmName = cleanTeamDisplayName(tm.displayName ?? tm.name, `Takım ${idx + 1}`);
            const fb = hashColorsFromName(tmName);
            const pc = sanitizeHex(tm.color, fb.primary);
            let sc = sanitizeHex(tm.alternateColor, fb.secondary);
            if (sc.toLowerCase() === pc.toLowerCase()) sc = '#F8FAFC';
            const statsArr = Array.isArray(entry.stats) ? (entry.stats as Record<string, unknown>[]) : [];
            const getNum = (statName: string, def = 0): number => {
              const found = statsArr.find((st) => String(st.name ?? '').toLowerCase() === statName.toLowerCase());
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
            const note = (entry.note ?? {}) as Record<string, unknown>;
            return {
              rank: rawRank > 0 ? Math.round(rawRank) : idx + 1,
              teamId: String(tm.id ?? tmName),
              teamName: tmName,
              abbreviation: buildAbbreviation(String(tm.shortDisplayName ?? tmName), tm.abbreviation),
              primaryColor: pc,
              secondaryColor: sc,
              logo: extractTeamLogo(tm, sport),
              played,
              wins,
              draws,
              losses,
              goalsFor,
              goalsAgainst,
              goalDiff,
              points,
              noteColor: note.color ? sanitizeHex(note.color, '#64748B') : undefined,
              noteLabel: note.description ? translateStandingNote(String(note.description)) : undefined,
            };
          });
          mapped.sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : b.points - a.points));
          const foundTeam = mapped.find(
            (e) => e.teamId === teamId || e.teamName.toLowerCase() === tName.toLowerCase()
          );
          if (foundTeam) {
            standings = mapped;
            leagueRank = foundTeam.rank;
            if (foundTeam.played > 0) {
              pointsPerGame = Math.round((foundTeam.points / foundTeam.played) * 100) / 100;
            }
            break;
          }
          if (standings.length === 0 && mapped.length > 0) {
            standings = mapped;
          }
        }
      }

      // Fallback PPG from recent completed matches if standings unavailable
      if (pointsPerGame === undefined && previousMatches.length > 0) {
        let pts = 0;
        for (const m of previousMatches) {
          if (m.result === 'W') pts += 3;
          else if (m.result === 'D') pts += 1;
        }
        pointsPerGame = Math.round((pts / previousMatches.length) * 100) / 100;
      }

      // Default tactical formation estimate when upstream does not provide one for soccer
      if (!formation && sport === 'soccer') {
        const defs = squad.filter((p) => p.position === 'Defans').length;
        const mids = squad.filter((p) => p.position === 'Orta Saha').length;
        const fwds = squad.filter((p) => p.position === 'Forvet').length;
        if (defs >= 3 && mids >= 3 && fwds >= 1) {
          formation = fwds >= 3 ? '4-3-3' : defs >= 5 ? '3-4-2-1' : '4-2-3-1';
        }
      }

      // Extract real team news when available
      const news: Array<{ id: string; title: string; summary: string; dateLabel: string; source: string }> = [];
      if (newsRes.status === 'fulfilled') {
        const articles = Array.isArray(newsRes.value.articles)
          ? (newsRes.value.articles as Record<string, unknown>[])
          : [];
        for (const a of articles.slice(0, 6)) {
          const title = String(a.headline ?? a.title ?? '').trim();
          const summary = String(a.description ?? '').trim();
          if (!title) continue;
          const pub = a.published ? String(a.published) : '';
          let dateLabel = 'Güncel';
          if (pub) {
            try {
              dateLabel = new Date(pub).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
            } catch {
              dateLabel = 'Güncel';
            }
          }
          news.push({
            id: String(a.dataSourceIdentifier ?? a.id ?? title).slice(0, 48),
            title,
            summary: summary || 'Takım gündeminden güncel gelişme.',
            dateLabel,
            source: 'Spor Basını',
          });
        }
      }

      const payload = {
        team: {
          id: teamId,
          name: tName,
          shortName: cleanTeamDisplayName(teamObj.shortDisplayName ?? tName, tName),
          abbreviation: buildAbbreviation(tName, teamObj.abbreviation),
          sport,
          league,
          leagueName,
          primaryColor,
          secondaryColor,
          logo: extractTeamLogo(teamObj, sport, teamId),
        },
        recordSummary: teamObj.recordSummary ? String(teamObj.recordSummary) : undefined,
        standingSummary: teamObj.standingSummary ? String(teamObj.standingSummary) : undefined,
        coachName,
        formation,
        pointsPerGame,
        leagueRank,
        standings: standings.slice(0, 24),
        squad: squad.slice(0, 40),
        news,
        previousMatches: previousMatches.slice(0, 12),
        upcomingMatches: upcomingMatches.slice(0, 12),
      };

      teamScheduleCache.set(cacheKey, { data: payload, expiresAt: now + TEAM_CACHE_TTL_MS });
      res.json(payload);
    } catch {
      res.status(502).json({ error: 'Takım bilgileri şu anda alınamadı.' });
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

      const cityName = venueAddr.city ? String(venueAddr.city) : undefined;
      const weather = cityName ? await fetchLiveWeatherForCity(cityName) : null;
      const injuries = extractMatchInjuries(json.injuries, homeId, awayId);
      const homeTeamName = String(((homeHeader?.team ?? {}) as Record<string, unknown>).shortDisplayName ?? 'Ev Sahibi');
      const awayTeamName = String(((awayHeader?.team ?? {}) as Record<string, unknown>).shortDisplayName ?? 'Deplasman');
      const managers = extractMatchManagers(
        homeRosterEntry,
        awayRosterEntry,
        homeTeamName,
        awayTeamName
      );

      const payload = {
        id: eventId,
        sport: leagueCfg.sport,
        leagueSlug: leagueCfg.slug,
        venue: venueObj.fullName ? String(venueObj.fullName) : undefined,
        city: cityName,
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
        weather,
        injuries,
        managers,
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
              logo: extractTeamLogo(team, sport),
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
  app.post('/api/ad-inquiry', adInquiryLimiter, (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = stripControlChars(String(body.name ?? '')).trim().slice(0, 100);
    const email = stripControlChars(String(body.email ?? '')).trim().slice(0, 140);
    const placement = stripControlChars(String(body.placement ?? 'sidebar')).trim().slice(0, 60);
    const message = stripControlChars(String(body.message ?? '')).trim().slice(0, 1000);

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

  // ---- Match Enrichment Helpers (Weather, Injuries, Managers) ----
  interface LiveWeatherPayload {
    tempC: number;
    conditionTr: string;
    windKmh?: number;
    humidityPct?: number;
    source: 'live' | 'unavailable';
  }

  const weatherCache = new Map<string, CacheEntry<LiveWeatherPayload | null>>();
  const WEATHER_TTL_MS = 20 * 60 * 1000;

  function translateWmoCodeTr(code: number): string {
    if (code === 0) return 'Açık';
    if (code === 1 || code === 2) return 'Az Bulutlu';
    if (code === 3) return 'Kapalı';
    if (code === 45 || code === 48) return 'Sisli';
    if (code >= 51 && code <= 57) return 'Çiseleme';
    if (code >= 61 && code <= 67) return 'Yağmurlu';
    if (code >= 71 && code <= 77) return 'Karlı';
    if (code >= 80 && code <= 82) return 'Sağanak Yağışlı';
    if (code >= 85 && code <= 86) return 'Kar Sağanaklı';
    if (code >= 95) return 'Fırtınalı';
    return 'Parçalı Bulutlu';
  }

  async function fetchLiveWeatherForCity(city: string): Promise<LiveWeatherPayload | null> {
    const key = city.trim().toLowerCase();
    if (!key || key.length < 2) return null;
    const now = Date.now();
    const cached = weatherCache.get(key);
    if (cached && cached.expiresAt > now) {
      return cached.data;
    }

    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=tr&format=json`;
      const geo = (await fetchJsonWithTimeout(geoUrl, 3000)) as {
        results?: Array<{ latitude?: number; longitude?: number }>;
      };
      const first = geo.results?.[0];
      if (typeof first?.latitude !== 'number' || typeof first?.longitude !== 'number') {
        weatherCache.set(key, { data: null, expiresAt: now + WEATHER_TTL_MS });
        return null;
      }

      const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${first.latitude}&longitude=${first.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`;
      const wx = (await fetchJsonWithTimeout(wxUrl, 3000)) as {
        current?: {
          temperature_2m?: number;
          relative_humidity_2m?: number;
          weather_code?: number;
          wind_speed_10m?: number;
        };
      };
      const cur = wx.current;
      if (typeof cur?.temperature_2m !== 'number') {
        weatherCache.set(key, { data: null, expiresAt: now + WEATHER_TTL_MS });
        return null;
      }

      const payload: LiveWeatherPayload = {
        tempC: Math.round(cur.temperature_2m),
        conditionTr: translateWmoCodeTr(Number(cur.weather_code ?? 2)),
        windKmh: typeof cur.wind_speed_10m === 'number' ? Math.round(cur.wind_speed_10m) : undefined,
        humidityPct: typeof cur.relative_humidity_2m === 'number' ? Math.round(cur.relative_humidity_2m) : undefined,
        source: 'live',
      };
      weatherCache.set(key, { data: payload, expiresAt: now + WEATHER_TTL_MS });
      return payload;
    } catch {
      weatherCache.set(key, { data: null, expiresAt: now + 5 * 60 * 1000 });
      return null;
    }
  }

  function translateInjuryStatusTr(raw: string): string {
    const s = raw.toLowerCase();
    if (s.includes('out') || s.includes('injured')) return 'Sakat / Yok';
    if (s.includes('suspend')) return 'Cezalı';
    if (s.includes('question') || s.includes('doubt')) return 'Şüpheli';
    if (s.includes('probable')) return 'Oynayabilir';
    if (s.includes('day-to-day')) return 'Durumu Belirsiz';
    return raw || 'Sakatlık';
  }

  function extractMatchInjuries(
    rawInjuries: unknown,
    homeId: string,
    awayId: string
  ): Array<{ player: string; teamSide: 'home' | 'away'; status: string; detail: string }> {
    if (!Array.isArray(rawInjuries)) return [];
    const out: Array<{ player: string; teamSide: 'home' | 'away'; status: string; detail: string }> = [];

    for (const group of rawInjuries) {
      const g = (group ?? {}) as Record<string, unknown>;
      const teamObj = (g.team ?? {}) as Record<string, unknown>;
      const tId = String(teamObj.id ?? '');
      const side: 'home' | 'away' = tId && tId === awayId ? 'away' : tId && tId === homeId ? 'home' : 'home';
      const list = Array.isArray(g.injuries) ? (g.injuries as Record<string, unknown>[]) : [];

      for (const item of list.slice(0, 8)) {
        const athlete = (item.athlete ?? {}) as Record<string, unknown>;
        const player = String(athlete.displayName ?? athlete.shortName ?? '').trim();
        if (!player) continue;
        const detailsObj = (item.details ?? {}) as Record<string, unknown>;
        const detail = String(
          detailsObj.detail ??
            detailsObj.type ??
            item.shortComment ??
            item.longComment ??
            'Sağlık raporu bekleniyor'
        )
          .trim()
          .slice(0, 120);
        out.push({
          player,
          teamSide: side,
          status: translateInjuryStatusTr(String(item.status ?? '')),
          detail,
        });
      }
    }

    return out.slice(0, 16);
  }

  function extractCoachName(rosterEntry: Record<string, unknown> | undefined): string {
    if (!rosterEntry) return '';
    const direct = rosterEntry.coach;
    if (Array.isArray(direct) && direct.length > 0) {
      const first = (direct[0] ?? {}) as Record<string, unknown>;
      return String(first.displayName ?? first.name ?? '').trim();
    }
    if (direct && typeof direct === 'object') {
      const obj = direct as Record<string, unknown>;
      return String(obj.displayName ?? obj.name ?? '').trim();
    }
    const coaches = rosterEntry.coaches;
    if (Array.isArray(coaches) && coaches.length > 0) {
      const first = (coaches[0] ?? {}) as Record<string, unknown>;
      return String(first.displayName ?? first.name ?? '').trim();
    }
    return '';
  }

  function extractMatchManagers(
    homeRosterEntry: Record<string, unknown> | undefined,
    awayRosterEntry: Record<string, unknown> | undefined,
    homeTeamName: string,
    awayTeamName: string
  ): Array<{
    teamSide: 'home' | 'away';
    teamName: string;
    coachName: string;
    recentlyChanged: boolean;
    noteTr: string;
  }> {
    const list: Array<{
      teamSide: 'home' | 'away';
      teamName: string;
      coachName: string;
      recentlyChanged: boolean;
      noteTr: string;
    }> = [];

    const homeCoach = extractCoachName(homeRosterEntry);
    const awayCoach = extractCoachName(awayRosterEntry);

    list.push({
      teamSide: 'home',
      teamName: homeTeamName,
      coachName: homeCoach || 'Kadro bilgisiyle açıklanır',
      recentlyChanged: false,
      noteTr: homeCoach
        ? 'Mevcut teknik direktör görevde, yakın zamanda değişiklik bildirilmedi.'
        : 'Resmi teknik heyet bildirimi henüz paylaşılmadı.',
    });
    list.push({
      teamSide: 'away',
      teamName: awayTeamName,
      coachName: awayCoach || 'Kadro bilgisiyle açıklanır',
      recentlyChanged: false,
      noteTr: awayCoach
        ? 'Mevcut teknik direktör görevde, yakın zamanda değişiklik bildirilmedi.'
        : 'Resmi teknik heyet bildirimi henüz paylaşılmadı.',
    });

    return list;
  }

  // ---- Server-side Profanity Filter & Persistent Community Store ----
  const SERVER_BLOCKED_TERMS = [
    'amk', 'aq', 'oç', 'oc', 'orospu', 'piç', 'pic', 'siktir', 'sikim', 'sikik', 'sikeyim',
    'yarrak', 'yarak', 'götveren', 'gotveren', 'göt', 'pezevenk', 'kahpe', 'ibne',
    'şerefsiz', 'serefsiz', 'puşt', 'pust', 'bok', 'mal', 'salak', 'gerizekalı',
    'gerizekali', 'aptal', 'fuck', 'shit', 'bitch', 'asshole', 'bastard',
  ];

  function escapeRegexServer(s: string): string {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function filterServerProfanity(raw: string): { cleanText: string; wasFiltered: boolean } {
    let cleanText = raw;
    let wasFiltered = false;
    for (const term of SERVER_BLOCKED_TERMS) {
      const pattern = new RegExp(
        `(^|[^a-zA-ZçğıöşüÇĞİÖŞÜ0-9])${escapeRegexServer(term)}(?=$|[^a-zA-ZçğıöşüÇĞİÖŞÜ0-9])`,
        'gi'
      );
      cleanText = cleanText.replace(pattern, (_m, prefix: string) => {
        wasFiltered = true;
        return `${prefix}${'*'.repeat(Math.max(3, term.length))}`;
      });
    }
    return { cleanText, wasFiltered };
  }

  interface StoredChatMessage {
    id: string;
    matchId: string;
    userId: string;
    username: string;
    color: string;
    text: string;
    createdAt: string;
    isPremium?: boolean;
    filtered?: boolean;
  }

  interface StoredForumPost {
    id: string;
    matchId: string;
    userId: string;
    username: string;
    color: string;
    prediction: 'MS 1' | 'MS X' | 'MS 2' | '2.5 Üst' | '2.5 Alt' | 'KG Var' | 'Diğer';
    scoreGuess?: string;
    comment: string;
    createdAt: string;
    isPremium?: boolean;
    likes: number;
  }

  interface StoredLoyaltyUser {
    userId: string;
    username: string;
    color: string;
    loyaltyPoints: number;
    chatCount: number;
    forumCount: number;
  }

  type StoredArenaPick =
    | 'MS 1' | 'MS X' | 'MS 2'
    | '1X' | '12' | 'X2'
    | 'İY 1' | 'İY X' | 'İY 2'
    | '1.5 Alt' | '1.5 Üst' | '2.5 Alt' | '2.5 Üst' | '3.5 Alt' | '3.5 Üst'
    | 'KG Var' | 'KG Yok'
    | '1/1' | '1/X' | '1/2' | 'X/1' | 'X/X' | 'X/2' | '2/1' | '2/X' | '2/2'
    | '0-1 Gol' | '2-3 Gol' | '4-5 Gol' | '6+ Gol'
    | 'H1 (-1)' | 'HX (-1)' | 'H2 (+1)';

  interface StoredArenaLeg {
    matchId: string;
    leagueName: string;
    homeName: string;
    awayName: string;
    pick: StoredArenaPick;
    odds: number;
    status: 'pending' | 'won' | 'lost';
    finalScore?: string;
  }

  interface StoredArenaCoupon {
    id: string;
    userId: string;
    username: string;
    color: string;
    title?: string;
    note?: string;
    legs: StoredArenaLeg[];
    totalOdds: number;
    status: 'pending' | 'won' | 'lost';
    pointsAwarded: number;
    createdAt: string;
    settledAt?: string;
  }

  interface StoredArenaUser {
    userId: string;
    username: string;
    color: string;
    arenaPoints: number;
    totalCoupons: number;
    wonCoupons: number;
    lostCoupons: number;
    wonMatches: number;
    lostMatches: number;
  }

  interface CommunityStore {
    chat: Record<string, StoredChatMessage[]>;
    forum: Record<string, StoredForumPost[]>;
    users: Record<string, StoredLoyaltyUser>;
    arenaCoupons: StoredArenaCoupon[];
    arenaUsers: Record<string, StoredArenaUser>;
    avatars: Record<string, string>;
  }

  const COMMUNITY_DATA_DIR = path.resolve(__dirname, 'data');
  const COMMUNITY_FILE = path.join(COMMUNITY_DATA_DIR, 'community.json');

  function hasValidImageMagicBytes(mime: string, buf: Buffer): boolean {
    if (buf.length < 12) return false;
    if (mime === 'image/jpeg') {
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    }
    if (mime === 'image/png') {
      return (
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      );
    }
    if (mime === 'image/webp') {
      return (
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    }
    return false;
  }

  function sanitizeAvatarDataUrl(raw: unknown): string | undefined {
    if (typeof raw !== 'string') return undefined;
    const trimmed = raw.trim();
    if (trimmed.length > 250_000) return undefined;
    const match = trimmed.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) return undefined;
    try {
      const buf = Buffer.from(match[2], 'base64');
      if (buf.length === 0 || buf.length > 185_000) return undefined;
      if (!hasValidImageMagicBytes(match[1], buf)) return undefined;
    } catch {
      return undefined;
    }
    return trimmed;
  }

  function loadCommunityStore(): CommunityStore {
    try {
      if (fs.existsSync(COMMUNITY_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(COMMUNITY_FILE, 'utf8')) as Partial<CommunityStore>;
        if (parsed && typeof parsed === 'object') {
          return {
            chat: parsed.chat && typeof parsed.chat === 'object' ? parsed.chat : {},
            forum: parsed.forum && typeof parsed.forum === 'object' ? parsed.forum : {},
            users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
            arenaCoupons: Array.isArray(parsed.arenaCoupons) ? parsed.arenaCoupons : [],
            arenaUsers: parsed.arenaUsers && typeof parsed.arenaUsers === 'object' ? parsed.arenaUsers : {},
            avatars: parsed.avatars && typeof parsed.avatars === 'object' ? parsed.avatars : {},
          };
        }
      }
    } catch {
      // fall through to fresh store
    }
    return {
      chat: {},
      forum: {},
      users: {},
      arenaCoupons: [],
      arenaUsers: {},
      avatars: {},
    };
  }

  function saveCommunityStore(store: CommunityStore): void {
    try {
      if (!fs.existsSync(COMMUNITY_DATA_DIR)) {
        fs.mkdirSync(COMMUNITY_DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(COMMUNITY_FILE, JSON.stringify(store, null, 2), 'utf8');
    } catch {
      // ignore disk write errors in read-only environments
    }
  }

  const communityStore: CommunityStore = loadCommunityStore();

  function getSortedArenaLeaderboard() {
    // Reconcile pending count cleanly from stored coupons
    const pendingByUser = new Map<string, number>();
    for (const c of communityStore.arenaCoupons) {
      if (c.status === 'pending') {
        pendingByUser.set(c.userId, (pendingByUser.get(c.userId) ?? 0) + 1);
      }
    }
    const rows = Object.values(communityStore.arenaUsers).sort((a, b) => {
      if (b.arenaPoints !== a.arenaPoints) return b.arenaPoints - a.arenaPoints;
      if (b.wonCoupons !== a.wonCoupons) return b.wonCoupons - a.wonCoupons;
      if (b.wonMatches !== a.wonMatches) return b.wonMatches - a.wonMatches;
      return a.lostMatches - b.lostMatches;
    });
    return rows.map((row, idx) => ({
      rank: idx + 1,
      userId: row.userId,
      username: row.username,
      color: row.color || '#DC2626',
      avatarDataUrl: communityStore.avatars[row.userId],
      arenaPoints: row.arenaPoints,
      totalCoupons: row.totalCoupons,
      wonCoupons: row.wonCoupons,
      lostCoupons: row.lostCoupons,
      pendingCoupons: pendingByUser.get(row.userId) ?? 0,
      wonMatches: row.wonMatches,
      lostMatches: row.lostMatches,
      isPremium: idx < 3 && row.arenaPoints > 0,
    }));
  }

  function getSortedLeaderboard() {
    const arenaPremiumIds = new Set(
      getSortedArenaLeaderboard()
        .filter((e) => e.isPremium)
        .map((e) => e.userId)
    );
    const rows = Object.values(communityStore.users).sort((a, b) => {
      if (b.loyaltyPoints !== a.loyaltyPoints) return b.loyaltyPoints - a.loyaltyPoints;
      return b.forumCount + b.chatCount - (a.forumCount + a.chatCount);
    });
    return rows.map((row, idx) => ({
      rank: idx + 1,
      userId: row.userId,
      username: row.username,
      color: row.color || '#DC2626',
      avatarDataUrl: communityStore.avatars[row.userId],
      loyaltyPoints: row.loyaltyPoints,
      chatCount: row.chatCount,
      forumCount: row.forumCount,
      isPremium: (idx < 3 && row.loyaltyPoints > 0) || arenaPremiumIds.has(row.userId),
    }));
  }

  function getPremiumUserIds(): Set<string> {
    const ids = new Set<string>();
    const loyaltyTop = Object.values(communityStore.users)
      .sort((a, b) => b.loyaltyPoints - a.loyaltyPoints)
      .slice(0, 3)
      .filter((e) => e.loyaltyPoints > 0);
    for (const u of loyaltyTop) ids.add(u.userId);
    const arenaTop = getSortedArenaLeaderboard().filter((e) => e.isPremium);
    for (const u of arenaTop) ids.add(u.userId);
    return ids;
  }

  function awardLoyaltyPoints(
    userId: string,
    username: string,
    color: string,
    kind: 'chat' | 'forum',
    delta: number
  ): { points: number; isPremium: boolean } {
    const existing = communityStore.users[userId] ?? {
      userId,
      username,
      color,
      loyaltyPoints: 0,
      chatCount: 0,
      forumCount: 0,
    };
    existing.username = username;
    if (color) existing.color = color;
    existing.loyaltyPoints += delta;
    if (kind === 'chat') existing.chatCount += 1;
    else existing.forumCount += 1;
    communityStore.users[userId] = existing;
    saveCommunityStore(communityStore);
    const premiumIds = getPremiumUserIds();
    return { points: existing.loyaltyPoints, isPremium: premiumIds.has(userId) };
  }

  app.get('/api/community/leaderboard', (_req: Request, res: Response) => {
    res.json({ entries: getSortedLeaderboard() });
  });

  app.get('/api/community/chat/:matchId', (req: Request, res: Response) => {
    const matchId = String(req.params.matchId ?? '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 64);
    if (!matchId) {
      res.status(400).json({ error: 'Geçersiz maç kimliği.' });
      return;
    }
    const premiumIds = getPremiumUserIds();
    const messages = (communityStore.chat[matchId] ?? []).map((m) => ({
      ...m,
      avatarDataUrl: communityStore.avatars[m.userId],
      isPremium: premiumIds.has(m.userId),
    }));
    res.json({ messages });
  });

  // Anti-spam tracker for live chat (per userId)
  const chatSpamTracker = new Map<
    string,
    { lastAt: number; lastText: string; recentTimestamps: number[] }
  >();

  const forumLikeDedup = new Set<string>();

  app.post('/api/community/chat/:matchId', chatIpLimiter, requireFirebaseAuth, (req: AuthedRequest, res: Response) => {
    const matchId = String(req.params.matchId ?? '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 64);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const verifiedUid = req.authUser!.uid;
    const claimedUid = typeof body.userId === 'string' ? body.userId.trim() : '';
    if (claimedUid && claimedUid !== verifiedUid) {
      res.status(403).json({ error: 'Başka bir kullanıcı adına mesaj gönderemezsiniz.' });
      return;
    }
    const userId = verifiedUid;
    const username = stripControlChars(String(body.username ?? '')).trim().slice(0, 32);
    const color = sanitizeHex(body.color, '#DC2626');
    const rawText = stripControlChars(String(body.text ?? '')).trim().slice(0, 400);

    if (!isSafeObjectKey(matchId) || !isSafeObjectKey(userId) || username.length < 2 || rawText.length < 2) {
      res.status(400).json({ error: 'Lütfen en az 2 karakterlik anlamlı bir mesaj yazın.' });
      return;
    }

    // Reject single-character repetitive spam like "aaaaaaa" or "!!!!!!"
    const compactChars = rawText.replace(/\s+/g, '');
    if (compactChars.length >= 4 && /^(.)\1+$/u.test(compactChars)) {
      res.status(400).json({ error: 'Lütfen tekrarlı karakterlerden oluşan spam mesaj göndermeyin.' });
      return;
    }

    const now = Date.now();
    const tracker = chatSpamTracker.get(userId) ?? {
      lastAt: 0,
      lastText: '',
      recentTimestamps: [],
    };
    tracker.recentTimestamps = tracker.recentTimestamps.filter((ts) => now - ts < 60_000);

    const waitMs = 4_000 - (now - tracker.lastAt);
    if (tracker.lastAt > 0 && waitMs > 0) {
      const waitSec = Math.max(1, Math.ceil(waitMs / 1000));
      res.status(429).json({ error: `Spam koruması: Yeni mesaj göndermek için ${waitSec} saniye bekleyin.` });
      return;
    }

    const normalizedText = rawText.toLowerCase().replace(/\s+/g, ' ');
    if (tracker.lastText === normalizedText && now - tracker.lastAt < 20_000) {
      res.status(429).json({ error: 'Aynı mesajı art arda gönderemezsiniz.' });
      return;
    }

    if (tracker.recentTimestamps.length >= 8) {
      res.status(429).json({ error: 'Dakikada en fazla 8 mesaj gönderebilirsiniz. Lütfen biraz bekleyin.' });
      return;
    }

    tracker.lastAt = now;
    tracker.lastText = normalizedText;
    tracker.recentTimestamps.push(now);
    chatSpamTracker.set(userId, tracker);

    // Filter quietly without announcing it to users
    const { cleanText } = filterServerProfanity(rawText);
    const reward = awardLoyaltyPoints(userId, username, color, 'chat', 5);
    const message: StoredChatMessage = {
      id: `msg_${now}_${crypto.randomBytes(4).toString('hex')}`,
      matchId,
      userId,
      username,
      color,
      text: cleanText,
      createdAt: new Date().toISOString(),
      isPremium: reward.isPremium,
    };

    const list = communityStore.chat[matchId] ?? [];
    list.push(message);
    if (list.length > 100) list.splice(0, list.length - 100);
    communityStore.chat[matchId] = list;
    saveCommunityStore(communityStore);

    res.status(201).json({
      message,
      points: reward.points,
      isPremium: reward.isPremium,
    });
  });

  const VALID_FORUM_PREDS = new Set(['MS 1', 'MS X', 'MS 2', '2.5 Üst', '2.5 Alt', 'KG Var', 'Diğer']);

  app.get('/api/community/forum/:matchId', (req: Request, res: Response) => {
    const matchId = String(req.params.matchId ?? '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 64);
    if (!isSafeObjectKey(matchId)) {
      res.status(400).json({ error: 'Geçersiz maç kimliği.' });
      return;
    }
    const premiumIds = getPremiumUserIds();
    const posts = (communityStore.forum[matchId] ?? []).map((p) => ({
      ...p,
      avatarDataUrl: communityStore.avatars[p.userId],
      isPremium: premiumIds.has(p.userId),
    }));
    res.json({ posts });
  });

  app.post('/api/community/forum/:matchId', requireFirebaseAuth, forumLimiter, (req: AuthedRequest, res: Response) => {
    const matchId = String(req.params.matchId ?? '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 64);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const verifiedUid = req.authUser!.uid;
    const claimedUid = typeof body.userId === 'string' ? body.userId.trim() : '';
    if (claimedUid && claimedUid !== verifiedUid) {
      res.status(403).json({ error: 'Başka bir kullanıcı adına yorum paylaşamazsınız.' });
      return;
    }
    const userId = verifiedUid;
    const username = stripControlChars(String(body.username ?? '')).trim().slice(0, 32);
    const color = sanitizeHex(body.color, '#DC2626');
    const predRaw = String(body.prediction ?? 'MS 1').trim();
    const prediction = (VALID_FORUM_PREDS.has(predRaw) ? predRaw : 'Diğer') as StoredForumPost['prediction'];
    const scoreGuess = stripControlChars(String(body.scoreGuess ?? '')).trim().slice(0, 10);
    const rawComment = stripControlChars(String(body.comment ?? '')).trim().slice(0, 600);

    if (!isSafeObjectKey(matchId) || !isSafeObjectKey(userId) || username.length < 2 || rawComment.length < 3) {
      res.status(400).json({ error: 'Lütfen en az 3 karakterlik bir maç yorumu yazın.' });
      return;
    }

    const { cleanText, wasFiltered } = filterServerProfanity(rawComment);
    const reward = awardLoyaltyPoints(userId, username, color, 'forum', 10);
    const post: StoredForumPost = {
      id: `frm_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      matchId,
      userId,
      username,
      color,
      prediction,
      scoreGuess: scoreGuess || undefined,
      comment: cleanText,
      createdAt: new Date().toISOString(),
      isPremium: reward.isPremium,
      likes: 0,
    };

    const list = communityStore.forum[matchId] ?? [];
    list.unshift(post);
    if (list.length > 100) list.splice(100);
    communityStore.forum[matchId] = list;
    saveCommunityStore(communityStore);

    res.status(201).json({
      post,
      points: reward.points,
      filtered: wasFiltered,
      isPremium: reward.isPremium,
    });
  });

  app.post('/api/community/forum/:matchId/:postId/like', likeLimiter, async (req: AuthedRequest, res: Response) => {
    const matchId = String(req.params.matchId ?? '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 64);
    const postId = String(req.params.postId ?? '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 64);
    if (!isSafeObjectKey(matchId) || !isSafeObjectKey(postId)) {
      res.status(400).json({ error: 'Geçersiz istek parametresi.' });
      return;
    }
    const list = communityStore.forum[matchId] ?? [];
    const target = list.find((p) => p.id === postId);
    if (!target) {
      res.status(404).json({ error: 'Yorum bulunamadı.' });
      return;
    }
    const authHeader = String(req.headers.authorization ?? '');
    const match = authHeader.match(/^Bearer\s+([^\s]+)$/i);
    const verified = match ? await verifyFirebaseIdToken(match[1]) : null;
    const actor = verified ? `u:${verified.uid}` : `ip:${hashClientKey(getClientIp(req))}`;
    const dedupKey = `${matchId}:${postId}:${actor}`;
    if (forumLikeDedup.has(dedupKey)) {
      res.json({ likes: target.likes });
      return;
    }
    if (forumLikeDedup.size > 20_000) {
      forumLikeDedup.clear();
    }
    forumLikeDedup.add(dedupKey);
    target.likes += 1;
    saveCommunityStore(communityStore);
    res.json({ likes: target.likes });
  });

  // ---- Arena Public Coupons, Automatic Settlement & Tahmin Kralları Leaderboard ----
  const VALID_ARENA_PICKS = new Set<StoredArenaPick>([
    'MS 1', 'MS X', 'MS 2',
    '1X', '12', 'X2',
    'İY 1', 'İY X', 'İY 2',
    '1.5 Alt', '1.5 Üst', '2.5 Alt', '2.5 Üst', '3.5 Alt', '3.5 Üst',
    'KG Var', 'KG Yok',
    '1/1', '1/X', '1/2', 'X/1', 'X/X', 'X/2', '2/1', '2/X', '2/2',
    '0-1 Gol', '2-3 Gol', '4-5 Gol', '6+ Gol',
    'H1 (-1)', 'HX (-1)', 'H2 (+1)',
  ]);

  function evaluateArenaPickResult(
    pick: StoredArenaPick,
    homeScore: number,
    awayScore: number
  ): 'won' | 'lost' | 'pending' {
    const total = homeScore + awayScore;
    const diff = homeScore - awayScore;
    switch (pick) {
      case 'MS 1':
        return diff > 0 ? 'won' : 'lost';
      case 'MS X':
        return diff === 0 ? 'won' : 'lost';
      case 'MS 2':
        return diff < 0 ? 'won' : 'lost';
      case '1X':
        return diff >= 0 ? 'won' : 'lost';
      case '12':
        return diff !== 0 ? 'won' : 'lost';
      case 'X2':
        return diff <= 0 ? 'won' : 'lost';
      case '1.5 Alt':
        return total <= 1 ? 'won' : 'lost';
      case '1.5 Üst':
        return total >= 2 ? 'won' : 'lost';
      case '2.5 Alt':
        return total <= 2 ? 'won' : 'lost';
      case '2.5 Üst':
        return total >= 3 ? 'won' : 'lost';
      case '3.5 Alt':
        return total <= 3 ? 'won' : 'lost';
      case '3.5 Üst':
        return total >= 4 ? 'won' : 'lost';
      case 'KG Var':
        return homeScore > 0 && awayScore > 0 ? 'won' : 'lost';
      case 'KG Yok':
        return homeScore === 0 || awayScore === 0 ? 'won' : 'lost';
      case '0-1 Gol':
        return total <= 1 ? 'won' : 'lost';
      case '2-3 Gol':
        return total >= 2 && total <= 3 ? 'won' : 'lost';
      case '4-5 Gol':
        return total >= 4 && total <= 5 ? 'won' : 'lost';
      case '6+ Gol':
        return total >= 6 ? 'won' : 'lost';
      case 'H1 (-1)':
        return diff >= 2 ? 'won' : 'lost';
      case 'HX (-1)':
        return diff === 1 ? 'won' : 'lost';
      case 'H2 (+1)':
        return diff <= 0 ? 'won' : 'lost';
      default:
        // HT (İY) and HT/FT markets need half-time score from summary; keep pending safely
        return 'pending';
    }
  }

  function formatArenaCouponsWithAuthorStats() {
    const premiumIds = getPremiumUserIds();
    return communityStore.arenaCoupons.map((c) => {
      const stats = communityStore.arenaUsers[c.userId];
      return {
        ...c,
        avatarDataUrl: communityStore.avatars[c.userId],
        isPremium: premiumIds.has(c.userId),
        authorWonCoupons: stats?.wonCoupons ?? 0,
        authorLostCoupons: stats?.lostCoupons ?? 0,
        authorWonMatches: stats?.wonMatches ?? 0,
        authorLostMatches: stats?.lostMatches ?? 0,
      };
    });
  }

  function buildArenaUserProfileStats(userId: string) {
    const arenaList = getSortedArenaLeaderboard();
    const loyaltyList = getSortedLeaderboard();
    const arenaEntry = arenaList.find((e) => e.userId === userId);
    const loyaltyEntry = loyaltyList.find((e) => e.userId === userId);
    const premiumIds = getPremiumUserIds();
    const rawArena = communityStore.arenaUsers[userId];
    const rawLoyalty = communityStore.users[userId];

    return {
      userId,
      username: rawArena?.username ?? rawLoyalty?.username ?? '',
      color: rawArena?.color ?? rawLoyalty?.color ?? '#DC2626',
      avatarDataUrl: communityStore.avatars[userId],
      arenaPoints: arenaEntry?.arenaPoints ?? 0,
      loyaltyPoints: loyaltyEntry?.loyaltyPoints ?? 0,
      totalCoupons: arenaEntry?.totalCoupons ?? 0,
      wonCoupons: arenaEntry?.wonCoupons ?? 0,
      lostCoupons: arenaEntry?.lostCoupons ?? 0,
      pendingCoupons: arenaEntry?.pendingCoupons ?? 0,
      wonMatches: arenaEntry?.wonMatches ?? 0,
      lostMatches: arenaEntry?.lostMatches ?? 0,
      isPremium: premiumIds.has(userId),
      arenaRank: arenaEntry?.rank ?? null,
      loyaltyRank: loyaltyEntry?.rank ?? null,
    };
  }

  app.get('/api/arena/coupons', (_req: Request, res: Response) => {
    const leaderboard = getSortedArenaLeaderboard();
    const premiumIds = getPremiumUserIds();
    const coupons = formatArenaCouponsWithAuthorStats();
    res.json({
      coupons,
      leaderboard: leaderboard.map((e) => ({
        ...e,
        isPremium: premiumIds.has(e.userId),
      })),
    });
  });

  app.get('/api/arena/profile/:userId', (req: Request, res: Response) => {
    const userId = String(req.params.userId ?? '').trim().slice(0, 80);
    if (!userId) {
      res.status(400).json({ error: 'Geçersiz kullanıcı kimliği.' });
      return;
    }
    const stats = buildArenaUserProfileStats(userId);
    const userCoupons = formatArenaCouponsWithAuthorStats().filter((c) => c.userId === userId);
    res.json({ stats, coupons: userCoupons.slice(0, 20) });
  });

  app.post('/api/arena/coupons', requireFirebaseAuth, arenaCouponLimiter, (req: AuthedRequest, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const verifiedUid = req.authUser!.uid;
    const claimedUid = typeof body.userId === 'string' ? body.userId.trim() : '';
    if (claimedUid && claimedUid !== verifiedUid) {
      res.status(403).json({ error: 'Başka bir kullanıcı adına kupon paylaşamazsınız.' });
      return;
    }
    const userId = verifiedUid;
    const username = stripControlChars(String(body.username ?? '')).trim().slice(0, 32);
    const color = sanitizeHex(body.color, '#DC2626');
    const rawTitle = stripControlChars(String(body.title ?? '')).trim().slice(0, 80);
    const rawNote = stripControlChars(String(body.note ?? '')).trim().slice(0, 300);
    const rawLegs = Array.isArray(body.legs) ? body.legs : [];

    if (!isSafeObjectKey(userId) || username.length < 2) {
      res.status(400).json({ error: 'Kupon paylaşmak için önce bir kullanıcı adı seçin.' });
      return;
    }
    if (rawLegs.length < 1 || rawLegs.length > 12) {
      res.status(400).json({ error: 'Kuponunuza en az 1, en fazla 12 maç ekleyebilirsiniz.' });
      return;
    }

    const sanitizedLegs: StoredArenaLeg[] = [];
    const seenMatchIds = new Set<string>();
    for (const item of rawLegs) {
      const obj = (item ?? {}) as Record<string, unknown>;
      const matchId = String(obj.matchId ?? '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 64);
      const pick = String(obj.pick ?? '').trim() as StoredArenaPick;
      if (!matchId || seenMatchIds.has(matchId) || !VALID_ARENA_PICKS.has(pick)) continue;
      seenMatchIds.add(matchId);
      const homeName = String(obj.homeName ?? 'Ev Sahibi').trim().slice(0, 60);
      const awayName = String(obj.awayName ?? 'Deplasman').trim().slice(0, 60);
      const leagueName = String(obj.leagueName ?? 'Lig').trim().slice(0, 60);
      const odds = Math.max(1.05, Math.min(25, Number(obj.odds) || 1.5));
      sanitizedLegs.push({
        matchId,
        leagueName,
        homeName,
        awayName,
        pick,
        odds: Math.round(odds * 100) / 100,
        status: 'pending',
      });
    }

    if (sanitizedLegs.length === 0) {
      res.status(400).json({ error: 'Geçerli maç seçimi bulunamadı.' });
      return;
    }

    const totalOdds =
      Math.round(sanitizedLegs.reduce((acc, l) => acc * l.odds, 1) * 100) / 100;
    const { cleanText: cleanTitle } = filterServerProfanity(rawTitle);
    const { cleanText: cleanNote } = filterServerProfanity(rawNote);

    const existingUser = communityStore.arenaUsers[userId] ?? {
      userId,
      username,
      color,
      arenaPoints: 0,
      totalCoupons: 0,
      wonCoupons: 0,
      lostCoupons: 0,
      wonMatches: 0,
      lostMatches: 0,
    };
    existingUser.username = username;
    existingUser.color = color;
    // Rule: +1 Arena point per submitted coupon
    existingUser.arenaPoints += 1;
    existingUser.totalCoupons += 1;
    communityStore.arenaUsers[userId] = existingUser;

    const newCoupon: StoredArenaCoupon = {
      id: `arn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId,
      username,
      color,
      title: cleanTitle || undefined,
      note: cleanNote || undefined,
      legs: sanitizedLegs,
      totalOdds,
      status: 'pending',
      pointsAwarded: 1,
      createdAt: new Date().toISOString(),
    };

    communityStore.arenaCoupons.unshift(newCoupon);
    if (communityStore.arenaCoupons.length > 250) {
      communityStore.arenaCoupons.splice(250);
    }
    saveCommunityStore(communityStore);

    const leaderboard = getSortedArenaLeaderboard();
    const premiumIds = getPremiumUserIds();
    const stats = buildArenaUserProfileStats(userId);
    res.status(201).json({
      coupon: {
        ...newCoupon,
        isPremium: premiumIds.has(userId),
        authorWonCoupons: existingUser.wonCoupons,
        authorLostCoupons: existingUser.lostCoupons,
        authorWonMatches: existingUser.wonMatches,
        authorLostMatches: existingUser.lostMatches,
      },
      stats,
      leaderboard: leaderboard.map((e) => ({
        ...e,
        isPremium: premiumIds.has(e.userId),
      })),
    });
  });

  function buildAuthoritativeFinishedScores(): Map<string, { homeScore: number; awayScore: number }> {
    const scores = new Map<string, { homeScore: number; awayScore: number }>();
    const ingestList = (list: unknown) => {
      if (!Array.isArray(list)) return;
      for (const item of list) {
        const m = item as {
          id?: unknown;
          state?: unknown;
          home?: { scoreNum?: unknown };
          away?: { scoreNum?: unknown };
        };
        const id = typeof m?.id === 'string' ? m.id : '';
        const h = Number(m?.home?.scoreNum);
        const a = Number(m?.away?.scoreNum);
        if (id && m?.state === 'post' && Number.isFinite(h) && Number.isFinite(a)) {
          scores.set(id, { homeScore: h, awayScore: a });
        }
      }
    };
    ingestList((liveCache.data as { matches?: unknown } | null)?.matches);
    for (const entry of scoreboardCache.values()) {
      ingestList((entry.data as { matches?: unknown } | null)?.matches);
    }
    return scores;
  }

  // Never trust client-submitted final scores; only settle against server-cached authoritative results.
  app.post('/api/arena/settle', arenaSettleLimiter, (_req: Request, res: Response) => {
    const resultsByMatchId = buildAuthoritativeFinishedScores();

    let changed = false;
    let settledCount = 0;

    for (const coupon of communityStore.arenaCoupons) {
      const userStats = communityStore.arenaUsers[coupon.userId];
      if (!userStats) continue;

      let couponDirty = false;
      for (const leg of coupon.legs) {
        if (leg.status !== 'pending') continue;
        const result = resultsByMatchId.get(leg.matchId);
        if (!result) continue;

        const outcome = evaluateArenaPickResult(leg.pick, result.homeScore, result.awayScore);
        if (outcome === 'pending') continue;
        leg.status = outcome;
        leg.finalScore = `${result.homeScore}-${result.awayScore}`;
        if (outcome === 'won') userStats.wonMatches += 1;
        else userStats.lostMatches += 1;
        couponDirty = true;
        changed = true;
      }

      if (coupon.status === 'pending') {
        const hasLost = coupon.legs.some((l) => l.status === 'lost');
        const allWon = coupon.legs.every((l) => l.status === 'won');

        if (allWon) {
          coupon.status = 'won';
          coupon.settledAt = new Date().toISOString();
          // Rule: +3 Arena points for winning coupon (already got +1 on entry)
          coupon.pointsAwarded += 3;
          userStats.arenaPoints += 3;
          userStats.wonCoupons += 1;
          settledCount += 1;
          changed = true;
        } else if (hasLost) {
          coupon.status = 'lost';
          coupon.settledAt = new Date().toISOString();
          // Rule: +0 points for losing coupon
          userStats.lostCoupons += 1;
          settledCount += 1;
          changed = true;
        }
      } else if (couponDirty) {
        changed = true;
      }
    }

    if (changed) {
      saveCommunityStore(communityStore);
    }

    const leaderboard = getSortedArenaLeaderboard();
    const premiumIds = getPremiumUserIds();
    res.json({
      settledCount,
      coupons: formatArenaCouponsWithAuthorStats(),
      leaderboard: leaderboard.map((e) => ({
        ...e,
        isPremium: premiumIds.has(e.userId),
      })),
    });
  });

  // ---- Football World News & Innovations ----
  const FOOTBALL_NEWS_ARTICLES = [
    {
      id: 'news-saot-2026',
      title: 'Yarı Otomatik Ofsayt ve Yapay Zeka Destekli VAR Dönemi Hızlanıyor',
      summary:
        'Avrupa\'nın önde gelen liglerinde kameralar ve top içi sensörlerle çalışan yeni nesil yarı otomatik ofsayt sistemi, karar sürelerini ortalama 30 saniyenin altına indirerek maç temposunu koruyor.',
      category: 'Teknoloji',
      dateLabel: '22 Ara 2026',
      source: 'GoleBak Haber Merkezi',
      imageKey: 'var_tech',
      highlights: [
        'Saniyede 500 veri noktası işleyen top içi hareket sensörleri yaygınlaşıyor',
        '3 boyutlu ofsayt animasyonları stat ekranlarına ve canlı yayınlara anında düşüyor',
        'Kale çizgisi teknolojisi ile hakem iletişimi tek merkezde birleşiyor',
      ],
    },
    {
      id: 'news-uefa-league-phase',
      title: 'Şampiyonlar Ligi ve Avrupa Kupalarında Yeni Lig Formatı Değerlendirmesi',
      summary:
        '36 takımlı tek lig aşamasıyla oynanan Avrupa geceleri, son haftaya kadar süren ilk 8 ve play-off heyecanıyla izlenme ve gol ortalamalarında tarihi seviyelere ulaştı.',
      category: 'Avrupa',
      dateLabel: '21 Ara 2026',
      source: 'GoleBak Avrupa Masası',
      imageKey: 'champions_night',
      highlights: [
        'Büyük kulüpler lig aşamasında birbirleriyle daha sık karşılaşıyor',
        'Son maç haftasında eş zamanlı oynanan karşılaşmalar sıralamayı saniye saniye değiştiriyor',
        'Avrupa Ligi ve Konferans Ligi\'nde de aynı dinamik yapı rekabeti artırdı',
      ],
    },
    {
      id: 'news-winter-transfer-2026',
      title: 'Kış Transfer Dönemi Öncesi Avrupa ve Süper Lig\'de Veri Odaklı Scout Hamleleri',
      summary:
        'Kulüpler artık yalnızca gol sayısına değil; xG, pres şiddeti, koşu mesafesi ve sakatlık geçmişi metriklerine göre kiralama ve bonservis stratejileri oluşturuyor.',
      category: 'Transfer',
      dateLabel: '20 Ara 2026',
      source: 'GoleBak Transfer Analiz',
      imageKey: 'transfer_stadium',
      highlights: [
        '23 yaş altı yüksek potansiyelli orta saha ve bek transferlerine ilgi zirvede',
        'Satın alma opsiyonlu kiralama modelleri finansal sürdürülebilirlikte öne çıkıyor',
        'Süper Lig kulüpleri kış penceresinde savunma hattı ve kanat takviyesine odaklanıyor',
      ],
    },
    {
      id: 'news-rules-2026',
      title: 'IFAB Oyun Kurallarında Top Oyunda Kalma Süresini Artıran Yeni Uygulamalar',
      summary:
        'Kaleci geri sayımı, sakatlık sonrası hızlı kenara alma ve yalnızca kaptanların hakemle konuşabilmesi uygulamaları maçların aktif oyun süresini yukarı çekti.',
      category: 'Kurallar',
      dateLabel: '19 Ara 2026',
      source: 'GoleBak Editör Masası',
      imageKey: 'var_tech',
      highlights: [
        'Kalecinin topu elinde tutma sınırını aşması durumunda korner yaptırımı test ediliyor',
        'Uzatma dakikaları maç içi duraklamalara göre hassas şekilde hesaplanıyor',
        'Kaptan dışında hakemin etrafını saran oyunculara sarı kart standardı sürüyor',
      ],
    },
    {
      id: 'news-tactics-2026',
      title: 'Modern Futbolda Hibrit Dizilişler ve Çok Yönlü Oyuncuların Yükselişi',
      summary:
        'Teknik direktörler topa sahipken 3-2-5, savunmada ise 4-4-2 bloklarına dönen esnek yapılarla geçiş oyunlarını ve ön alan baskısını dengeliyor.',
      category: 'Taktik',
      dateLabel: '18 Ara 2026',
      source: 'GoleBak Taktik Laboratuvarı',
      imageKey: 'champions_night',
      highlights: [
        'Merkezden içeri kat eden ters ayaklı bekler pas istasyonu sayısını artırıyor',
        'Duran top antrenörleri maçların kritik kırılma anlarında belirleyici oluyor',
        'Rotasyon derinliği yoğun fikstürde sakatlık riskini azaltan en önemli unsur haline geldi',
      ],
    },
    {
      id: 'news-superlig-2026',
      title: 'Süper Lig\'de Yoğun Fikstür Öncesi Genç Yeteneklere Daha Fazla Süre',
      summary:
        'Hem lig yarışı hem de Avrupa kupaları temposunda mücadele eden temsilcilerde, altyapıdan çıkan futbolcular kritik dakikalarda sorumluluk almaya başladı.',
      category: 'Süper Lig',
      dateLabel: '17 Ara 2026',
      source: 'GoleBak Türkiye Masası',
      imageKey: 'transfer_stadium',
      highlights: [
        'Genç oyuncuların ortalama süreleri geçen sezona kıyasla belirgin şekilde yükseldi',
        'Fiziksel yük takibi ve GPS yelek verileri ilk 11 tercihlerini doğrudan etkiliyor',
        'Devre arası kampında taktik uyum ve duran top organizasyonları öne çıkacak',
      ],
    },
  ];

  app.get('/api/news', (_req: Request, res: Response) => {
    res.json({ articles: FOOTBALL_NEWS_ARTICLES });
  });

  // ---- AI Coupon Builder via Gemini Interactions API (gemini-helium) ----
  const geminiApiKey = process.env.GEMINI_API_KEY;
  const geminiClient = geminiApiKey
    ? new GoogleGenAI({
        apiKey: geminiApiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      })
    : null;

  app.post('/api/ai-coupon', aiCouponLimiter, async (req: Request, res: Response) => {
    if (!geminiClient) {
      res.status(503).json({
        error: 'Yapay zeka servisi şu anda kullanılamıyor.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const question = stripControlChars(String(body.question ?? '')).trim().slice(0, 500);
    const riskMode = String(body.riskMode ?? 'banko').trim().slice(0, 20);
    const matchesRaw = Array.isArray(body.matches) ? body.matches.slice(0, 24) : [];

    if (question.length < 3) {
      res.status(400).json({ error: 'Lütfen en az 3 karakterlik bir soru veya kupon isteği yazın.' });
      return;
    }

    if (matchesRaw.length === 0) {
      res.status(400).json({ error: 'Analiz edilecek aktif maç listesi bulunamadı.' });
      return;
    }

    const compactMatches = matchesRaw.map((m) => {
      const obj = (m ?? {}) as Record<string, unknown>;
      return {
        id: String(obj.id ?? ''),
        home: String(obj.home ?? '').slice(0, 60),
        away: String(obj.away ?? '').slice(0, 60),
        league: String(obj.league ?? '').slice(0, 60),
        state: String(obj.state ?? 'pre'),
        odds: obj.odds ?? null,
        winProb: obj.winProb ?? null,
      };
    });

    const systemInstruction = [
      'Sen GoleBak spor platformunun deneyimli Türkçe maç analisti ve kupon danışmanısın.',
      'Kullanıcının sorusunu yalnızca verilen maç listesindeki id ve oranlara dayanarak yanıtla.',
      'Sadece listedeki gerçek matchId değerlerini kullan. Asla uydurma maç veya id ekleme.',
      'Banko modunda toplam oranı 1.50 ile 2.00 arasında tutacak 2-3 yüksek olasılıklı seçim öner.',
      'Riskli, sürpriz veya bonus modlarda kullanıcının isteğine uygun mantıklı oran dengesi kur.',
      'Yanıtın kısa, net, akıcı Türkçe olsun ve kesin kazanç vaadi verme.',
    ].join(' ');

    try {
      const interaction = await geminiClient.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: systemInstruction,
        input: JSON.stringify({
          kullaniciSorusu: question,
          riskModu: riskMode,
          maclar: compactMatches,
        }),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              answer: {
                type: 'string',
                description: 'Kullanıcının sorusuna kısa ve açıklayıcı Türkçe yanıt.',
              },
              picks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    matchId: { type: 'string', description: 'Verilen maclar listesindeki birebir id değeri.' },
                    market: { type: 'string', description: 'Bahis marketi (ör: MS, 2.5 Üst/Alt, KG).' },
                    pick: { type: 'string', description: 'Seçim (ör: MS 1, 2.5 Üst, KG Var).' },
                    odds: { type: 'number', description: 'Tahmini oran (1.05 ile 15.0 arası).' },
                    confidence: { type: 'number', description: 'Güven yüzdesi (20 ile 90 arası).' },
                    reasonTr: { type: 'string', description: 'Tek cümlelik Türkçe gerekçe.' },
                  },
                  required: ['matchId', 'market', 'pick', 'odds', 'confidence', 'reasonTr'],
                },
              },
            },
            required: ['answer', 'picks'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Yapay zeka boş yanıt döndürdü. Lütfen tekrar deneyin.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        answer?: string;
        picks?: Array<{
          matchId?: string;
          market?: string;
          pick?: string;
          odds?: number;
          confidence?: number;
          reasonTr?: string;
        }>;
      };

      const validIds = new Set(compactMatches.map((m) => m.id));
      const safePicks = (Array.isArray(parsed.picks) ? parsed.picks : [])
        .filter((p) => p && typeof p.matchId === 'string' && validIds.has(p.matchId))
        .slice(0, 6)
        .map((p) => ({
          matchId: String(p.matchId),
          market: String(p.market ?? 'MS').slice(0, 30),
          pick: String(p.pick ?? 'MS 1').slice(0, 30),
          odds: Math.max(1.05, Math.min(25, Number(p.odds) || 1.45)),
          confidence: Math.max(15, Math.min(92, Math.round(Number(p.confidence) || 60))),
          reasonTr: String(p.reasonTr ?? '').slice(0, 200),
        }));

      res.json({
        answer: String(parsed.answer ?? 'Analiz tamamlandı.').slice(0, 1000),
        picks: safePicks,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
        res.status(502).json({
          error: 'Yapay zeka servisi şu anda yetkilendirilemedi. Lütfen daha sonra tekrar deneyin.',
        });
        return;
      }
      if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
        res.status(429).json({
          error: 'Yapay zeka kullanım limitine ulaşıldı. Lütfen biraz sonra tekrar deneyin.',
        });
        return;
      }
      res.status(502).json({ error: 'Yapay zeka kupon analizi şu anda alınamadı. Lütfen tekrar deneyin.' });
    }
  });

  // Profile avatar upload endpoint (authenticated + magic-byte validated + silent moderation check)
  app.post('/api/profile/avatar-check', requireFirebaseAuth, avatarCheckLimiter, async (req: AuthedRequest, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const verifiedUid = req.authUser!.uid;
    const claimedUid = typeof body.userId === 'string' ? body.userId.trim() : '';
    if (claimedUid && claimedUid !== verifiedUid) {
      res.status(403).json({ error: 'Başka bir kullanıcının profil fotoğrafını değiştiremezsiniz.' });
      return;
    }
    const userId = verifiedUid;
    const dataUrl = sanitizeAvatarDataUrl(body.dataUrl);

    if (!dataUrl) {
      res.status(400).json({ error: 'Lütfen geçerli bir JPEG, PNG veya WebP görseli seçin.' });
      return;
    }

    const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({ error: 'Bu görsel formatı desteklenmiyor.' });
      return;
    }
    const mimeType = match[1];
    const base64Data = match[2];

    if (geminiClient) {
      try {
        const interaction = await geminiClient.interactions.create({
          model: 'gemini-helium',
          store: false,
          input: [
            { type: 'image', mime_type: mimeType, data: base64Data },
            {
              type: 'text',
              text: 'Is this profile avatar image appropriate for a general-audience sports website? Reject nudity, explicit sexual content, suggestive underwear/adult content, graphic violence, or hate symbols. Respond with JSON only.',
            },
          ],
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                safe: { type: 'boolean' },
              },
              required: ['safe'],
            },
          },
        });
        const rawText = interaction.output_text?.trim();
        if (rawText) {
          const parsed = JSON.parse(rawText) as { safe?: boolean };
          if (parsed.safe === false) {
            res.status(422).json({
              error: 'Bu görsel kullanılamıyor, lütfen başka bir fotoğraf seçin.',
            });
            return;
          }
        }
      } catch {
        // fail open on transient network errors so genuine profile photos keep working
      }
    }

    if (isSafeObjectKey(userId)) {
      communityStore.avatars[userId] = dataUrl;
      saveCommunityStore(communityStore);
    }

    res.json({ ok: true, avatarDataUrl: dataUrl });
  });

  app.delete('/api/profile/avatar/:userId', requireFirebaseAuth, (req: AuthedRequest, res: Response) => {
    const userId = String(req.params.userId ?? '').trim().slice(0, 80);
    if (!isSafeObjectKey(userId) || userId !== req.authUser!.uid) {
      res.status(403).json({ error: 'Bu işlemi gerçekleştirme yetkiniz yok.' });
      return;
    }
    if (Object.prototype.hasOwnProperty.call(communityStore.avatars, userId)) {
      delete communityStore.avatars[userId];
      saveCommunityStore(communityStore);
    }
    res.json({ ok: true });
  });

  // Safe error handler for malformed JSON payloads and unexpected errors (no stack traces)
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    const status =
      typeof err === 'object' && err !== null && 'status' in err
        ? Number((err as { status?: unknown }).status)
        : 500;
    if (req.path.startsWith('/api/')) {
      if (status === 400 || status === 413) {
        res.status(status).json({
          error: status === 413 ? 'Gönderilen veri boyutu çok büyük.' : 'Geçersiz istek gövdesi.',
        });
        return;
      }
      res.status(500).json({ error: 'Sunucu hatası oluştu. Lütfen tekrar deneyin.' });
      return;
    }
    next(err);
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd || !fs.existsSync(distPath)) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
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
    console.log(`GoleBak server running on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start GoleBak server:', err);
  process.exit(1);
});
