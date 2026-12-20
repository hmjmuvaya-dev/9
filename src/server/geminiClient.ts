import { GoogleGenAI } from '@google/genai';

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey = '';

export function isGeminiConfigured(): boolean {
  return Boolean(process.env['GEMINI_API_KEY']?.trim());
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env['GEMINI_API_KEY']?.trim() || '';
  if (!apiKey) {
    const err = new Error(
      'GEMINI_API_KEY belum dikonfigurasi pada server. Tambahkan kunci API melalui menu Settings > Secrets.'
    ) as Error & { status?: number };
    err.status = 503;
    throw err;
  }

  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedApiKey = apiKey;
  }

  return cachedClient;
}

export function mapGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const explicitStatus =
    typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status?: unknown }).status === 'number'
      ? (err as { status: number }).status
      : undefined;

  if (explicitStatus === 503 || /GEMINI_API_KEY belum dikonfigurasi/i.test(raw)) {
    return {
      status: 503,
      message:
        'GEMINI_API_KEY belum tersedia di server. Silakan atur kunci API di menu Settings > Secrets lalu coba lagi.',
    };
  }

  if (explicitStatus === 403 || /PERMISSION_DENIED|API_KEY_INVALID|invalid api key/i.test(raw)) {
    return {
      status: 403,
      message:
        'Akses API ditolak atau kunci API tidak valid. Periksa kunci API pada menu Settings > Secrets.',
    };
  }

  if (explicitStatus === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(raw)) {
    return {
      status: 429,
      message:
        'Batas kuota penggunaan API sementara tercapai. Tunggu sebentar atau periksa tier kunci API pada menu Settings > Secrets.',
    };
  }

  if (explicitStatus === 404 || /NOT_FOUND/i.test(raw)) {
    return {
      status: 404,
      message: 'Model gemini-helium tidak ditemukan pada konfigurasi endpoint saat ini.',
    };
  }

  if (explicitStatus === 400 || /INVALID_ARGUMENT/i.test(raw)) {
    return {
      status: 400,
      message: `Format file atau permintaan tidak diterima oleh layanan analisis: ${raw.slice(0, 220)}`,
    };
  }

  return {
    status: 502,
    message: `Gagal menganalisis dokumen: ${raw.slice(0, 240)}`,
  };
}
