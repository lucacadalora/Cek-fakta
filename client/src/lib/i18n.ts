export const translations = {
  id: {
    // Main navigation
    title: "VeriCheck Indonesia",
    tagline: "Platform Pengecekan Fakta Bertenaga AI",
    checkFact: "Periksa Fakta",
    viewExamples: "Lihat Contoh",
    history: "Riwayat",
    analytics: "Analitik",
    appeal: "Ajukan Banding",
    
    // Input section
    inputPlaceholder: "Tempel URL, teks, atau seret gambar untuk diperiksa...",
    uploadImage: "Unggah Gambar",
    dragDropHint: "Seret & lepas gambar di sini",
    excludeSocial: "Kecualikan media sosial sebagai bukti",
    processing: "Memproses gambar...",
    
    // Processing states
    analyzing: "Menganalisis klaim...",
    searching: "Mencari sumber...",
    verifying: "Memverifikasi bukti...",
    complete: "Selesai",
    
    // Verdict labels
    verdictTrue: "Benar",
    verdictMisleading: "Menyesatkan",
    verdictHoax: "Hoaks",
    verdictDisinformation: "Disinformasi",
    verdictUnverified: "Belum Terverifikasi",
    
    // Verdict details
    factIntegrityScore: "Skor Integritas Fakta",
    confidence: "Tingkat Keyakinan",
    checkedOn: "Diperiksa pada",
    sources: "Sumber",
    viewEvidence: "Lihat Bukti",
    shareResult: "Bagikan Hasil",
    archiveAll: "Arsipkan Semua",
    
    // Evidence section
    evidenceTitle: "Bukti Pendukung",
    publisher: "Penerbit",
    publishedOn: "Dipublikasikan",
    viewArchive: "Lihat Arsip",
    stance: "Sikap",
    entails: "Mendukung",
    contradicts: "Bertentangan",
    unknown: "Tidak Diketahui",
    
    // Historical matches
    similarClaim: "Klaim serupa telah diperiksa",
    times: "kali",
    lastVerified: "Terakhir diverifikasi",
    viewRelated: "Lihat klaim terkait",
    
    // Analytics
    hoaxPatterns: "Pola Hoaks",
    trendingClaims: "Klaim Trending",
    verificationStats: "Statistik Verifikasi",
    cacheHitRate: "Tingkat Hit Cache",
    avgResponseTime: "Waktu Respons Rata-rata",
    
    // Errors
    errorOccurred: "Terjadi kesalahan",
    tryAgain: "Coba lagi",
    noResults: "Tidak ada hasil ditemukan",
    
    // Footer
    howItWorks: "Cara Kerja",
    aboutUs: "Tentang Kami",
    apiAccess: "Akses API",
    privacyPolicy: "Kebijakan Privasi",
    
    // Appeal
    appealTitle: "Ajukan Banding",
    appealReason: "Alasan banding",
    supportingLinks: "Link pendukung",
    submitAppeal: "Kirim Banding"
  },
  
  en: {
    // Main navigation
    title: "VeriCheck Indonesia",
    tagline: "AI-Powered Fact-Checking Platform",
    checkFact: "Check Fact",
    viewExamples: "View Examples",
    history: "History",
    analytics: "Analytics",
    appeal: "Submit Appeal",
    
    // Input section
    inputPlaceholder: "Paste URL, text, or drag image to check...",
    uploadImage: "Upload Image",
    dragDropHint: "Drag & drop image here",
    excludeSocial: "Exclude social media as evidence",
    processing: "Processing image...",
    
    // Processing states
    analyzing: "Analyzing claim...",
    searching: "Searching sources...",
    verifying: "Verifying evidence...",
    complete: "Complete",
    
    // Verdict labels
    verdictTrue: "True",
    verdictMisleading: "Misleading",
    verdictHoax: "Hoax",
    verdictDisinformation: "Disinformation",
    verdictUnverified: "Unverified",
    
    // Verdict details
    factIntegrityScore: "Fact Integrity Score",
    confidence: "Confidence Level",
    checkedOn: "Checked on",
    sources: "Sources",
    viewEvidence: "View Evidence",
    shareResult: "Share Result",
    archiveAll: "Archive All",
    
    // Evidence section
    evidenceTitle: "Supporting Evidence",
    publisher: "Publisher",
    publishedOn: "Published on",
    viewArchive: "View Archive",
    stance: "Stance",
    entails: "Entails",
    contradicts: "Contradicts",
    unknown: "Unknown",
    
    // Historical matches
    similarClaim: "Similar claim checked",
    times: "times",
    lastVerified: "Last verified",
    viewRelated: "View related claims",
    
    // Analytics
    hoaxPatterns: "Hoax Patterns",
    trendingClaims: "Trending Claims",
    verificationStats: "Verification Stats",
    cacheHitRate: "Cache Hit Rate",
    avgResponseTime: "Avg Response Time",
    
    // Errors
    errorOccurred: "An error occurred",
    tryAgain: "Try again",
    noResults: "No results found",
    
    // Footer
    howItWorks: "How It Works",
    aboutUs: "About Us",
    apiAccess: "API Access",
    privacyPolicy: "Privacy Policy",
    
    // Appeal
    appealTitle: "Submit Appeal",
    appealReason: "Appeal reason",
    supportingLinks: "Supporting links",
    submitAppeal: "Submit Appeal"
  }
};

export type Language = keyof typeof translations;
export type TranslationKey = keyof typeof translations.en;

export function t(key: TranslationKey, lang: Language = 'id'): string {
  return translations[lang][key] || translations.en[key] || key;
}