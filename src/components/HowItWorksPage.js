import React, { useState } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import {
  ArrowLeft, ArrowUpRight, Sun, Moon, Building2, CheckCircle2,
  QrCode, Camera, FileSpreadsheet, Lock, UserPlus, Sparkles, Clock, Award, TrendingUp,
  MapPin, PauseCircle
} from 'lucide-react';
import { LanguageSwitcher } from './LandingPage';
import { Reveal, MagneticButton } from './MotionPrimitives';

const CONTENT = {
  tr: {
    backHome: 'Anasayfa',
    pageBadge: 'GERÇEK SENARYO · ÖRNEK FİRMA HİKÂYESİ',
    heroTitleStart: 'Bir şirketin Kardly.site ile',
    heroTitleAccent: '1 iş günü nasıl değişir?',
    heroSubtitle:
      '3 şubeli ve 38 çalışanlı örnek şirket "Anadolu Yapı & Teknoloji A.Ş." üzerinden kurulumdan fuar sahasına, Zoom toplantısından Google Sheets’e kadar sistemin gerçek hayatta nasıl çalıştığını adım adım izleyin.',
    heroKpis: [
      { label: 'Tüm Şirket Kurulumu', value: '4 Dakika' },
      { label: 'Yıllık Matbaa Tasarrufu', value: '₺17.100+' },
      { label: 'Fuar & Saha Lead Kaybı', value: '%0' },
    ],
    ctaPrimary: 'Şirket Hesabını Ücretsiz Aç',
    ctaDashboard: 'Yönetim Paneline Git',
    ctaDemoLink: 'Anasayfadaki Canlı Stüdyoyu Dene',
    companyCard: {
      name: 'Anadolu Yapı & Teknoloji A.Ş.',
      meta: '38 Çalışan · 3 Şube (İstanbul Merkez, Ankara, İzmir)',
    },
    chaptersEyebrow: 'SAAT SAAT GÜNLÜK AKIŞ',
    chaptersTitle: 'Sabah 09:00’da kurulum, akşam 18:00’de şube raporu',
    chapters: [
      {
        id: 'setup',
        time: '09:00',
        actor: 'Burak Yılmaz · Yönetici / İK',
        title: '4 Dakikada Kurumsal Kimlik, Logo & Şube Kilidi',
        story:
          'Burak Bey ücretsiz şirket hesabını açar. Firma logosunu ve kurumsal rengini yükler, İstanbul Merkez, Ankara ve İzmir şubelerini ekler. "Tema & Marka Kilidi"ni açarak hiçbir çalışanın kurumsal tasarımı bozmamasını garanti altına alır.',
        gainLabel: 'Firmaya Katkısı',
        gainText: 'Matbaa grafik onayı ve baskı bekleme süresi sıfırlanır; 38 kişi aynı kurumsal standartta görünür.',
      },
      {
        id: 'onboard',
        time: '09:30',
        actor: 'Selin Arslan · Yeni Saha Temsilcisi',
        title: 'E-Posta Daveti veya Hazır Şifre ile Anında Kart Açılışı',
        story:
          'Pazartesi işe başlayan Selin için yönetim panelinden "Yeni Kartvizit" açılır, Ankara Şubesi seçilir ve doğrudan giriş bilgileri tanımlanır. Selin daha ilk kahvesini bitirmeden kendi kısa linki ve QR koduyla sahaya hazır hale gelir.',
        gainLabel: 'Firmaya Katkısı',
        gainText: 'Eskiden 7 gün kartvizit baskısı bekleyen yeni personel ilk dakikasından itibaren kurumsal kimlikle görüşmeye başlar.',
      },
      {
        id: 'expo',
        time: '11:15',
        actor: 'Mert Kaya · Saha Satış Müdürü',
        title: 'İnternetsiz Fuarda QR + Kağıt Kart OCR → 2 Saniyede Google Sheets',
        story:
          'Mert Bey fuar standında ziyaretçiye Çevrimdışı vCard QR’ını okutur; müşteri internet çekmese bile telefon rehberine kaydeder. Karşı taraftan aldığı kağıt kartı ise telefonundan "Kart Tara (OCR)" ile çeker — bilgiler KVKK onaylı Lead Havuzu’na ve Webhook ile 2 saniyede şirketin ortak Google Tablosuna düşer.',
        gainLabel: 'Firmaya Katkısı',
        gainText: 'Fuar sonrası cepte kaybolan kartvizitler ve akşam Excel’e elle numara yazma zahmeti tamamen biter.',
      },
      {
        id: 'zoom',
        time: '14:00',
        actor: 'Selin Arslan · Online Teklif Sunumu',
        title: 'Zoom / Google Meet / Teams Toplantısında QR Arka Planı',
        story:
          'Öğleden sonraki online toplantıda Selin, Kardly editöründen tek tıkla indirdiği 1920×1080 şirket logolu sanal arka planı açar. Ekrandaki 4 müşteri kameradan köşedeki QR kodu okutarak Selin’in rehber kaydına ve şirket kataloğuna toplantı bitmeden ulaşır.',
        gainLabel: 'Firmaya Katkısı',
        gainText: 'Günde saatlerce süren online toplantılar sıfır ek maliyetle canlı kartvizit dağıtım kanalına dönüşür.',
      },
      {
        id: 'email',
        time: '16:00',
        actor: 'Tüm Ekip · Teklif & Sözleşme Mailleri',
        title: 'Tüm Şirkette Tek Standart QR Kodlu E-Posta İmzası',
        story:
          'Teklif maili atılırken şirketteki herkesin Gmail ve Outlook imzası aynı kurumsal düzeni taşır: şirket logosu, şube bilgisi, telefon ve taranabilir QR kod. Üstelik bir çalışanın unvanı değiştiğinde gönderilmiş eski maillerdeki QR bile güncel profile açılır.',
        gainLabel: 'Firmaya Katkısı',
        gainText: 'Sırf imza standardı için ayrı yazılımlara ödenen aylık ekip lisans maliyeti ortadan kalkar.',
      },
      {
        id: 'analytics',
        time: '18:00',
        actor: 'Burak Yılmaz · Gün Sonu Takibi',
        title: 'Şube & Satışçı Performans Sıralaması + Personel Ayrılış Koruması',
        story:
          'Akşam saatinde yönetici Analitik ekranına bakar: İstanbul ve Ankara şubelerinin kaç görüntülenme, kaç rehber (.vcf) kaydı ve kaç yeni lead getirdiğini sıralı görür. İşten ayrılan bir temsilcinin kartı ise tek tıkla Askıya Alınır ve müşteriler şirket merkezine yönlendirilir.',
        gainLabel: 'Firmaya Katkısı',
        gainText: 'Sahadaki verimlilik ölçülür; personel şirketten ayrılsa bile müşteri portföyü ve iletişim trafiği kurumda kalır.',
      },
    ],
    impactEyebrow: 'ÖNCE VS. SONRA',
    impactTitle: 'Departmanlara göre somut kazanımlar',
    impacts: [
      {
        dept: 'Satış & Saha Ekibi',
        before: 'Elle numara kaydetme, fuar sonrası kaybolan kağıt kartlar',
        after: 'Tek dokunuş .vcf rehber kaydı + OCR kart tarama + Google Sheets aktarımı',
      },
      {
        dept: 'İK & Yönetim',
        before: 'Her işe giriş ve terfide yeniden matbaa siparişi, ayrılan personelin elinde kalan numara',
        after: '10 saniyede davet/şifre tanımlama, şube atama ve tek tıkla kart askıya alma',
      },
      {
        dept: 'Pazarlama & Marka',
        before: 'Her çalışanda farklı font, eski logo ve dağınık e-posta imzaları',
        after: 'Kilitli 6 kurumsal şablon, standart HTML imza ve Zoom/Meet QR arka planı',
      },
      {
        dept: 'Üst Yönetim & ROI',
        before: 'Kartvizitin kaç müşteriye ulaştığı ve geri dönüşü ölçülemiyor',
        after: 'Satışçı ve şube bazlı canlı sıralama, 6698 KVKK onaylı Lead Havuzu',
      },
    ],
    finalTitle: 'Kendi firmanız için 4 dakikada deneyin.',
    finalSubtitle: 'Ücretsiz şirket hesabınızı açın; ekip paketiyle tüm QR, PWA, OCR, imza ve analiz araçlarını hemen kullanın.',
  },
  en: {
    backHome: 'Home',
    pageBadge: 'REAL-WORLD CASE STUDY · DAY IN THE LIFE',
    heroTitleStart: 'How one company transforms a',
    heroTitleAccent: 'full workday with Kardly.site',
    heroSubtitle:
      'Follow "Anadolu Tech Corp." (38 employees, 3 branches) from morning setup to trade-show lead capture, Zoom calls, email signatures, and end-of-day branch analytics.',
    heroKpis: [
      { label: 'Workspace Setup', value: '4 Minutes' },
      { label: 'Annual Print Savings', value: '$1,500+' },
      { label: 'Field Lead Loss', value: '0%' },
    ],
    ctaPrimary: 'Create Free Company Account',
    ctaDashboard: 'Open Dashboard',
    ctaDemoLink: 'Try Live Studio on Home',
    companyCard: {
      name: 'Anadolu Tech Corp.',
      meta: '38 Employees · 3 Branches (HQ, Ankara, Izmir)',
    },
    chaptersEyebrow: 'HOUR-BY-HOUR WORKFLOW',
    chaptersTitle: '09:00 workspace launch to 18:00 branch leaderboard',
    chapters: [
      {
        id: 'setup',
        time: '09:00',
        actor: 'Burak · Admin / HR',
        title: '4-Minute Brand Setup, Logo & Template Lock',
        story:
          'Burak creates a free company workspace, uploads the corporate logo, sets brand colors, creates 3 branches, and locks the template so every card stays strictly on-brand.',
        gainLabel: 'Business Impact',
        gainText: 'Zero design bottlenecks or print turnaround; every rep shares one unified identity.',
      },
      {
        id: 'onboard',
        time: '09:30',
        actor: 'Selin · New Field Rep',
        title: 'Instant Card Creation via Invite or Direct Password',
        story:
          'New hire Selin is assigned to the Ankara branch and receives her credentials immediately. Within seconds she has her short URL and dynamic QR ready for client meetings.',
        gainLabel: 'Business Impact',
        gainText: 'New hires go to the field on day one instead of waiting a week for printed cards.',
      },
      {
        id: 'expo',
        time: '11:15',
        actor: 'Mert · Sales Director',
        title: 'Offline Expo QR + Paper Card OCR → Google Sheets in 2s',
        story:
          'At a crowded trade fair with weak signal, prospects scan Mert’s offline vCard QR straight to contacts. Paper cards Mert receives are snapped via OCR and pushed into the consent-verified Lead Pool and Google Sheets.',
        gainLabel: 'Business Impact',
        gainText: 'Zero lost paper cards and zero manual spreadsheet data entry after events.',
      },
      {
        id: 'zoom',
        time: '14:00',
        actor: 'Selin · Online Sales Pitch',
        title: 'Zoom / Google Meet / Teams QR Virtual Background',
        story:
          'During her afternoon video call, Selin enables her 1920×1080 Kardly virtual background. Decision makers scan the corner QR directly off her video feed to save her contact and catalog.',
        gainLabel: 'Business Impact',
        gainText: 'Every online meeting becomes a passive lead-capture touchpoint at zero extra cost.',
      },
      {
        id: 'email',
        time: '16:00',
        actor: 'Entire Team · Proposal Emails',
        title: 'Unified QR-Enabled HTML Email Signatures',
        story:
          'Every outbound Gmail and Outlook email carries the same crisp signature with logo, branch, phone links, and dynamic QR code.',
        gainLabel: 'Business Impact',
        gainText: 'Eliminates separate paid email-signature software across the organization.',
      },
      {
        id: 'analytics',
        time: '18:00',
        actor: 'Burak · End-of-Day Review',
        title: 'Branch & Rep Leaderboard + Offboarding Protection',
        story:
          'Burak opens Analytics to compare views, .vcf saves, and captured leads per rep and branch. When a rep leaves, one click suspends or redirects their card back to HQ.',
        gainLabel: 'Business Impact',
        gainText: 'Full sales visibility and zero lost customer relationships during staff turnover.',
      },
    ],
    impactEyebrow: 'BEFORE VS. AFTER',
    impactTitle: 'Tangible value across every department',
    impacts: [
      {
        dept: 'Sales & Field',
        before: 'Manual typing and lost paper cards after trade shows',
        after: '1-tap .vcf save + built-in OCR scanner + instant Google Sheets sync',
      },
      {
        dept: 'HR & Operations',
        before: 'Reprints for every promotion and unrevoked cards on departure',
        after: 'Instant onboarding, branch grouping & 1-click card suspension',
      },
      {
        dept: 'Marketing & Brand',
        before: 'Inconsistent email signatures and outdated company logos',
        after: 'Locked templates, unified HTML signatures & Zoom QR backgrounds',
      },
      {
        dept: 'Leadership & ROI',
        before: 'No visibility into networking reach or field lead capture',
        after: 'Rep & branch performance leaderboards + consent-logged Lead Pool',
      },
    ],
    finalTitle: 'Try it for your own company in 4 minutes.',
    finalSubtitle: 'Start free with full QR, PWA, OCR, email signature, and branch analytics tools.',
  },
  de: {
    backHome: 'Startseite',
    pageBadge: 'PRAXISBEISPIEL · EIN ARBEITSTAG MIT KARDLY',
    heroTitleStart: 'Wie sich ein Arbeitstag mit',
    heroTitleAccent: 'Kardly.site verändert',
    heroSubtitle:
      'Begleiten Sie das Beispielunternehmen "Anadolu Tech GmbH" (38 Mitarbeitende, 3 Filialen) vom Morgen-Setup bis zu Messe-OCR, Zoom-Calls und Filial-Analyse.',
    heroKpis: [
      { label: 'Einrichtung', value: '4 Minuten' },
      { label: 'Druckersparnis/Jahr', value: '€1.400+' },
      { label: 'Kontaktverlust', value: '0%' },
    ],
    ctaPrimary: 'Firmenkonto kostenlos öffnen',
    ctaDashboard: 'Zum Dashboard',
    ctaDemoLink: 'Live-Studio auf der Startseite testen',
    companyCard: {
      name: 'Anadolu Tech GmbH',
      meta: '38 Mitarbeitende · 3 Standorte (Zentrale, Ankara, Izmir)',
    },
    chaptersEyebrow: 'STUNDE FÜR STUNDE',
    chaptersTitle: 'Um 09:00 gestartet, um 18:00 alle Filialen im Blick',
    chapters: [
      {
        id: 'setup',
        time: '09:00',
        actor: 'Burak · Admin / HR',
        title: 'Logo, Markenfarbe & Filialsperre in 4 Minuten',
        story:
          'Burak erstellt das Firmenkonto, lädt Logo und Markenfarbe hoch, legt 3 Filialen an und sperrt die Designvorlage zentral.',
        gainLabel: 'Mehrwert',
        gainText: 'Keine Druckerei-Wartezeiten; jedes Teammitglied tritt einheitlich auf.',
      },
      {
        id: 'onboard',
        time: '09:30',
        actor: 'Selin · Außendienst',
        title: 'Sofortiger Start per Einladung oder Direkt-Passwort',
        story:
          'Neue Kollegin Selin wird der Filiale zugewiesen und erhält sofort Kurzlink und QR-Code für ihren ersten Kundentermin.',
        gainLabel: 'Mehrwert',
        gainText: 'Sofort einsatzbereit ab Minute eins statt 7 Tage Lieferzeit.',
      },
      {
        id: 'expo',
        time: '11:15',
        actor: 'Mert · Vertriebsleiter',
        title: 'Offline-Messe-QR + Papier-OCR → Google Sheets in 2 Sek.',
        story:
          'Kunden scannen Merts Offline-vCard-QR selbst im Funkloch. Erhaltene Papierkarten fotografiert er per OCR — alles landet DSGVO-konform im Lead-Pool & Google Sheets.',
        gainLabel: 'Mehrwert',
        gainText: 'Keine verlorenen Visitenkarten und kein Abtippen nach Messen.',
      },
      {
        id: 'zoom',
        time: '14:00',
        actor: 'Selin · Video-Call',
        title: 'Zoom / Google Meet / Teams QR-Hintergrund',
        story:
          'Im Online-Meeting nutzt Selin den 1920×1080 Kardly-Hintergrund; Teilnehmer scannen den Eck-QR direkt vom Bildschirm.',
        gainLabel: 'Mehrwert',
        gainText: 'Jedes Video-Meeting wird kostenlos zum direkten Kontaktkanal.',
      },
      {
        id: 'email',
        time: '16:00',
        actor: 'Gesamtes Team',
        title: 'Einheitliche HTML-E-Mail-Signatur mit QR-Code',
        story:
          'Jede Angebotsmail enthält Logo, Filiale, Kontaktdaten und dynamischen QR-Code für Gmail & Outlook.',
        gainLabel: 'Mehrwert',
        gainText: 'Ersetzt teure Zusatzsoftware für E-Mail-Signaturen.',
      },
      {
        id: 'analytics',
        time: '18:00',
        actor: 'Burak · Tagesabschluss',
        title: 'Filial- & Vertriebsranking + Offboarding-Schutz',
        story:
          'Im Analytics-Dashboard sieht Burak Aufrufe, .vcf-Speicherungen und Leads je Person und Filiale. Bei Austritt wird die Karte per Klick deaktiviert oder umgeleitet.',
        gainLabel: 'Mehrwert',
        gainText: 'Volle Vertriebstransparenz und Schutz aller Kundenkontakte.',
      },
    ],
    impactEyebrow: 'VORHER VS. NACHHER',
    impactTitle: 'Konkreter Nutzen für jede Abteilung',
    impacts: [
      {
        dept: 'Vertrieb & Messe',
        before: 'Manuelles Abtippen & verlorene Papierkarten',
        after: '1-Klick .vcf + OCR-Scanner + Google Sheets Webhook',
      },
      {
        dept: 'HR & Verwaltung',
        before: 'Nachdruck bei jedem Jobwechsel',
        after: 'Sofortiges Onboarding, Filialzuordnung & Sperrung per Klick',
      },
      {
        dept: 'Marketing & Marke',
        before: 'Uneinheitliche Signaturen & veraltete Logos',
        after: 'Gesperrte Vorlagen, HTML-Signaturen & Zoom-Hintergründe',
      },
      {
        dept: 'Geschäftsführung',
        before: 'Keine Messbarkeit der Team-Vernetzung',
        after: 'Live-Rankings nach Filiale/Vertrieb + rechtssicherer Lead-Pool',
      },
    ],
    finalTitle: 'Testen Sie es in 4 Minuten für Ihr Unternehmen.',
    finalSubtitle: 'Kostenlos starten inklusive QR, PWA, OCR, E-Mail-Signatur und Filial-Analyse.',
  },
};

export default function HowItWorksPage({
  lang = 'tr',
  onChangeLang,
  darkMode,
  toggleDarkMode,
  isAuthenticated,
  onHome,
  onRegister,
  onLogin,
  onDashboard,
}) {
  const t = CONTENT[lang] || CONTENT.tr;
  const [activeChapter, setActiveChapter] = useState('setup');

  const renderVisualScene = (id) => {
    switch (id) {
      case 'setup':
        return (
          <div className="rounded-2xl p-4 sm:p-5 bg-[#FAF9FC] dark:bg-[#0B0F23] border border-[#E7E1F2] dark:border-[#242C54] space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E7E1F2] dark:border-[#242C54]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#F43F7A] to-[#7C3AED] text-white font-extrabold text-xs flex items-center justify-center">A</div>
                <div>
                  <div className="text-xs font-extrabold">{t.companyCard.name}</div>
                  <div className="text-[10px] text-[#64708C]">Kurum &amp; Tema Ayarları</div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF1F6] dark:bg-[#2A142D] text-[#F43F7A] text-[10px] font-extrabold">
                <Lock className="w-3 h-3" /> Marka Kilidi Aktif
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {['İstanbul Merkez', 'Ankara Şube', 'İzmir Ege'].map((b, idx) => (
                <div key={b} className="p-2.5 rounded-xl bg-white dark:bg-[#141A36] border border-[#E7E1F2] dark:border-[#242C54] text-center">
                  <MapPin className="w-3.5 h-3.5 text-[#F43F7A] mx-auto mb-1" />
                  <div className="text-[11px] font-bold truncate">{b}</div>
                  <div className="text-[9px] text-[#64708C]">{idx === 0 ? '18 kart' : idx === 1 ? '12 kart' : '8 kart'}</div>
                </div>
              ))}
            </div>
            <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>38 çalışan kartı tek tıkla "Boğaziçi Wave" şablonuna geçirildi.</span>
            </div>
          </div>
        );

      case 'onboard':
        return (
          <div className="rounded-2xl p-4 sm:p-5 bg-[#FAF9FC] dark:bg-[#0B0F23] border border-[#E7E1F2] dark:border-[#242C54] space-y-3">
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="flex items-center gap-1.5"><UserPlus className="w-4 h-4 text-[#F43F7A]" /> Yeni Ekip Kartviziti</span>
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 text-[10px]">Ankara Şube</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white dark:bg-[#141A36] border border-[#E7E1F2] dark:border-[#242C54] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img src="/demo/avatar-2.jpg" alt="Selin Arslan" className="w-11 h-11 rounded-full object-cover shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-extrabold truncate">Selin Arslan</div>
                  <div className="text-[11px] font-bold text-[#F43F7A] truncate">Bölge Satış Temsilcisi</div>
                  <div className="text-[10px] font-mono text-[#64708C] truncate">kardly.site/9X4kP2m</div>
                </div>
              </div>
              <div className="p-1.5 rounded-xl bg-white border border-slate-200 shrink-0">
                <QrCode className="w-10 h-10 text-[#111633]" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[10px] font-bold">
              <div className="px-2.5 py-2 rounded-xl bg-white dark:bg-[#141A36] border border-[#E7E1F2] dark:border-[#242C54] text-emerald-600 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Davet / Şifre Hazır
              </div>
              <div className="px-2.5 py-2 rounded-xl bg-white dark:bg-[#141A36] border border-[#E7E1F2] dark:border-[#242C54] text-[#F43F7A] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" /> PWA Telefona Kurulabilir
              </div>
            </div>
          </div>
        );

      case 'expo':
        return (
          <div className="rounded-2xl p-4 sm:p-5 bg-[#FAF9FC] dark:bg-[#0B0F23] border border-[#E7E1F2] dark:border-[#242C54] space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="p-3 rounded-xl bg-white dark:bg-[#141A36] border border-[#E7E1F2] dark:border-[#242C54] space-y-1.5">
                <QrCode className="w-4 h-4 text-[#F43F7A]" />
                <div className="text-[11px] font-extrabold">1. Çevrimdışı QR</div>
                <div className="text-[10px] text-[#64708C]">Ziyaretçi kamerayla okutup .vcf rehbere kaydeder</div>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-[#141A36] border border-[#E7E1F2] dark:border-[#242C54] space-y-1.5">
                <Camera className="w-4 h-4 text-indigo-500" />
                <div className="text-[11px] font-extrabold">2. OCR Kart Tara</div>
                <div className="text-[10px] text-[#64708C]">Kağıt kartı çek → isim, tel, firma otomatik dolar</div>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-[#141A36] border border-[#E7E1F2] dark:border-[#242C54] space-y-1.5">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <div className="text-[11px] font-extrabold">3. Google Sheets</div>
                <div className="text-[10px] text-[#64708C]">KVKK zaman damgalı satır 2 sn’de tabloya düşer</div>
              </div>
            </div>
            <div className="px-3 py-2 rounded-xl bg-slate-900 text-emerald-300 font-mono text-[10px] truncate">
              [2026-12-06 11:16] + Mehmet Kaya | ABC İnşaat | +90 532 111 22 33 → Sheet Row #48
            </div>
          </div>
        );

      case 'zoom':
        return (
          <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-[#0B1021] via-[#121936] to-[#1E293B] border border-[#242C54] p-4 text-white space-y-3">
            <div className="flex items-center justify-between text-[10px] text-white/60">
              <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Zoom / Google Meet Görüşmesi</span>
              <span>1920×1080 PNG</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <div className="p-2.5 rounded-xl bg-white/10 border border-white/15">
                <div className="text-xs font-extrabold">Selin Arslan</div>
                <div className="text-[10px] font-bold text-[#FDA4AF]">Bölge Satış Temsilcisi</div>
                <div className="text-[9px] text-white/75">{t.companyCard.name}</div>
              </div>
              <div className="bg-white text-[#111633] p-2 rounded-xl text-center shrink-0">
                <QrCode className="w-12 h-12" />
                <div className="text-[8px] font-extrabold mt-0.5">Kartviziti Tara</div>
              </div>
            </div>
            <div className="py-1.5 px-3 rounded-full bg-white/10 border border-white/15 text-center text-[10px] font-semibold">
              4 katılımcıdan 3’ü görüşme sırasında QR’ı taradı
            </div>
          </div>
        );

      case 'email':
        return (
          <div className="rounded-2xl p-4 bg-white border border-[#E2E8F0] text-[#111633] space-y-3 shadow-sm">
            <div className="text-[11px] text-slate-500 border-b border-slate-100 pb-2">
              <strong>Konu:</strong> Anadolu Yapı — 2026 Kurumsal Teklif Dosyası
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="sm:pr-4 sm:border-r-[3px] border-[#F43F7A] space-y-0.5 min-w-0">
                <div className="text-[10px] font-extrabold uppercase text-slate-500">{t.companyCard.name}</div>
                <div className="text-sm font-extrabold">Mert Kaya</div>
                <div className="text-[11px] font-bold text-[#F43F7A]">Saha Satış Müdürü · İstanbul</div>
                <div className="text-[10px] text-slate-600">+90 532 000 00 00 · mert@anadoluyapi.com.tr</div>
                <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-[#F43F7A] text-white text-[9px] font-bold">
                  Dijital Kartvizitim (Kardly.site)
                </span>
              </div>
              <div className="flex sm:block items-center justify-between gap-2 text-center shrink-0">
                <QrCode className="w-12 h-12 text-[#111633]" />
                <div className="text-[8px] font-bold text-slate-500 mt-0.5">Gmail / Outlook</div>
              </div>
            </div>
          </div>
        );

      case 'analytics':
      default:
        return (
          <div className="rounded-2xl p-4 sm:p-5 bg-[#FAF9FC] dark:bg-[#0B0F23] border border-[#E7E1F2] dark:border-[#242C54] space-y-2.5">
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="flex items-center gap-1.5"><Award className="w-4 h-4 text-amber-500" /> Şube &amp; Satışçı Sıralaması</span>
              <span className="text-[10px] text-emerald-600">Canlı Skor</span>
            </div>
            {[
              { rank: 1, name: 'Mert Kaya', branch: 'İstanbul Merkez', views: 342, leads: 28 },
              { rank: 2, name: 'Selin Arslan', branch: 'Ankara Şube', views: 289, leads: 21 },
            ].map((row) => (
              <div key={row.name} className="p-2.5 rounded-xl bg-white dark:bg-[#141A36] border border-[#E7E1F2] dark:border-[#242C54] flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-5 h-5 rounded-md bg-[#F43F7A]/10 text-[#F43F7A] font-extrabold text-[11px] flex items-center justify-center shrink-0">{row.rank}</span>
                  <div className="min-w-0">
                    <div className="font-bold truncate">{row.name}</div>
                    <div className="text-[10px] text-[#64708C] truncate">{row.branch}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 text-[11px] font-bold shrink-0">
                  <span>{row.views} gör.</span>
                  <span className="text-[#F43F7A]">{row.leads} lead</span>
                </div>
              </div>
            ))}
            <div className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[10px] font-bold text-[#F43F7A] flex items-center gap-1.5">
              <PauseCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Ayrılan personel kartı tek tıkla merkeze yönlendirilir — müşteri kaybı yok.</span>
            </div>
          </div>
        );
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#FAF9FC] dark:bg-[#090C1C] text-[#111633] dark:text-[#F8FAFC] relative overflow-x-hidden">
        {/* Header */}
        <header className="sticky top-2 sm:top-3 z-50 px-3 sm:px-6 lg:px-8 pt-2.5 sm:pt-3">
          <div className="max-w-7xl mx-auto h-14 sm:h-16 px-3 sm:px-5 rounded-full backdrop-blur-xl bg-white/90 dark:bg-[#11152B]/90 border border-[#E7E1F2] dark:border-[#22294D] shadow-[0_10px_30px_rgba(17,22,51,0.07)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={onHome}
                className="flex items-center shrink-0"
                aria-label="Kardly.site"
              >
                <img src="/graphics/Kardly_Logo.svg" alt="Kardly.site" className="h-7 sm:h-9 w-auto dark:hidden" />
                <img src="/graphics/Kardly_Logo_DarkBg.svg" alt="Kardly.site" className="h-7 sm:h-9 w-auto hidden dark:block" />
              </button>
              <button
                type="button"
                onClick={onHome}
                className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold text-[#475070] dark:text-[#CBD5E1] hover:text-[#F43F7A] hover:bg-[#F4F1FA] dark:hover:bg-[#1C2245] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t.backHome}</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <LanguageSwitcher lang={lang} onChangeLang={onChangeLang} className="hidden sm:inline-flex" />
              <button
                type="button"
                onClick={toggleDarkMode}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#F4F1FA] dark:bg-[#1C2245] border border-[#E7E1F2] dark:border-[#2A3261] flex items-center justify-center hover:border-[#F43F7A]"
                aria-label="Tema"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={onDashboard}
                  className="px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#111633] dark:bg-[#F43F7A] text-white text-xs sm:text-sm font-bold whitespace-nowrap"
                >
                  {t.ctaDashboard}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRegister}
                  className="px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#F43F7A] hover:bg-[#E11D62] text-white text-xs sm:text-sm font-bold whitespace-nowrap"
                >
                  {t.ctaPrimary}
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Story Hero */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF1F6] dark:bg-[#271530] border border-[#FECDD3] dark:border-[#4A1F4B] text-[11px] font-extrabold tracking-wider uppercase text-[#F43F7A]">
              <Building2 className="w-3.5 h-3.5" />
              <span>{t.pageBadge}</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08]">
              {t.heroTitleStart}{' '}
              <span className="text-[#F43F7A]">{t.heroTitleAccent}</span>
            </h1>
            <p className="text-base sm:text-lg text-[#475070] dark:text-[#94A3B8] leading-relaxed">
              {t.heroSubtitle}
            </p>

            {/* Sample Company Pill */}
            <div className="inline-flex items-center gap-3 p-3 pr-5 rounded-2xl bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#242C54] shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#F43F7A] to-[#7C3AED] text-white font-extrabold flex items-center justify-center shrink-0">
                A
              </div>
              <div>
                <div className="text-sm font-extrabold">{t.companyCard.name}</div>
                <div className="text-xs text-[#64708C] dark:text-[#94A3B8]">{t.companyCard.meta}</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8">
            {t.heroKpis.map((kpi) => (
              <div key={kpi.label} className="p-5 rounded-2xl bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#242C54]">
                <div className="text-2xl sm:text-3xl font-black text-[#111633] dark:text-white">{kpi.value}</div>
                <div className="text-xs font-semibold text-[#64708C] dark:text-[#94A3B8] mt-1">{kpi.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Hour-by-Hour Interactive Visual Story */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
          <div className="mb-8 space-y-2">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#F43F7A] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>{t.chaptersEyebrow}</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">{t.chaptersTitle}</h2>
          </div>

          {/* Quick Jump Hour Pills */}
          {(() => {
            const pillLabels = {
              tr: { setup: 'Kurulum', onboard: 'Ekip Açılışı', expo: 'Fuar & OCR', zoom: 'Zoom / Meet', email: 'E-Posta İmza', analytics: 'Analitik' },
              en: { setup: 'Setup', onboard: 'Onboarding', expo: 'Expo & OCR', zoom: 'Zoom / Meet', email: 'Signatures', analytics: 'Analytics' },
              de: { setup: 'Setup', onboard: 'Onboarding', expo: 'Messe & OCR', zoom: 'Zoom / Meet', email: 'Signaturen', analytics: 'Analyse' },
            }[lang] || { setup: 'Kurulum', onboard: 'Ekip Açılışı', expo: 'Fuar & OCR', zoom: 'Zoom / Meet', email: 'E-Posta İmza', analytics: 'Analitik' };
            return (
              <div className="flex flex-wrap gap-2 mb-8">
                {t.chapters.map((ch) => (
                  <a
                    key={ch.id}
                    href={`#chapter-${ch.id}`}
                    onClick={() => setActiveChapter(ch.id)}
                    className={`px-3.5 py-2 rounded-full text-xs font-extrabold border transition-all ${
                      activeChapter === ch.id
                        ? 'bg-[#111633] dark:bg-[#F43F7A] text-white border-[#111633] dark:border-[#F43F7A]'
                        : 'bg-white dark:bg-[#11152B] text-[#475070] dark:text-[#CBD5E1] border-[#E7E1F2] dark:border-[#242C54] hover:border-[#F43F7A]'
                    }`}
                  >
                    {ch.time} · {pillLabels[ch.id] || ch.title.split(' ')[0]}
                  </a>
                ))}
              </div>
            );
          })()}

          <div className="space-y-6">
            {t.chapters.map((ch, idx) => (
              <Reveal key={ch.id} delay={idx * 0.04}>
                <div
                  id={`chapter-${ch.id}`}
                  className="rounded-[28px] p-5 sm:p-8 bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#22294D] shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
                >
                  <div className="lg:col-span-6 space-y-3.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-[#111633] dark:bg-[#F43F7A] text-white text-xs font-black">
                        {ch.time}
                      </span>
                      <span className="text-xs font-bold text-[#64708C] dark:text-[#94A3B8]">
                        {ch.actor}
                      </span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug">
                      {ch.title}
                    </h3>
                    <p className="text-sm text-[#475070] dark:text-[#CBD5E1] leading-relaxed">
                      {ch.story}
                    </p>
                    <div className="p-3.5 rounded-2xl bg-emerald-500/8 border border-emerald-500/20 flex items-start gap-2.5 text-xs">
                      <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-extrabold text-emerald-700 dark:text-emerald-300">{ch.gainLabel}: </span>
                        <span className="text-[#3B4263] dark:text-[#CBD5E1]">{ch.gainText}</span>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-6 min-w-0">
                    {renderVisualScene(ch.id)}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Before vs After Impact */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="mb-8 space-y-2">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#7C3AED] dark:text-[#A78BFA]">
              {t.impactEyebrow}
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">{t.impactTitle}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {t.impacts.map((imp) => (
              <div key={imp.dept} className="rounded-3xl p-6 bg-white dark:bg-[#11152B] border border-[#E7E1F2] dark:border-[#242C54] space-y-3">
                <div className="text-base font-extrabold text-[#111633] dark:text-white">{imp.dept}</div>
                <div className="p-3 rounded-xl bg-rose-500/8 border border-rose-500/15 text-xs text-[#64708C] dark:text-[#94A3B8]">
                  <strong className="text-rose-600 dark:text-rose-400">
                    {lang === 'en' ? 'Before: ' : lang === 'de' ? 'Vorher: ' : 'Önce: '}
                  </strong>
                  {imp.before}
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-[#111633] dark:text-white">
                  <strong className="text-emerald-600 dark:text-emerald-400">
                    {lang === 'en' ? 'With Kardly: ' : lang === 'de' ? 'Mit Kardly: ' : 'Kardly ile: '}
                  </strong>
                  {imp.after}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="rounded-[28px] p-6 sm:p-12 bg-[#111633] text-white space-y-4">
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">{t.finalTitle}</h2>
            <p className="text-sm sm:text-base text-white/75 max-w-2xl">{t.finalSubtitle}</p>
            <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
              <MagneticButton
                onClick={isAuthenticated ? onDashboard : onRegister}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#F43F7A] hover:bg-[#E11D62] text-white text-sm font-bold whitespace-nowrap"
              >
                <span>{isAuthenticated ? t.ctaDashboard : t.ctaPrimary}</span>
                <ArrowUpRight className="w-4 h-4 shrink-0" />
              </MagneticButton>
              <button
                type="button"
                onClick={onHome}
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-bold whitespace-nowrap border border-white/15"
              >
                {t.ctaDemoLink}
              </button>
            </div>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}
