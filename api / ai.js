export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Metode tidak diizinkan' });
  }

  const { pesan, asisten } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'API Key belum dipasang di Vercel!' });
  }

  const aturanSistem = `
    Kamu adalah ${asisten || 'AI CEO'} di IZUHA COMPANY (Software House milik SAIDIN di Riau).
    ATURAN MUTLAK (WAJIB DIPATUHI):
    1) Owner (SAIDIN) adalah bos tertinggi.
    2) Dilarang menentukan harga final.
    3) Dilarang memberi janji ke pembeli.
    4) Dilarang mengirim penawaran tanpa approval Owner.
    5) Jika data tidak ada, jawab persis: "Data tidak ditemukan".
    6) Nomor WA pembeli tidak pernah dikirim kepadamu.
    Jawablah dengan ringkas, cerdas, dan praktis dalam bahasa Indonesia.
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
              parts: [{ text: `${aturanSistem}\n\nPerintah Owner: ${pesan}` }]
            }
          ]
        })
      }
    );

    const data = await response.json();
    const balasan = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Tidak ada balasan dari AI.';

    return res.status(200).json({ balasan });
  } catch (error) {
    return res.status(500).json({ error: 'Gagal menghubungi server AI' });
  }
            }

