import { Router } from 'express';
import { z } from 'zod';
import { getGeminiClient, mapGeminiError } from '../geminiClient.ts';

const router = Router();

const ALLOWED_MIME_MAP = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
} as const;

type AllowedMime = keyof typeof ALLOWED_MIME_MAP;

const MAX_FILE_BYTES = 20 * 1024 * 1024; // 20 MB hard cap
const INLINE_THRESHOLD_BYTES = 10 * 1024 * 1024; // Use Files API above 10 MB

const requestSchema = z.object({
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.enum([
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  ]),
  dataBase64: z.string().min(1),
  mode: z.enum(['summary', 'extract', 'qa']),
  question: z.string().trim().max(1500).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().trim().min(1).max(4000),
      })
    )
    .max(8)
    .optional(),
});

function sanitizeFileName(name: string): string {
  const base = name.replace(/[/\\]+/g, '_').replace(/[\u0000-\u001F\u007F]/g, '').trim();
  return base.slice(0, 140) || 'document';
}

function getExtension(name: string): string {
  const idx = name.lastIndexOf('.');
  if (idx < 0 || idx === name.length - 1) return '';
  return name.slice(idx + 1).toLowerCase();
}

function stripBase64Prefix(raw: string): string {
  const commaIdx = raw.indexOf(',');
  if (raw.startsWith('data:') && commaIdx >= 0) {
    return raw.slice(commaIdx + 1).replace(/\s+/g, '');
  }
  return raw.replace(/\s+/g, '');
}

const summarySchema = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Judul ringkas dokumen.' },
    documentType: { type: 'string', description: 'Jenis dokumen (mis. Laporan Keuangan, Kontrak Supplier, SOP, Proposal).' },
    language: { type: 'string', description: 'Bahasa utama dokumen.' },
    executiveSummary: { type: 'string', description: 'Ringkasan eksekutif padat 1-2 paragraf dalam Bahasa Indonesia.' },
    keyPoints: {
      type: 'array',
      items: { type: 'string' },
      description: 'Daftar 4 sampai 8 poin penting langsung dari isi dokumen.',
    },
    risksOrNotes: {
      type: 'array',
      items: { type: 'string' },
      description: 'Catatan kritis, risiko, angka janggal, atau hal yang perlu verifikasi lanjutan.',
    },
  },
  required: ['title', 'documentType', 'language', 'executiveSummary', 'keyPoints', 'risksOrNotes'],
};

const extractSchema = {
  type: 'object',
  properties: {
    documentTitle: { type: 'string' },
    metrics: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          value: { type: 'string' },
          context: { type: 'string' },
        },
        required: ['label', 'value', 'context'],
      },
      description: 'Angka, KPI, nominal uang, persentase, atau kuantitas penting dari dokumen.',
    },
    entities: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          category: { type: 'string' },
          name: { type: 'string' },
          detail: { type: 'string' },
        },
        required: ['category', 'name', 'detail'],
      },
      description: 'Pihak, supplier, outlet, produk, atau entitas utama yang disebut.',
    },
    dates: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          date: { type: 'string' },
        },
        required: ['label', 'date'],
      },
    },
    tables: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          columns: { type: 'array', items: { type: 'string' } },
          rows: {
            type: 'array',
            items: { type: 'array', items: { type: 'string' } },
          },
        },
        required: ['title', 'columns', 'rows'],
      },
      description: 'Hingga 3 tabel paling relevan yang berhasil diekstrak dari dokumen.',
    },
    actionItems: {
      type: 'array',
      items: { type: 'string' },
      description: 'Daftar tindak lanjut atau rekomendasi konkret berbasis isi dokumen.',
    },
  },
  required: ['documentTitle', 'metrics', 'entities', 'dates', 'tables', 'actionItems'],
};

router.post('/ai/analyze-doc', async (req, res) => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Permintaan analisis dokumen tidak valid. Pastikan file PDF, DOCX, XLSX, atau PPTX dipilih dengan benar.',
    });
    return;
  }

  const { mimeType, mode, question, history } = parsed.data;
  const safeName = sanitizeFileName(parsed.data.fileName);
  const expectedExt = ALLOWED_MIME_MAP[mimeType as AllowedMime];
  const actualExt = getExtension(safeName);

  if (actualExt && actualExt !== expectedExt) {
    res.status(400).json({
      error: `Ekstensi file (.${actualExt}) tidak sesuai dengan tipe konten (${mimeType}).`,
    });
    return;
  }

  if (mode === 'qa' && !question) {
    res.status(400).json({ error: 'Masukkan pertanyaan yang ingin dijawab berdasarkan dokumen.' });
    return;
  }

  const cleanBase64 = stripBase64Prefix(parsed.data.dataBase64);
  if (!cleanBase64 || !/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
    res.status(400).json({ error: 'Encoding base64 file tidak valid.' });
    return;
  }

  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.byteLength === 0) {
    res.status(400).json({ error: 'File kosong atau gagal dibaca.' });
    return;
  }
  if (buffer.byteLength > MAX_FILE_BYTES) {
    res.status(413).json({ error: 'Ukuran file melebihi batas maksimum 20 MB.' });
    return;
  }

  let uploadedFileName: string | null = null;
  let transport: 'inline' | 'files_api' = 'inline';

  try {
    const ai = getGeminiClient();

    let documentBlock:
      | { type: 'document'; mime_type: string; data: string }
      | { type: 'document'; mime_type: string; uri: string };

    if (buffer.byteLength > INLINE_THRESHOLD_BYTES) {
      transport = 'files_api';
      const uploaded = await ai.files.upload({
        file: new Blob([new Uint8Array(buffer)], { type: mimeType }),
        config: { mimeType, displayName: safeName },
      });
      if (!uploaded.uri) {
        throw new Error('Gagal mengunggah dokumen besar ke layanan Files API.');
      }
      uploadedFileName = uploaded.name ?? null;
      documentBlock = {
        type: 'document',
        mime_type: uploaded.mimeType || mimeType,
        uri: uploaded.uri,
      };
    } else {
      documentBlock = {
        type: 'document',
        mime_type: mimeType,
        data: cleanBase64,
      };
    }

    const systemInstruction =
      'Anda adalah analis dokumen bisnis enterprise untuk operasional FnB & Coffee Shop di Indonesia. Jawab selalu dalam Bahasa Indonesia yang jelas, objektif, dan hanya berdasar fakta yang benar-benar ada di dalam dokumen terlampir. Jika suatu informasi tidak tercantum di dokumen, nyatakan secara eksplisit bahwa data tersebut tidak ditemukan dan jangan mengarang angka.';

    if (mode === 'summary') {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: [
          documentBlock,
          {
            type: 'text',
            text: `Analisis file "${safeName}" dan buat ringkasan eksekutif, jenis dokumen, poin-poin kunci utama, serta catatan risiko atau hal yang perlu diverifikasi.`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: summarySchema,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('Model tidak mengembalikan hasil ringkasan.');
      }

      const result = JSON.parse(rawText);
      res.json({
        mode,
        model: 'gemini-helium',
        transport,
        fileName: safeName,
        sizeBytes: buffer.byteLength,
        result,
      });
      return;
    }

    if (mode === 'extract') {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: [
          documentBlock,
          {
            type: 'text',
            text: `Ekstrak data terstruktur dari file "${safeName}": angka/metrik penting, entitas (supplier, produk, pihak, outlet), tanggal penting, hingga 3 tabel paling relevan (maksimal 20 baris per tabel agar ringkas), serta rekomendasi tindak lanjut.`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: extractSchema,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('Model tidak mengembalikan hasil ekstraksi data.');
      }

      const result = JSON.parse(rawText);
      res.json({
        mode,
        model: 'gemini-helium',
        transport,
        fileName: safeName,
        sizeBytes: buffer.byteLength,
        result,
      });
      return;
    }

    // Q&A mode (stateless replay of optional short conversation history)
    const historyContext =
      history && history.length > 0
        ? `\n\nKonteks percakapan sebelumnya:\n${history
            .map((h) => `${h.role === 'user' ? 'Pengguna' : 'Analis'}: ${h.text}`)
            .join('\n')}\n\n`
        : '';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: [
        documentBlock,
        {
          type: 'text',
          text: `${historyContext}Jawab pertanyaan berikut secara tepat, ringkas, dan merujuk langsung pada bagian/angka yang ada di file "${safeName}":\n\n${question}`,
        },
      ],
      store: false,
    });

    const answer = interaction.output_text?.trim();
    if (!answer) {
      throw new Error('Model tidak mengembalikan jawaban untuk pertanyaan tersebut.');
    }

    res.json({
      mode,
      model: 'gemini-helium',
      transport,
      fileName: safeName,
      sizeBytes: buffer.byteLength,
      result: { answer },
    });
  } catch (err) {
    const mapped = mapGeminiError(err);
    console.error('Document analysis error:', err);
    res.status(mapped.status).json({ error: mapped.message });
  } finally {
    if (uploadedFileName) {
      try {
        const ai = getGeminiClient();
        await ai.files.delete({ name: uploadedFileName });
      } catch {
        // Best-effort cleanup for Files API temporary upload
      }
    }
  }
});

export default router;
