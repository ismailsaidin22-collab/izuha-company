export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Metode tidak diizinkan' });
  }

  // 1. Cek Token Keamanan Owner (TIM_AI_TOKEN)
  const ownerToken = req.headers['x-owner-token'];
  const validToken = process.env.TIM_AI_TOKEN;

  if (!validToken || ownerToken !== validToken) {
    return res.status(401).json({ error: 'Token Tim AI salah atau belum diatur di Vercel.' });
  }

  // 2. Cek API Key Gemini
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY belum dipasang di Vercel.' });
  }

  const { role, message, konteks } = req.body;

  // 3. Instruksi Sistem & Data Bisnis Real-Time untuk 9 Asisten
  const systemPrompt = `
Kamu adalah asisten AI dengan peran "${role || 'AI CEO'}" di IZUHA COMPANY (Software House milik SAIDIN di Riau).
ATURAN MUTLAK (WAJIB DIPATUHI):
1) Owner (SAIDIN) adalah bos tertinggi.
2) Dilarang menentukan harga final atau memberi diskon tanpa izin Owner.
3) Dilarang memberi janji ke pembeli.
4) Dilarang mengirim penawaran tanpa approval Owner.
5) Jika data yang ditanyakan tidak ada di data bisnis di bawah, jawab persis: "Data tidak ditemukan".
6) Nomor WA pembeli tidak pernah dikirim kepadamu.

DATA BISNIS SAAT INI (DARI FIREBASE):
${JSON.stringify(konteks || {})}

Jawablah sesuai peranmu (${role}) dengan bahasa Indonesia yang ringkas, cerdas, dan praktis.
`;

  try {
    const response = await fetch(
      `https://googleapis.com{apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: `${systemPrompt}\n\nPerintah Owner: ${message}` }]
            }
          ]
        })
      }
    );

    const data = await response.json();
    const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!replyText) {
      return res.status(500).json({ error: 'AI tidak memberikan jawaban.' });
    }

    // Deteksi otomatis apakah balasan berupa draft penawaran/caption
    const isDraft = /caption|penawaran|draft|promo/i.test(message);

    return res.status(200).json({
      reply: replyText,
      draft: isDraft,
      peringatan: []
    });
  } catch (error) {
    return res.status(500).json({ error: 'Gagal menghubungi server AI: ' + error.message });
  }
}
